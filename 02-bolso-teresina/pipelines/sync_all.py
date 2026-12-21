"""Recorte fixo e auditável. Por padrão consulta novamente as fontes."""
import argparse
import csv
import hashlib
import io
import json
import re
import shutil
import subprocess
from datetime import date, timedelta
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
    for i in range(12):
        start = date(2026, 9, 27) + timedelta(weeks=i)
        end = start + timedelta(days=6)
        fmt, sep = ("%Y-%m-%d", "_") if i < 2 else ("%Y_%m_%d", "-")
        filename = f"revendas_lpc_{start:{fmt}}{sep}{end:{fmt}}.xlsx"
        yield start, end, ANP + "arquivos-lpc/2026/" + filename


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
            stations[cnpj] = dict(cnpj=cnpj, nome=row[2] or row[1], bairro=row[6],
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


def sync(offline):
    CACHE.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    sources = {}

    def file(url):
        path = CACHE / ("fio-b.json" if url == FIO else url.split("/")[-1])
        print(path.name, flush=True)
        if not offline:
            response = requests.get(url, timeout=120)
            response.raise_for_status()
            path.write_bytes(response.content)
        sources[url] = hashlib.sha256(path.read_bytes()).hexdigest()
        return path

    series = [gas(file(url), a, b) for a, b, url in weeks()]
    if not any(w["postos"] for w in series):
        raise ValueError("ANP sem registros")
    movements, flight_info = flights(file)
    reference = solar(file(INPE), file(ANEEL), file(FIO))
    manifest = dict(
        atualizado=str(date.today()), sha256=sources,
        gasolina=dict(origem=ANP+"levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas/",
                      periodo=[series[0]["inicio"], series[-1]["fim"]],
                      cobertura={w["inicio"]: len(w["postos"]) for w in series},
                      metodo="ANP LPC. Gasolina comum em Teresina-PI, R$/litro por CNPJ e semana. Média simples. Reajustes entre semanas consecutivas nos mesmos CNPJs.",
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
    sync(parser.parse_args().offline)
