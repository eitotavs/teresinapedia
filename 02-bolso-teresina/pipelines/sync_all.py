"""Recorte auditável (ANP 2025–2026 + ANAC + INPE/ANEEL). Por padrão consulta as fontes."""
import argparse
import csv
import hashlib
import io
import json
import re
import shutil
import subprocess
import unicodedata
import zipfile
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

import openpyxl
import requests
from urllib.parse import urlencode

if __package__:
    from .anac import flights
else:
    from anac import flights

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/data"
CACHE = ROOT / "pipelines/.cache"
ANP = "https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/"
ANP_SHPC = "https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/arquivos/shpc/dsas/ca/"
ANP_ZIPS = [
    ANP_SHPC + "ca-2025-01.zip",
    ANP_SHPC + "ca-2025-02.zip",
    ANP_SHPC + "ca-2026-01.zip",
]
COMPONENT = {
    "NumCPFCNPJ": "06840748000189", "DscComponenteTarifario": "TUSD_FioB",
    "DscSubGrupoTarifario": "B1", "DscModalidadeTarifaria": "Convencional",
    "DscBaseTarifaria": "Tarifa de Aplicação", "DscSubClasseConsumidor": "Residencial",
    "DscDetalheConsumidor": "Não se aplica",
}
FIO = "https://dadosabertos.aneel.gov.br/api/3/action/datastore_search?" + urlencode({
    "resource_id": "e8717aa8-2521-453f-bf16-fbb9a16eea39",
    "filters": json.dumps(COMPONENT, ensure_ascii=False, separators=(",", ":")),
})
LAW = "https://planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm"
REN = "https://www2.aneel.gov.br/cedoc/ren20211000.pdf"
INPE = "https://labren.ccst.inpe.br/projetos/atlas_2017/TILTED_LATITUDE_PI_sedes-munic_(csv).zip"
ANEEL = ("https://dadosabertos.aneel.gov.br/dataset/5a583f3e-1646-4f67-bf0f-69db4203e89e/"
         "resource/fcf2906c-7c32-4b9b-a637-054e7a5234f4/download/tarifas-homologadas-distribuidoras-energia-eletrica.csv")


def weeks():
    """Semanas do 2º semestre de 2026 (cobertura semanal .xlsx após ca-2026-01.zip)."""
    start_first = date(2026, 6, 28)
    last_start = date(2026, 12, 13)
    cur = start_first
    while cur <= last_start:
        end = cur + timedelta(days=6)
        if cur <= date(2026, 10, 4):
            filename = f"revendas_lpc_{cur:%Y-%m-%d}_{end:%Y-%m-%d}.xlsx"
        else:
            filename = f"revendas_lpc_{cur:%Y_%m_%d}-{end:%Y_%m_%d}.xlsx"
        yield cur, end, ANP + "arquivos-lpc/2026/" + filename
        cur += timedelta(days=7)


def sunday_of(d: date) -> date:
    """Retorna o domingo que inicia a semana ANP (domingo a sábado) da data d."""
    # weekday(): Mon=0..Sat=5, Sun=6 -> offset até domingo anterior
    offset = (d.weekday() + 1) % 7
    return d - timedelta(days=offset)


def normalize_bairro(raw: object) -> str | None:
    """Padroniza bairro ANP em caixa alta sem acento para evitar duplicatas (ex.: SÃO CRISTÓVÃO)."""
    if raw is None:
        return None
    text = str(raw).strip()
    if not text:
        return None
    folded = "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", folded).upper()


def gas_semiannual_zip(path: Path) -> list[dict]:
    """Lê ZIP semestral da Série Histórica ANP e agrupa Teresina / Gasolina por semana."""
    by_week = defaultdict(dict)
    with zipfile.ZipFile(path) as zf:
        csv_name = next(n for n in zf.namelist() if n.lower().endswith(".csv"))
        with zf.open(csv_name) as f:
            raw = f.read().decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(raw), delimiter=";")
    for row in reader:
        if (
            row.get("Municipio", "").strip().upper() != "TERESINA"
            or row.get("Estado - Sigla", "").strip().upper() != "PI"
            or row.get("Produto", "").strip().upper() != "GASOLINA"
        ):
            continue
        if row.get("Unidade de Medida", "").strip() != "R$ / litro":
            continue
        cnpj = re.sub(r"\D", "", row.get("CNPJ da Revenda", "")).zfill(14)
        if not re.fullmatch(r"\d{14}", cnpj):
            continue
        day = datetime.strptime(row["Data da Coleta"].strip(), "%d/%m/%Y").date()
        preco = float(row["Valor de Venda"].strip().replace(",", "."))
        if preco <= 0:
            continue
        week_start = sunday_of(day)
        endereco_parts = [
            row.get("Nome da Rua", "").strip(),
            row.get("Numero Rua", "").strip(),
            row.get("Complemento", "").strip(),
        ]
        bairro = normalize_bairro(row.get("Bairro"))
        bandeira = row.get("Bandeira", "").strip() or None
        nome = row.get("Revenda", "").strip()
        # Se houver duplicata do mesmo CNPJ na mesma semana, mantém a coleta mais recente
        prev = by_week[week_start].get(cnpj)
        if prev is None or str(day) >= prev["coleta"]:
            by_week[week_start][cnpj] = dict(
                cnpj=cnpj,
                nome=nome,
                bairro=bairro,
                endereco=", ".join(p for p in endereco_parts if p),
                bandeira=bandeira,
                preco=preco,
                coleta=str(day),
            )
    return [
        dict(
            inicio=str(ws),
            fim=str(ws + timedelta(days=6)),
            postos=sorted(stations.values(), key=lambda x: (x["preco"], x["nome"])),
        )
        for ws, stations in sorted(by_week.items())
    ]


def gas(path, start, end):
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    stations = {}
    try:
        rows = book.active.iter_rows(min_row=10, values_only=True)
        header = next(rows)
        if header[8:12] != ("MUNICÍPIO", "ESTADO", "BANDEIRA", "PRODUTO") or header[13] != "PREÇO DE REVENDA":
            raise ValueError(header)
        for row in rows:
            if row[8] != "TERESINA" or row[11] != "GASOLINA COMUM" or row[9] not in ("PIAUI", "PIAUÍ", "PI"):
                continue
            cnpj = re.sub(r"[./-]", "", str(row[0])).zfill(14)
            day = row[14].date()
            if (not re.fullmatch(r"\d{14}", cnpj) or not start <= day <= end
                    or row[12] != "R$ / litro" or not row[13] > 0 or cnpj in stations):
                raise ValueError(row)
            stations[cnpj] = dict(cnpj=cnpj, nome=row[2] or row[1], bairro=normalize_bairro(row[6]),
                                   endereco=", ".join(str(v) for v in row[3:6] if v is not None),
                                   bandeira=row[10], preco=row[13], coleta=str(day))
    finally:
        book.close()
    return dict(inicio=str(start), fim=str(end), postos=sorted(stations.values(), key=lambda x: (x["preco"], x["nome"])))


def solar(atlas, rates, component):
    # O arquivo chamado .zip é 7-Zip. bsdtar lê só o CSV, sem extrair caminhos.
    raw = subprocess.check_output([shutil.which("bsdtar") or "tar", "-xOf", str(atlas), "*csv"])
    cities = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")), delimiter=";")
    city, = [r for r in cities if r["NAME"] == "Teresina"]
    filters = dict(SigAgente="EQUATORIAL PI", DscBaseTarifaria="Tarifa de Aplicação",
                   DscSubGrupo="B1", DscModalidadeTarifaria="Convencional",
                   DscClasse="Residencial", DscSubClasse="Residencial",
                   DscDetalhe="Não se aplica", DscUnidadeTerciaria="MWh")
    with rates.open(encoding="utf-8-sig") as f:
        rate, = [r for r in csv.DictReader(f, delimiter=";")
                 if all(r[k] == v for k, v in filters.items())
                 and r["DatInicioVigencia"] <= "2026-12-21" <= r["DatFimVigencia"]]
    result = json.loads(component.read_text(encoding="utf8"))["result"]
    records = [r for r in result["records"] if all(r[k] == v for k, v in COMPONENT.items())
               and r["DatInicioVigencia"] == rate["DatInicioVigencia"]
               and r["DatFimVigencia"] == rate["DatFimVigencia"]
               and r["DscUnidade"] == "R$/MWh" and r["SigNomeAgente"] == rate["SigAgente"]]
    fio, = {float(r["VlrComponenteTarifario"].replace(",", ".")) for r in records}
    monthly = [int(city[m]) for m in "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()]
    if not 0 < fio < float(rate["VlrTUSD"].replace(",", ".")) or min(monthly) <= 0:
        raise ValueError("Componentes tarifários ou irradiação inválidos")
    return dict(whMesDia=monthly, fioB=fio, celula=city["ID"], whDia=int(city["ANNUAL"]), resolucao=rate["DscREH"],
                inicio=rate["DatInicioVigencia"], fim=rate["DatFimVigencia"],
                te=float(rate["VlrTE"].replace(",", ".")), tusd=float(rate["VlrTUSD"].replace(",", ".")))


def sync(offline, use_cache_if_present=False):
    CACHE.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    sources = {}

    def file(url):
        path = CACHE / ("fio-b.json" if url == FIO else url.split("/")[-1])
        print(path.name, flush=True)
        if not offline and not (use_cache_if_present and path.exists()):
            response = requests.get(url, timeout=180)
            response.raise_for_status()
            path.write_bytes(response.content)
        sources[url] = hashlib.sha256(path.read_bytes()).hexdigest()
        return path

    # Série histórica semestral (2025 + 1º sem. 2026) mesclada com semanas .xlsx (2º sem. 2026)
    by_week = {}
    for zurl in ANP_ZIPS:
        for w in gas_semiannual_zip(file(zurl)):
            by_week[w["inicio"]] = w
    for a, b, url in weeks():
        w = gas(file(url), a, b)
        by_week[w["inicio"]] = w

    series = [by_week[k] for k in sorted(by_week.keys())]
    if not any(w["postos"] for w in series):
        raise ValueError("ANP sem registros")
    movements, flight_info = flights(file)
    reference = solar(file(INPE), file(ANEEL), file(FIO))
    manifest = dict(
        atualizado=str(date.today()), sha256=sources,
        gasolina=dict(origem=ANP+"levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas/",
                      periodo=[series[0]["inicio"], series[-1]["fim"]],
                      cobertura={w["inicio"]: len(w["postos"]) for w in series},
                      metodo="ANP Série Histórica (2025–jun/2026) + LPC semanal (jun–dez/2026). Gasolina comum em Teresina-PI, R$/litro por CNPJ e semana. Média simples. Reajustes entre semanas consecutivas nos mesmos CNPJs.",
                      limites="Amostra variável. Bairro cadastral. Datas de observação distintas, sem inferência sobre conduta ou preço atual."),
        voos=flight_info,
        solar=dict(origem=[INPE, ANEEL, FIO, LAW, REN],
                   periodo=["Atlas 2017, 2ª edição", reference["inicio"], reference["fim"]],
                   cobertura="Teresina, plano inclinado por mês. Equatorial PI residencial B1 convencional. Projeção dez/26 a nov/27.",
                   metodo="Geração = potência × desempenho × dias × irradiação diária mensal / 1000. Autoconsumo local, compensação do ciclo, depois créditos mais antigos. Piso de disponibilidade e Fio B GD II de 60% em 2026 e 75% em 2027. Lei 14.300 arts. 13, 26 e 27 e REN 1000 arts. 291, 655-G e 655-I.",
                   limites="Projeção mensal sem tributos, bandeiras, demanda de injeção ou rateio entre unidades. Atlas sujeito às restrições comerciais do INPE. Tarifas ANEEL ODbL."))
    for name, data in dict(gasolina=series, voos=movements, solar=reference, manifest=manifest).items():
        output = OUT / (name + ".json")
        output.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False,
                                     indent=2 if name == "manifest" else None) + "\n", encoding="utf8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true", help="Reutiliza os arquivos em pipelines/.cache")
    parser.add_argument("--fill-cache", action="store_true", help="Baixa apenas arquivos ausentes em pipelines/.cache")
    args = parser.parse_args()
    sync(args.offline, args.fill_cache)
