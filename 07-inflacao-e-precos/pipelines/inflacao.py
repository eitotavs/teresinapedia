"""Coleta mensal de inflação para os dados estáticos de /inflacao."""

import argparse
import hashlib
import json
import math
import re
import sys
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from statistics import mean
from tempfile import NamedTemporaryFile
from urllib.parse import urlencode
from zipfile import BadZipFile

import openpyxl
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/data"
CACHE = ROOT / "pipelines/.cache/inflacao"
SGS = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.{id}/dados?formato=json"
SGS_NAMES = {
    "433": "IPCA mensal",
    "188": "INPC mensal",
    "189": "IGP-M mensal",
    "4449": "IPCA de preços administrados",
}
REGIONS = [
    {"id": "BR", "nome": "Brasil", "tipo": "nacional"},
    {"id": "FOR", "nome": "Fortaleza", "tipo": "nordeste"},
    {"id": "SLZ", "nome": "São Luís", "tipo": "nordeste"},
    {"id": "REC", "nome": "Recife", "tipo": "nordeste"},
]
SIDRA_API = "https://servicodados.ibge.gov.br/api/v3/agregados"
IPCA_METRICS = {"63": "m", "69": "ano", "2265": "a12", "66": "p"}
IPCA_AREAS = {
    ("N1", "1"): "BR",
    ("N7", "2301"): "FOR",
    ("N6", "2111300"): "SLZ",
    ("N7", "2601"): "REC",
}
IPCA_AREA_QUERY = "N1[1]|N7[2301,2601]|N6[2111300]"
IPCA_GENERAL = "7169"
DIEESE_BOLETINS = "https://www.dieese.org.br/analisecestabasica"
DIEESE_INICIO = 202508
MESES_PT = (
    "janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
)
CEPRO_REFERENCIAS = [
    "https://www.cepro.pi.gov.br/download/201201/CEPRO10_60fbbcf499.pdf",
    "https://www.pi.gov.br/teresina-e-a-quarta-capital-do-pais-com-menor-custo-da-cesta-basica/",
]
ANP_LPC = "https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/"
COMBUSTIVEIS_LPC = {
    "ETANOL": ("Etanol", "R$ / litro"),
    "DIESEL S10": ("Diesel S10", "R$ / litro"),
    "DIESEL S500": ("Diesel S500", "R$ / litro"),
    "GLP": ("GLP", "R$ / 13 kg"),
}
BASES = {"ipcaAtual": "SIDRA 7060 (2020+)", "ipcaAnterior": "SIDRA 1419 (2012–2019)"}
METHODOLOGY = (
    "Teresina não integra as 16 áreas de pesquisa do IPCA e do INPC do IBGE. "
    "Fortaleza, São Luís e Recife são recortes das respectivas áreas de pesquisa do IBGE. "
    "O IPCA é mensal. O detalhamento a partir de 2020 usa a POF 2017–2018 (SIDRA 7060). "
    "De 2012 a 2019, o detalhamento usa a POF 2008–2009 (SIDRA 1419). "
    "Os códigos, pesos e componentes das duas bases podem mudar."
)


def sha256(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def atomic_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    pending = None
    try:
        with NamedTemporaryFile(dir=path.parent, suffix=".tmp", delete=False) as file:
            pending = Path(file.name)
            file.write(data)
        pending.replace(path)
    finally:
        if pending is not None:
            pending.unlink(missing_ok=True)


class SourceCache:
    def __init__(self, offline=False, fill=False, directory=CACHE):
        self.offline = offline
        self.fill = fill
        self.directory = directory
        self.sources = {}
        self.session = requests.Session()
        retry = Retry(
            total=2, backoff_factor=0.5, status_forcelist=(429, 500, 502, 503, 504),
            respect_retry_after_header=False,
        )
        self.session.mount("https://", HTTPAdapter(max_retries=retry))

    def record(self, url, path):
        self.sources[url] = sha256(path)

    def json(self, name, url, parse):
        path = self.directory / name
        reuse = self.offline or (self.fill and path.is_file())
        if reuse:
            content = path.read_bytes()
        else:
            print(f"inflação: {name}", flush=True)
            response = self.session.get(url, timeout=(15, 90))
            response.raise_for_status()
            content = response.content
        result = parse(json.loads(content))
        if not reuse:
            atomic_write(path, content)
        self.sources[url] = hashlib.sha256(content).hexdigest()
        return result


def json_bytes(data, indent=None):
    separators = (",", ":") if indent is None else None
    text = json.dumps(data, ensure_ascii=False, allow_nan=False, indent=indent, separators=separators)
    return (text if indent is None else text + "\n").encode("utf-8")


def month_range(first, last):
    year, month = map(int, first.split("-"))
    months = []
    while (reference := f"{year:04d}-{month:02d}") <= last:
        months.append(reference)
        if month == 12:
            year += 1
            month = 1
        else:
            month += 1
    return months


def period(values):
    return [min(values), max(values)] if values else None


def numeric(value):
    if value in (None, "", "..", "...", "-", "X"):
        return None
    result = float(str(value).replace(",", "."))
    if not math.isfinite(result):
        raise ValueError(f"Valor não finito: {value!r}")
    return result


def sidra_ipca_reference(code):
    value = str(code)
    if len(value) != 6 or not value.isascii() or not value.isdigit() or not 1 <= int(value[4:]) <= 12:
        raise ValueError(f"Referência SIDRA inválida: {code!r}")
    return value[:4] + "-" + value[4:]


def sidra_ipca_categories(meta, table):
    classification, = [row for row in meta["classificacoes"] if row["id"] == 315]
    categories = {}
    by_prefix = {}
    widths = (0, 1, 2, 4, 7)
    for category in classification["categorias"]:
        code = str(category["id"])
        prefix, separator, label = category["nome"].partition(".")
        if code == IPCA_GENERAL:
            prefix, label = "", category["nome"]
        elif not (separator and prefix.isascii() and prefix.isdigit() and len(prefix) in widths):
            raise ValueError(f"Categoria sem prefixo hierárquico: {category!r}")
        level = widths.index(len(prefix))
        # Na 1419, todos os níveis do metadado são -1. Os prefixos dão o nível e o pai.
        expected_level = -1 if table == 1419 else level
        if category["nivel"] != expected_level:
            raise ValueError(f"Nível SIDRA incompatível com o prefixo: {category!r}")
        if not label.strip() or code in categories or prefix in by_prefix:
            raise ValueError(f"Categoria SIDRA repetida ou inválida: {category!r}")
        categories[code] = dict(codigo=code, nivel=level, pai=None, nome=label.strip())
        by_prefix[prefix] = code
    if "" not in by_prefix or len([row for row in categories.values() if row["nivel"] == 1]) != 9:
        raise ValueError(f"Hierarquia incompleta na tabela {table}")
    for prefix, code in by_prefix.items():
        level = categories[code]["nivel"]
        if level:
            categories[code]["pai"] = by_prefix[prefix[:widths[level - 1]]]
    return categories, by_prefix


def sidra_ipca_meta(meta, table, variables, today):
    if meta["id"] != table or meta["periodicidade"]["frequencia"] != "mensal":
        raise ValueError(f"Metadado SIDRA inesperado para a tabela {table}")
    if not set(variables) <= {str(variable["id"]) for variable in meta["variaveis"]}:
        raise ValueError(f"Variáveis SIDRA incompletas na tabela {table}")
    window = meta["periodicidade"]
    start = sidra_ipca_reference(window["inicio"])
    end = sidra_ipca_reference(window["fim"])
    if start > end or end > today.strftime("%Y-%m"):
        raise ValueError(f"Período inválido na tabela {table}: {start} a {end}")
    categories, by_prefix = sidra_ipca_categories(meta, table) if table != 1737 else ({}, {})
    return start, end, categories, by_prefix


def parse_sidra_ipca(rows, metrics, areas, category_codes, months):
    expected = {(area, code) for area in areas.values() for code in category_codes}
    if not isinstance(rows, list) or sorted(row["id"] for row in rows) != sorted(metrics):
        raise ValueError("Resposta SIDRA sem todas as variáveis solicitadas")
    result = {area: {} for area in areas.values()}
    references = set(months)
    for variable in rows:
        metric = metrics[variable["id"]]
        seen = set()
        for group in variable["resultados"]:
            if group["classificacoes"]:
                classification, = group["classificacoes"]
                if classification["id"] != "315":
                    raise ValueError("Classificação SIDRA inesperada")
                code, = classification["categoria"]
            else:
                code = IPCA_GENERAL
            for regional in group["series"]:
                location = regional["localidade"]
                area = areas[(location["nivel"]["id"], location["id"])]
                key = area, code
                values = {sidra_ipca_reference(key): value for key, value in regional["serie"].items()}
                if key in seen or key not in expected or values.keys() != references:
                    raise ValueError(f"Série SIDRA inválida: {area} / {code} / {metric}")
                seen.add(key)
                result[area].setdefault(code, {})[metric] = values
        if seen != expected:
            raise ValueError(f"Cobertura SIDRA incompleta para {metric}")

    for categories in result.values():
        for series in categories.values():
            zero_weight_months = {month for month, raw in series.get("p", {}).items() if raw == "-"}
            for metric, values in series.items():
                for reference, raw in values.items():
                    if raw == "-":
                        # O traço é zero absoluto no SIDRA. Sem peso na cesta, a variação não se aplica.
                        value = None if metric != "p" and reference in zero_weight_months else 0.0
                    else:
                        value = numeric(raw)
                    if value is not None and (value < -100 or (metric == "p" and not 0 <= value <= 100)):
                        raise ValueError(f"Percentual inválido no SIDRA: {raw!r}")
                    values[reference] = value
    return result


def collect_ipca(cache, today):
    meta = {}
    for table in (1737, 1419, 7060):
        variables = {"63": "m"} if table == 1737 else IPCA_METRICS
        metadata_url = f"{SIDRA_API}/{table}/metadados"
        meta[table] = cache.json(f"sidra-{table}-meta.json", metadata_url,
                                 lambda data: sidra_ipca_meta(data, table, variables, today))

    long_start, long_end, _, _ = meta[1737]
    long_months = month_range(long_start, long_end)
    long_url = f"{SIDRA_API}/1737/periodos/all/variaveis/63?" + urlencode({"localidades": "N1[1]"})
    long_rows = read_sidra_ipca(cache, "sidra-1737-long.json", long_url, {"63": "m"},
                                {("N1", "1"): "BR"}, {IPCA_GENERAL}, long_months)
    long_series = long_rows["BR"][IPCA_GENERAL]["m"]

    regional = {area: {metric: {} for metric in ("m", "ano", "a12")} for area in IPCA_AREAS.values()}
    annual = {}
    current_categories = meta[7060][2]
    group_prefixes = {
        prefix: code for prefix, code in meta[7060][3].items() if len(prefix) == 1
    }
    groups = {prefix: {metric: {} for metric in IPCA_METRICS.values()} for prefix in group_prefixes}
    current_months = month_range(*meta[7060][:2])
    historic_months = month_range(*meta[1419][:2])
    months = historic_months + current_months
    if (historic_months[0], historic_months[-1], current_months[0]) != ("2012-01", "2019-12", "2020-01"):
        raise ValueError("Os períodos oficiais das bases de IPCA mudaram")

    for table in (1419, 7060):
        start, end, categories, _ = meta[table]
        for year in range(int(start[:4]), int(end[:4]) + 1):
            references = month_range(max(start, f"{year}-01"), min(end, f"{year}-12"))
            codes = "%7C".join(reference.replace("-", "") for reference in references)
            variable_path = "%7C".join(IPCA_METRICS)
            query = urlencode({"localidades": IPCA_AREA_QUERY, "classificacao": "315[all]"})
            url = f"{SIDRA_API}/{table}/periodos/{codes}/variaveis/{variable_path}?{query}"
            series = read_sidra_ipca(cache, f"sidra-{table}-{year}.json", url,
                                     IPCA_METRICS, IPCA_AREAS, categories, references)
            for area, metrics in regional.items():
                for metric, values in metrics.items():
                    values.update(series[area][IPCA_GENERAL][metric])

            national = series["BR"]
            if any(national[IPCA_GENERAL]["m"][month] is None for month in references):
                raise ValueError(f"IPCA geral incompleto no Brasil em {year}")
            if table == 7060:
                for prefix, code in group_prefixes.items():
                    for metric, values in groups[prefix].items():
                        values.update(national[code][metric])
            annual[year] = {
                "ano": year, "base": f"SIDRA {table}", "meses": references,
                "series": {
                    code: {metric: [values[month] for month in references] for metric, values in metrics.items()}
                    for code, metrics in national.items()
                },
            }

    latest = current_months[-1]
    latest_year = annual[int(latest[:4])]["series"]
    hierarchy = {
        "ultimaReferencia": latest,
        "base": "SIDRA 7060 (POF 2017–2018)",
        "nodes": [
            dict(node, pesoAtual=latest_year[code]["p"][-1],
                 ultVarMes=latest_year[code]["m"][-1], ultVarAno=latest_year[code]["ano"][-1],
                 ultVar12m=latest_year[code]["a12"][-1])
            for code, node in current_categories.items()
        ],
    }
    summary_fields = {
        "ultimaReferencia": latest,
        "anosDisponiveis": sorted(year for year in annual if year >= 2020),
        "ipca_longo": long_series,
        "meses": months,
        "serieRegioes": {
            area: {metric: [values[month] for month in months] for metric, values in metrics.items()}
            for area, metrics in regional.items()
        },
        "grupos": [
            dict(codigo=prefix, nome=current_categories[code]["nome"], pesoAtual=groups[prefix]["p"][latest],
                 **{metric: [groups[prefix][metric].get(month) for month in months]
                    for metric in ("m", "ano", "a12")})
            for prefix, code in sorted(group_prefixes.items())
        ],
    }
    coverage = {
        "origem": [f"https://sidra.ibge.gov.br/tabela/{table}" for table in (1737, 1419, 7060)],
        "periodo": {
            "1737": [long_start, long_end],
            "1419": [historic_months[0], historic_months[-1]],
            "7060": [current_months[0], latest],
            "serieRegioes": {
                area: period([month for month, value in metrics["m"].items() if value is not None])
                for area, metrics in regional.items()
            },
        },
        "cobertura": "Brasil, RMs de Fortaleza e Recife e município de São Luís. "
                     "Os quatro indicadores por categoria e área ficam no cache original. "
                     "Os JSONs anuais publicam o detalhamento do Brasil. "
                     "O resumo compara o índice geral das quatro áreas.",
        "limites": "O detalhe de 2012 a 2019 usa a POF 2008–2009 (1419). "
                   "Desde 2020 usa a POF 2017–2018 (7060). "
                   "A hierarquia e os grupos do resumo seguem a base atual. "
                   "São Luís tem variação mensal desde maio de 2018. "
                   "Fortaleza e Recife representam regiões metropolitanas. "
                   "Séries indisponíveis e variações com traço e peso nulo na cesta aparecem como null. "
                   "Peso com traço significa zero absoluto de acordo com a convenção do SIDRA.",
    }
    return summary_fields, hierarchy, annual, coverage


def read_sidra_ipca(cache, name, url, metrics, areas, categories, months):
    return cache.json(name, url, lambda data: parse_sidra_ipca(data, metrics, areas, categories, months))


def parse_sgs(rows, today):
    observations = {}
    if not isinstance(rows, list) or not rows:
        raise ValueError("SGS sem observações")
    for row in rows:
        day = datetime.strptime(row["data"], "%d/%m/%Y").date()
        reference = day.strftime("%Y-%m")
        value = numeric(row["valor"])
        if day.day != 1 or day > today or reference in observations or (value is not None and value < -100):
            raise ValueError(f"Observação mensal inválida: {row!r}")
        observations[reference] = value
    if not any(value is not None for value in observations.values()):
        raise ValueError("SGS sem valores numéricos")
    return observations


def compound_12(observations, reference):
    year, month = map(int, reference.split("-"))
    first = f"{year - 1:04d}-{month + 1:02d}" if month < 12 else f"{year:04d}-01"
    values = [observations.get(key) for key in month_range(first, reference)]
    if any(value is None for value in values):
        return None
    return round((math.prod(1 + value / 100 for value in values) - 1) * 100, 2)


def collect_sgs(cache, today):
    sources = {}
    coverage = {}
    for series_id in SGS_NAMES:
        url = SGS.format(id=series_id)
        try:
            observations = cache.json(f"sgs-{series_id}.json", url, lambda rows: parse_sgs(rows, today))
        except (OSError, requests.RequestException, ValueError, KeyError, TypeError) as exc:
            print(f"SGS {series_id}: {exc}", file=sys.stderr, flush=True)
            observations = {}
        sources[series_id] = observations
        coverage[series_id] = {
            "origem": url,
            "periodo": period([key for key, value in observations.items() if value is not None]),
            "motivo": None if observations else "Resposta oficial indisponível ou sem série mensal válida.",
        }
    valid_months = [
        {key for key, value in observations.items() if value is not None}
        for observations in sources.values() if observations
    ]
    common = set.intersection(*valid_months) if valid_months else set()
    reference = max(common or set().union(*valid_months), default=None)
    summary = {
        "ultimaRef": reference,
        "series": [
            {"id": key, "nome": name, "valor": sources[key].get(reference),
             "a12": compound_12(sources[key], reference) if reference else None}
            for key, name in SGS_NAMES.items()
        ],
    }
    return summary, sources, coverage


def serie_local(fonte, series, motivo=None):
    return dict(disponivel=bool(series), fonte=fonte, motivo=motivo, series=series)


def ler_sinapi(data, variables):
    if not isinstance(data, list) or len(data) != len(variables):
        raise ValueError("SINAPI: variáveis ausentes ou repetidas")
    series = {}
    for item in data:
        variable = item.get("id")
        if variable not in variables or variable in series:
            raise ValueError("SINAPI: variável inesperada")
        result, = item.get("resultados", [])
        region, = result.get("series", [])
        place = region.get("localidade", {})
        if place.get("id") != "22" or place.get("nivel", {}).get("id") != "N3":
            raise ValueError("SINAPI: localidade diferente do Piauí")
        rows = region.get("serie", {})
        if not rows:
            raise ValueError("SINAPI: série vazia")
        values = {}
        for raw_month, raw_value in rows.items():
            if not re.fullmatch(r"\d{4}(0[1-9]|1[0-2])", raw_month):
                raise ValueError("SINAPI: mês inválido")
            if raw_month < "202001":
                continue
            month = f"{raw_month[:4]}-{raw_month[4:]}"
            values[month] = 0.0 if raw_value == "-" else numeric(raw_value)
        if not any(value is not None for value in values.values()):
            raise ValueError("SINAPI: série sem valores a partir de 2020")
        series[variable] = values
    return {variables[key]: rows for key, rows in series.items()}


def collect_sinapi(cache):
    specs = {
        2296: {"48": "custoComDeson", "1196": "varMesComDeson"},
        6586: {"9327": "custoSemDeson", "9333": "varMesSemDeson"},
    }
    sources, missing, values = {}, [], {}
    for table, variables in specs.items():
        url = f"{SIDRA_API}/{table}/periodos/all/variaveis/{'|'.join(variables)}?localidades=N3[22]"
        sources[str(table)] = url
        try:
            values.update(cache.json(f"sinapi-{table}.json", url, lambda payload: ler_sinapi(payload, variables)))
        except (OSError, ValueError, KeyError, TypeError):
            missing.append(str(table))
    fields = [key for variables in specs.values() for key in variables.values()]
    months = sorted({month for rows in values.values() for month in rows})
    series = [dict(mes=month, **{key: values.get(key, {}).get(month) for key in fields}) for month in months]
    reason = None if series else "As consultas SINAPI 2296 e 6586 não retornaram dados válidos para o Piauí."
    coverage = dict(
        origem=sources,
        periodo=[months[0], months[-1]] if months else None,
        limites="Mensal a partir de 2020, para o estado do Piauí. Custos em R$/m², variações em %. Campos ausentes são nulos.",
    )
    if missing:
        coverage["tabelasIndisponiveis"] = missing
    return serie_local("IBGE SIDRA 2296/6586 (Piauí)", series, reason), coverage


def ler_dieese(data, year, month):
    if not isinstance(data, list) or not all(isinstance(page, str) for page in data):
        raise ValueError("DIEESE: índice de texto do boletim inválido")
    reference = f"{MESES_PT[month - 1]} de {year}"
    pages = (
        re.sub(r"\s+", " ", page.casefold()) for page in data
        if re.search(r"\btabela 1\b", page, re.IGNORECASE)
    )
    money = r"[\d.]+,\d{2}"
    matches = []
    for page in pages:
        table = page.split("tabela 1", 1)[1].split("fonte:", 1)[0]
        if all(marker in table for marker in (reference, "salário mínimo líquido", "tempo de trabalho")):
            matches.extend(re.findall(
                rf"\bteresina(?:\s*\(\d+\))?\s+({money})\s+-?{money}\s+({money})\s+(\d{{1,3}})h([0-5]\d)m\b",
                table,
            ))
    if len(matches) != 1:
        raise ValueError("DIEESE: linha única de Teresina ausente na Tabela 1 da competência")
    cost, pct, hours, minutes = matches[0]
    value = float(cost.replace(".", "").replace(",", "."))
    percent = float(pct.replace(".", "").replace(",", "."))
    if value <= 0 or not 0 < percent < 100 or not 0 < int(hours) < 220:
        raise ValueError("DIEESE: valores de Teresina fora do intervalo esperado")
    return dict(mes=f"{year:04d}-{month:02d}", valor=value, pctSalarioMin=percent,
                horasTrabalho=f"{int(hours):02d}:{minutes}")


def collect_dieese(cache, today):
    series, missing = [], []
    for year in range(DIEESE_INICIO // 100, today.year + 1):
        for month in range(1, 13):
            ref = year * 100 + month
            if not DIEESE_INICIO <= ref < today.year * 100 + today.month:
                continue
            url = f"{DIEESE_BOLETINS}/{year}/{ref}cestabasica/search.json"
            try:
                series.append(cache.json(f"dieese-{ref}.json", url, lambda data: ler_dieese(data, year, month)))
            except (OSError, ValueError):
                missing.append(f"{year:04d}-{month:02d}")
    reason = None if series else "Nenhum boletim estruturado do DIEESE retornou uma linha válida para Teresina."
    coverage = dict(
        origem=DIEESE_BOLETINS,
        periodo=[series[0]["mes"], series[-1]["mes"]] if series else None,
        limites="Tabela 1 dos boletins oficiais com índice de texto em JSON, disponível a partir de ago/2025 neste recorte. Percentual sobre o salário mínimo líquido e tempo de trabalho publicados pelo DIEESE/Conab.",
        mesesSemTabelaValidada=missing,
    )
    return serie_local("DIEESE/Conab", series, reason), coverage


def ler_anp_semanal(path, start, end):
    by_product = defaultdict(dict)
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    try:
        rows = book.active.iter_rows(min_row=10, values_only=True)
        header = next(rows)
        expected = ("MUNICÍPIO", "ESTADO", "BANDEIRA", "PRODUTO", "UNIDADE DE MEDIDA",
                    "PREÇO DE REVENDA", "DATA DA COLETA")
        if header[0] != "CNPJ" or header[8:15] != expected:
            raise ValueError("ANP: cabeçalho inesperado")
        for row in rows:
            product = row[11]
            if row[8] != "TERESINA" or row[9] not in ("PI", "PIAUI", "PIAUÍ") or product not in COMBUSTIVEIS_LPC:
                continue
            cnpj = re.sub(r"[./-]", "", str(row[0])).zfill(14)
            unit, price, collected = row[12:15]
            if (not isinstance(collected, datetime) or not start <= collected.date() <= end
                    or unit != COMBUSTIVEIS_LPC[product][1] or not re.fullmatch(r"\d{14}", cnpj)
                    or not isinstance(price, (float, int)) or not math.isfinite(price) or price <= 0):
                raise ValueError("ANP: observação inválida em Teresina")
            previous = by_product[product].get(cnpj)
            if previous is None or collected >= previous[0]:
                by_product[product][cnpj] = collected, price
    finally:
        book.close()
    result = []
    for product, sample in sorted(by_product.items()):
        name, unit = COMBUSTIVEIS_LPC[product]
        result.append(dict(inicio=str(start), fim=str(end), produto=name, unidade=unit,
                           precoMedio=round(mean(price for _, price in sample.values()), 3), n=len(sample)))
    return result


def collect_anp_local(cache, legacy_cache):
    files = {}
    for path in sorted(legacy_cache.glob("revendas_lpc_*.xlsx")):
        parts = re.findall(r"\d{4}[-_]\d{2}[-_]\d{2}", path.name)
        if len(parts) != 2:
            continue
        start, end = (date.fromisoformat(part.replace("_", "-")) for part in parts)
        if start.weekday() == 6 and end == start + timedelta(days=6):
            files[start, end] = path
    series, missing = [], []
    for (start, end), path in sorted(files.items()):
        try:
            weekly = ler_anp_semanal(path, start, end)
        except (OSError, ValueError, BadZipFile, StopIteration):
            missing.append(str(start))
            continue
        if weekly:
            cache.record(f"{ANP_LPC}arquivos-lpc/{start.year}/{path.name}", path)
            series.extend(weekly)
    reason = None if series else "Não há planilhas LPC semanais válidas de Teresina no cache compartilhado com o Radar da Gasolina."
    coverage = dict(
        origem=f"{ANP_LPC}levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas/",
        periodo=[series[0]["inicio"], series[-1]["fim"]] if series else None,
        limites="Amostra semanal das planilhas LPC disponíveis no cache local. Média simples por produto e CNPJ usando a coleta mais recente. Diesel S10 e S500 separados, GLP em botijão de 13 kg. A amostra varia por semana.",
        semanasInvalidas=missing,
    )
    return serie_local("ANP", series, reason), coverage


def collect_local(cache, today, legacy_cache):
    output = {"meta": {"atualizadoEm": today.isoformat()}}
    coverage = {}
    output["dieeseCesta"], coverage["dieeseCesta"] = collect_dieese(cache, today)
    output["sinapiPi"], coverage["sinapiPi"] = collect_sinapi(cache)
    reason = "A CEPRO publicou boletins históricos em PDF e informes sobre a cesta básica. Não foi encontrada API ou planilha pública validável da série mensal do IPC de Teresina."
    output["ceproIpc"] = serie_local("CEPRO/SEPLAN-PI", [], reason)
    coverage["ceproIpc"] = dict(origem=CEPRO_REFERENCIAS, periodo=None, limites=reason)
    output["combustiveisAnp"], coverage["combustiveisAnp"] = collect_anp_local(cache, legacy_cache)
    return output, coverage


def update_manifest(current, entry):
    # A seção do módulo carrega hashes próprios, inclusive quando reaproveita uma fonte da ANP.
    current.setdefault("atualizado", entry["atualizado"])
    current.setdefault("sha256", {})
    current["inflacao"] = entry
    return current


def sync(offline=False, fill=False, *, output=OUT, cache_dir=CACHE, today=None, anp_cache=None):
    today = today or date.today()
    cache = SourceCache(offline, fill, cache_dir)
    if anp_cache is None:
        own_cache = cache_dir.parent
        sibling_cache = ROOT.parent / "02-bolso-teresina/pipelines/.cache"
        anp_cache = own_cache if any(own_cache.glob("revendas_lpc_*.xlsx")) else sibling_cache
    try:
        ipca, hierarchy, annual, ipca_coverage = collect_ipca(cache, today)
        bcb, sgs, sgs_coverage = collect_sgs(cache, today)
        local, local_coverage = collect_local(cache, today, anp_cache)
    finally:
        cache.session.close()

    long_series = {"BR": ipca["ipca_longo"], "INPC_BR": sgs["188"], "IGPM": sgs["189"]}
    long_dates = {key for values in long_series.values() for key, value in values.items() if value is not None}
    months_long = month_range(min(long_dates), max(long_dates))
    summary = {
        "meta": {
            "atualizadoEm": str(today),
            "ultimaReferencia": ipca["ultimaReferencia"],
            "bases": BASES,
            "anosDisponiveis": ipca["anosDisponiveis"],
            "notaMetodologica": METHODOLOGY,
        },
        "regioes": REGIONS,
        "mesesLongo": months_long,
        "serieGeralLongo": {
            key: [values.get(month) for month in months_long] for key, values in long_series.items()
        },
        "meses": ipca["meses"],
        "serieRegioes": ipca["serieRegioes"],
        "grupos": ipca["grupos"],
        "bcb": bcb,
    }
    datasets = {
        "resumo.json": summary, "hierarquia.json": hierarchy, "teresina.json": local,
        **{f"subitens-{year}.json": item for year, item in sorted(annual.items())},
    }
    payloads = {name: json_bytes(data) for name, data in datasets.items()}
    entry = {
        "atualizado": str(today),
        "periodo": period(ipca["meses"]),
        "bases": BASES,
        "cobertura": {"ibge": ipca_coverage, "sgs": sgs_coverage, "local": local_coverage},
        "limites": (
            METHODOLOGY + " Símbolos de indisponibilidade são representados por null. "
            "O painel SGS usa a última competência comum às séries disponíveis, usando a mais recente "
            "se não houver interseção. O acumulado do SGS encadeia as 12 taxas mensais publicadas, "
            "com possíveis diferenças de arredondamento em relação ao acumulado oficial. "
            "O SINAPI mede custos estaduais. O levantamento da ANP tem periodicidade semanal."
        ),
        "sha256": dict(sorted(cache.sources.items())),
        "arquivos": {name: hashlib.sha256(data).hexdigest() for name, data in payloads.items()},
    }
    manifest_path = output / "manifest.json"
    current = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    for name, data in payloads.items():
        atomic_write(output / "inflacao" / name, data)
    atomic_write(manifest_path, json_bytes(update_manifest(current, entry), indent=2))
    return entry


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--offline", action="store_true", help="Usa somente o cache local")
    mode.add_argument("--fill-cache", action="store_true", help="Baixa apenas fontes ausentes do cache")
    args = parser.parse_args()
    sync(args.offline, args.fill_cache)
