"""Pipeline 3.1 — Mapa dos Apagões de Teresina (ANEEL · Equatorial Piauí).

Consome dados reais do Portal de Dados Abertos da ANEEL:
- IndQual Município (relacionamento oficial IBGE 2211001 <-> IdeConjUnidConsumidoras)
- Indicadores Coletivos de Continuidade (DEC, FEC, NumCon e componentes de origem, 2020-2029)
- Limites Regulatórios de Continuidade (DEC e FEC por conjunto e ano)
- Compensações Financeiras de Continuidade (valores pagos em R$ e UCs compensadas, 2020-2029)
- Climatologia mensal real de Teresina (Open-Meteo via Especial #01) para cruzamento Apagão × Calor.
"""

from __future__ import annotations

import csv
import io
import json
import math
import shutil
import ssl
import urllib.request
import zipfile
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parent
PROJ01_DATA = REPO_ROOT / "01-bairros-e-clima" / "public" / "data"
DATA_DIR = ROOT / "public" / "data"
CACHE_DIR = ROOT / "pipelines" / ".cache" / "aneel"

EQUATORIAL_PI_CNPJ = "06840748000189"
EQUATORIAL_PI_CNPJ_BYTES = EQUATORIAL_PI_CNPJ.encode("ascii")
TERESINA_IBGE = "2211001"

ANEEL_URLS = {
    "indqual-municipio.csv": (
        "https://dadosabertos.aneel.gov.br/dataset/db9c9f60-b3b5-4504-9dfe-2637922d53ce/"
        "resource/3f841488-80a8-42f2-a6ca-e0c593b228de/download/indqual-municipio.csv"
    ),
    "indicadores-continuidade-coletivos-limite.csv": (
        "https://dadosabertos.aneel.gov.br/dataset/d5f0712e-62f6-4736-8dff-9991f10758a7/"
        "resource/fd69e1dd-fd66-4269-b60c-cc0b7eb221b4/download/indicadores-continuidade-coletivos-limite.csv"
    ),
    "indicadores-continuidade-coletivos-2020-2029.zip": (
        "https://dadosabertos.aneel.gov.br/dataset/d5f0712e-62f6-4736-8dff-9991f10758a7/"
        "resource/4493985c-baea-429c-9df5-3030422c71d7/download/indicadores-continuidade-coletivos-2020-2029.zip"
    ),
    "indicadores-continuidade-coletivos-compensacao-2020-2029.zip": (
        "https://dadosabertos.aneel.gov.br/dataset/d5f0712e-62f6-4736-8dff-9991f10758a7/"
        "resource/364d945e-a18b-4111-ab1b-73aa0f7b06b1/download/indicadores-continuidade-coletivos-compensacao-2020-2029.zip"
    ),
}

# Indicadores de compensação efetivamente paga a consumidores (BT, MT, AT; continuidade, DICRI e DS)
COMP_PG_CODES = {
    "PGUCBTU", "PGUCBTNU", "PGUCMTU", "PGUCMTNU", "PGUCAT",
    "PGUCBTUDC", "PGUCBTNUDC", "PGUCMTUDC", "PGUCMTNUDC", "PGUCATDC",
    "PGUCBTUDS", "PGUCBTNUDS", "PGUCMTUDS", "PGUCMTNUDS", "PGUCATDS",
}
COMP_QT_CODES = {
    "QTUCBTU", "QTUCBTNU", "QTUCMTU", "QTUCMTNU", "QTUCAT",
    "QTUCBTUDC", "QTUCBTNUDC", "QTUCMTUDC", "QTUCMTNUDC", "QTUCATDC",
    "QTUCBTUDS", "QTUCBTNUDS", "QTUCMTUDS", "QTUCMTNUDS", "QTUCATDS",
}

MESES_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]

# Referência geográfica orientativa (bairros/regiões de referência da subestação/conjunto — sem inferir polígono)
REGIAO_HINT = {
    "CENTRO": "Centro / Região Central",
    "JOCKEY": "Zona Leste (Jóquei, Fátima, Horto)",
    "ININGA": "Zona Leste (Ininga, Planalto, Morada do Sol)",
    "SATÉLITE": "Zona Leste / Saída Altos (Satélite, Vale Quem Tem + vizinhos)",
    "MARQUÊS": "Zona Norte / Centro-Norte (Marquês, Primavera, Aeroporto)",
    "POTY": "Zona Norte (Mocambinho, Poti Velho, Santa Maria)",
    "MACAÚBA": "Zona Sul / Centro-Sul (Macaúba, Monte Castelo, Vermelha)",
    "POLO": "Zona Sul (Distrito Industrial, Promorar, Saci)",
    "ESPLANADA": "Zona Sul (Esplanada, Porto Alegre, Santo Antônio)",
    "RENASCENÇA": "Zona Sudeste (Grande Dirceu / Renascença, Itararé)",
    "TERESINA": "Área urbana mista de Teresina",
    "MARAMBÁIA": "Extremo Norte / Rural + José de Freitas e União",
    "NAZÁRIA": "Extremo Sul / Rural + Nazária e Demerval Lobão",
    "DEMERVAL LOBÃO": "Borda Sul / Rural + Demerval Lobão, Beneditinos e Lagoa do Piauí",
}

HEADERS = {"User-Agent": "Teresinapedia/1.0 (https://www.teresinapedia.online; civic open data)"}


def _parse_br_float(raw: str) -> float:
    s = raw.strip().strip('"').replace(".", "").replace(",", ".") if "," in raw else raw.strip().strip('"')
    if not s:
        return 0.0
    return float(s)


def _decode_smart(raw_bytes: bytes) -> str:
    for enc in ("utf-8-sig", "cp1252", "latin-1"):
        try:
            return raw_bytes.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw_bytes.decode("latin-1", errors="replace")


def _ensure_file(name: str, url: str, offline: bool) -> Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    dst = CACHE_DIR / name
    if dst.exists() and dst.stat().st_size > 1000:
        return dst
    if offline:
        raise FileNotFoundError(f"Arquivo ANEEL ausente no cache offline: {dst}")
    ctx = ssl.create_default_context()
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, context=ctx, timeout=300) as resp, open(str(dst) + ".tmp", "wb") as out:
        while True:
            chunk = resp.read(1024 * 512)
            if not chunk:
                break
            out.write(chunk)
    Path(str(dst) + ".tmp").replace(dst)
    return dst


def _pearson(xs: list[float], ys: list[float]) -> float | None:
    if len(xs) != len(ys) or len(xs) < 3:
        return None
    mx = sum(xs) / len(xs)
    my = sum(ys) / len(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    denx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    deny = math.sqrt(sum((y - my) ** 2 for y in ys))
    if denx == 0 or deny == 0:
        return None
    return round(num / (denx * deny), 3)


def _iter_zip_matching_lines(zip_path: Path, needle: bytes):
    """Lê CSV grande dentro de ZIP em blocos de 8 MB filtrando em bytes (5x mais rápido)."""
    with zipfile.ZipFile(zip_path) as zf:
        csv_name = [n for n in zf.namelist() if n.lower().endswith(".csv")][0]
        with zf.open(csv_name) as raw:
            raw.readline()  # cabeçalho
            buf = b""
            while True:
                chunk = raw.read(8 * 1024 * 1024)
                if not chunk:
                    break
                data = buf + chunk
                lines = data.split(b"\n")
                buf = lines.pop()
                for bline in lines:
                    if needle in bline:
                        yield bline
            if buf and needle in buf:
                yield buf


def _format_name(nome_upper: str) -> str:
    # Mantém acentos e normaliza capitalização legível
    small = {"de", "do", "da", "dos", "das", "e"}
    words = nome_upper.strip().split()
    out = []
    for idx, w in enumerate(words):
        low = w.lower()
        if idx > 0 and low in small:
            out.append(low)
        else:
            out.append(low[:1].upper() + low[1:])
    return " ".join(out)


def run(offline: bool = False) -> dict[str, Any]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    paths = {
        fname: _ensure_file(fname, url, offline=offline)
        for fname, url in ANEEL_URLS.items()
    }

    # 1. Ler IndQual Município (CodMunicipio == 2211001)
    mun_txt = _decode_smart(paths["indqual-municipio.csv"].read_bytes())
    teresina_ids: set[str] = set()
    muns_by_cid: dict[str, list[dict[str, str]]] = defaultdict(list)
    aneel_data_geracao = ""

    for row in csv.DictReader(io.StringIO(mun_txt), delimiter=";"):
        if not aneel_data_geracao and row.get("DatGeracaoConjuntoDados"):
            aneel_data_geracao = row["DatGeracaoConjuntoDados"].strip()
        cid = row["IdeConjUnidConsumidoras"].strip()
        cod_mun = row["CodMunicipio"].strip()
        nom_mun = row["NomMunicipio"].strip()
        uf = row["SigUF"].strip()
        muns_by_cid[cid].append({"ibge": cod_mun, "nome": nom_mun, "uf": uf})
        if cod_mun == TERESINA_IBGE:
            teresina_ids.add(cid)

    # Deduplicar municípios por conjunto
    muns_clean: dict[str, list[str]] = {}
    escopo_by_cid: dict[str, str] = {}
    for cid in teresina_ids:
        seen = []
        for m in muns_by_cid[cid]:
            label = m["nome"]
            if label not in seen:
                seen.append(label)
        seen.sort(key=lambda x: (0 if x.lower() == "teresina" else 1, x))
        muns_clean[cid] = seen
        escopo_by_cid[cid] = "exclusivo_teresina" if len(seen) == 1 else "compartilhado"

    # 2. Ler Limites Regulatórios (DEC e FEC) para Equatorial Piauí
    limites: dict[tuple[str, int], dict[str, float]] = defaultdict(dict)
    names_from_lim: dict[str, str] = {}
    with open(paths["indicadores-continuidade-coletivos-limite.csv"], "rb") as raw:
        raw.readline()
        for bline in raw:
            if EQUATORIAL_PI_CNPJ_BYTES not in bline:
                continue
            line = _decode_smart(bline)
            parts = [p.strip('"').strip() for p in line.strip().split(";")]
            if len(parts) < 8:
                continue
            _, _agente, cnpj, cid, nome, ind, ano_s, val_s = parts[:8]
            if cnpj != EQUATORIAL_PI_CNPJ or cid not in teresina_ids:
                continue
            if ind not in ("DEC", "FEC"):
                continue
            ano = int(ano_s)
            if ano < 2020:
                continue
            names_from_lim[cid] = nome
            limites[(cid, ano)][ind] = round(_parse_br_float(val_s), 2)

    # 3. Ler Indicadores Coletivos 2020-2029 (DEC, FEC, NumCon, origem)
    monthly: dict[tuple[str, int, int], dict[str, float]] = defaultdict(dict)
    names_by_cid: dict[str, str] = dict(names_from_lim)
    coletivos_geracao = ""

    for bline in _iter_zip_matching_lines(
        paths["indicadores-continuidade-coletivos-2020-2029.zip"], EQUATORIAL_PI_CNPJ_BYTES
    ):
        line = bline.decode("utf-8-sig", errors="replace")
        parts = [p.strip('"').strip() for p in line.strip().split(";")]
        if len(parts) < 9:
            continue
        dat_ger, cid, nome, _agente, cnpj, ind, ano_s, per_s, val_s = parts[:9]
        if cnpj != EQUATORIAL_PI_CNPJ or cid not in teresina_ids:
            continue
        if not coletivos_geracao and dat_ger:
            coletivos_geracao = dat_ger
        if ind not in ("DEC", "FEC", "NumCon", "DECIP", "DECIND", "DECINC", "DECXN", "DECXP"):
            continue
        ano = int(ano_s)
        mes = int(per_s)
        if not (1 <= mes <= 12):
            continue
        names_by_cid[cid] = nome
        monthly[(cid, ano, mes)][ind] = _parse_br_float(val_s)

    # 4. Ler Compensações 2020-2029 (valores em R$ e qtde UCs compensadas)
    comp_monthly_rs: dict[tuple[str, int, int], float] = defaultdict(float)
    comp_monthly_ucs: dict[tuple[str, int, int], int] = defaultdict(int)
    comp_years_with_data: set[int] = set()

    for bline in _iter_zip_matching_lines(
        paths["indicadores-continuidade-coletivos-compensacao-2020-2029.zip"], EQUATORIAL_PI_CNPJ_BYTES
    ):
        line = bline.decode("utf-8-sig", errors="replace")
        parts = [p.strip('"').strip() for p in line.strip().split(";")]
        if len(parts) < 9:
            continue
        _dat, _agente, cnpj, cid, _nome, ind, ano_s, per_s, val_s = parts[:9]
        if cnpj != EQUATORIAL_PI_CNPJ or cid not in teresina_ids:
            continue
        if ind not in COMP_PG_CODES and ind not in COMP_QT_CODES:
            continue
        ano = int(ano_s)
        mes = int(per_s)
        if not (1 <= mes <= 12):
            continue
        val = _parse_br_float(val_s)
        if val > 0:
            comp_years_with_data.add(ano)
        if ind in COMP_PG_CODES:
            comp_monthly_rs[(cid, ano, mes)] += val
        elif ind in COMP_QT_CODES:
            comp_monthly_ucs[(cid, ano, mes)] += int(round(val))

    # 5. Organizar anos e conjuntos
    anos_set = sorted({ano for (_cid, ano, _mes) in monthly.keys()})
    latest_year = max(anos_set)
    latest_months_in_latest_year = sorted({mes for (_cid, ano, mes) in monthly.keys() if ano == latest_year})
    latest_year_complete = len(latest_months_in_latest_year) == 12
    latest_complete_year = latest_year if latest_year_complete else max(a for a in anos_set if a < latest_year)
    latest_ym = f"{latest_year}-{max(latest_months_in_latest_year):02d}"

    # Agregar por (cid, ano)
    by_cid_year: dict[tuple[str, int], list[dict[str, Any]]] = defaultdict(list)
    for (cid, ano, mes), vals in sorted(monthly.items()):
        if "DEC" not in vals:
            continue
        by_cid_year[(cid, ano)].append({
            "mes": mes,
            "dec": round(vals.get("DEC", 0.0), 2),
            "fec": round(vals.get("FEC", 0.0), 2),
            "ucs": int(round(vals.get("NumCon", 0.0))),
            "dec_programada": round(vals.get("DECIP", 0.0) + vals.get("DECXP", 0.0), 2),
            "dec_nao_programada": round(vals.get("DECIND", 0.0) + vals.get("DECXN", 0.0), 2),
            "dec_dia_critico": round(vals.get("DECINC", 0.0), 2),
            "comp_rs": round(comp_monthly_rs.get((cid, ano, mes), 0.0), 2),
            "comp_ucs": int(comp_monthly_ucs.get((cid, ano, mes), 0)),
        })

    # Construir tabela de conjuntos (todos os conjuntos de 2020..latest com flag ativo_atual)
    cids_present = sorted({cid for (cid, _ano) in by_cid_year.keys()}, key=int)
    conjuntos_out: list[dict[str, Any]] = []

    for cid in cids_present:
        nome_oficial = names_by_cid.get(cid, f"CONJUNTO {cid}").strip()
        nome_legivel = _format_name(nome_oficial)
        anos_cid = sorted({ano for (c, ano) in by_cid_year.keys() if c == cid})
        ativo_atual = latest_year in anos_cid

        serie_anual = []
        for ano in anos_cid:
            ms = by_cid_year[(cid, ano)]
            n_meses = len(ms)
            dec_total = round(sum(x["dec"] for x in ms), 2)
            fec_total = round(sum(x["fec"] for x in ms), 2)
            ucs_list = [x["ucs"] for x in ms if x["ucs"] > 0]
            ucs_medio = int(round(sum(ucs_list) / len(ucs_list))) if ucs_list else 0
            dec_prog = round(sum(x["dec_programada"] for x in ms), 2)
            dec_nprog = round(sum(x["dec_nao_programada"] for x in ms), 2)
            dec_crit = round(sum(x["dec_dia_critico"] for x in ms), 2)
            comp_disponivel = ano in comp_years_with_data
            comp_rs = round(sum(x["comp_rs"] for x in ms), 2) if comp_disponivel else None
            comp_ucs = sum(x["comp_ucs"] for x in ms) if comp_disponivel else None

            lim_dec = limites.get((cid, ano), {}).get("DEC")
            lim_fec = limites.get((cid, ano), {}).get("FEC")

            # Limite proporcional apenas para comparação no ano parcial; ano cheio usa limite integral
            lim_dec_prop = round(lim_dec * (n_meses / 12.0), 2) if (lim_dec is not None and n_meses < 12) else lim_dec
            lim_fec_prop = round(lim_fec * (n_meses / 12.0), 2) if (lim_fec is not None and n_meses < 12) else lim_fec

            violou_dec = bool(lim_dec is not None and dec_total > lim_dec)
            violou_fec = bool(lim_fec is not None and fec_total > lim_fec)
            razao_dec = round(dec_total / lim_dec, 2) if (lim_dec and lim_dec > 0) else None
            razao_fec = round(fec_total / lim_fec, 2) if (lim_fec and lim_fec > 0) else None

            serie_anual.append({
                "ano": ano,
                "meses_apurados": n_meses,
                "completo": n_meses == 12,
                "dec": dec_total,
                "fec": fec_total,
                "limite_dec": lim_dec,
                "limite_fec": lim_fec,
                "limite_dec_proporcional": lim_dec_prop,
                "limite_fec_proporcional": lim_fec_prop,
                "violou_dec": violou_dec,
                "violou_fec": violou_fec,
                "razao_dec_limite": razao_dec,
                "razao_fec_limite": razao_fec,
                "ucs_media": ucs_medio,
                "dec_programada": dec_prog,
                "dec_nao_programada": dec_nprog,
                "dec_dia_critico": dec_crit,
                "compensacao_rs": comp_rs,
                "compensacao_ucs": comp_ucs,
                "mensal": ms,
            })

        # Limites futuros / atuais (2024..2028)
        limites_futuros = {
            str(y): limites[(cid, y)]
            for y in range(2024, 2029)
            if (cid, y) in limites
        }

        conjuntos_out.append({
            "id": cid,
            "slug": f"{cid}-{nome_oficial.lower().replace(' ', '-')}",
            "nome": nome_legivel,
            "nome_oficial": nome_oficial,
            "escopo": escopo_by_cid[cid],
            "municipios": muns_clean[cid],
            "regiao_referencia": REGIAO_HINT.get(nome_oficial.upper(), "Teresina / Região"),
            "ativo_atual": ativo_atual,
            "anos": anos_cid,
            "limites_ciclo": limites_futuros,
            "serie_anual": serie_anual,
        })

    # Ordenar conjuntos: ativos atuais primeiro, depois por DEC no último ano completo (desc)
    def _sort_key(c: dict[str, Any]) -> tuple[int, float, str]:
        ref = next((s for s in c["serie_anual"] if s["ano"] == latest_complete_year), None)
        dec_ref = ref["dec"] if ref else (c["serie_anual"][-1]["dec"] if c["serie_anual"] else 0.0)
        return (0 if c["ativo_atual"] else 1, -dec_ref, c["nome"])

    conjuntos_out.sort(key=_sort_key)

    # 6. Série anual consolidada de Teresina (ponderada por NumCon — método oficial ANEEL)
    def _weighted_year_summary(ano: int, escopo_filter: str | None) -> dict[str, Any]:
        rows = []
        for c in conjuntos_out:
            if escopo_filter and c["escopo"] != escopo_filter:
                continue
            s = next((x for x in c["serie_anual"] if x["ano"] == ano), None)
            if s:
                rows.append((c, s))

        total_ucs = sum(s["ucs_media"] for _, s in rows)
        meses_apurados = max((s["meses_apurados"] for _, s in rows), default=0)

        def _wavg(field: str) -> float | None:
            valid = [(s[field], s["ucs_media"]) for _, s in rows if s[field] is not None and s["ucs_media"] > 0]
            if not valid:
                return None
            w = sum(u for _, u in valid)
            return round(sum(v * u for v, u in valid) / w, 2) if w > 0 else None

        dec_m = _wavg("dec")
        fec_m = _wavg("fec")
        lim_dec_m = _wavg("limite_dec")
        lim_fec_m = _wavg("limite_fec")
        comp_disponivel = ano in comp_years_with_data
        comp_rs = round(sum(s["compensacao_rs"] or 0.0 for _, s in rows), 2) if comp_disponivel else None
        comp_ucs = sum(s["compensacao_ucs"] or 0 for _, s in rows) if comp_disponivel else None
        viol_dec = sum(1 for _, s in rows if s["violou_dec"])
        viol_fec = sum(1 for _, s in rows if s["violou_fec"])

        return {
            "ano": ano,
            "meses_apurados": meses_apurados,
            "completo": meses_apurados == 12,
            "conjuntos_ativos": len(rows),
            "ucs_total": total_ucs,
            "dec_medio": dec_m,
            "fec_medio": fec_m,
            "limite_dec_medio": lim_dec_m,
            "limite_fec_medio": lim_fec_m,
            "conjuntos_acima_limite_dec": viol_dec,
            "conjuntos_acima_limite_fec": viol_fec,
            "compensacao_rs": comp_rs,
            "compensacao_ucs": comp_ucs,
        }

    serie_anual_teresina = [_weighted_year_summary(a, "exclusivo_teresina") for a in anos_set]
    serie_anual_todos = [_weighted_year_summary(a, None) for a in anos_set]

    # 7. Série mensal ponderada (2020-01 .. latest)
    def _build_monthly_series(escopo_filter: str | None) -> list[dict[str, Any]]:
        buckets: dict[tuple[int, int], list[tuple[dict[str, float], float, int]]] = defaultdict(list)
        for (cid, ano, mes), vals in monthly.items():
            if escopo_filter and escopo_by_cid.get(cid) != escopo_filter:
                continue
            if "DEC" not in vals:
                continue
            buckets[(ano, mes)].append((
                vals,
                comp_monthly_rs.get((cid, ano, mes), 0.0),
                comp_monthly_ucs.get((cid, ano, mes), 0),
            ))
        out = []
        for (ano, mes), items in sorted(buckets.items()):
            w_tot = sum(max(1.0, v.get("NumCon", 0.0)) for v, _, _ in items)
            dec_w = sum(v.get("DEC", 0.0) * max(1.0, v.get("NumCon", 0.0)) for v, _, _ in items) / w_tot
            fec_w = sum(v.get("FEC", 0.0) * max(1.0, v.get("NumCon", 0.0)) for v, _, _ in items) / w_tot
            dec_ind = sum((v.get("DECIND", 0.0) + v.get("DECXN", 0.0)) * max(1.0, v.get("NumCon", 0.0)) for v, _, _ in items) / w_tot
            dec_ip = sum((v.get("DECIP", 0.0) + v.get("DECXP", 0.0)) * max(1.0, v.get("NumCon", 0.0)) for v, _, _ in items) / w_tot
            dec_inc = sum(v.get("DECINC", 0.0) * max(1.0, v.get("NumCon", 0.0)) for v, _, _ in items) / w_tot
            ucs_tot = int(round(sum(v.get("NumCon", 0.0) for v, _, _ in items)))
            out.append({
                "ym": f"{ano}-{mes:02d}",
                "ano": ano,
                "mes": mes,
                "label": f"{MESES_PT[mes - 1]}/{str(ano)[2:]}",
                "dec": round(dec_w, 2),
                "fec": round(fec_w, 2),
                "dec_nao_programada": round(dec_ind, 2),
                "dec_programada": round(dec_ip, 2),
                "dec_dia_critico": round(dec_inc, 2),
                "ucs": ucs_tot,
                "compensacao_rs": round(sum(c for _, c, _ in items), 2),
                "compensacao_ucs": sum(q for _, _, q in items),
            })
        return out

    serie_mensal_exclusivos = _build_monthly_series("exclusivo_teresina")
    serie_mensal_todos = _build_monthly_series(None)

    # 8. Extra #03a — Sazonalidade mensal: Apagão × Clima (B-R-O Bró vs Período Chuvoso)
    clima_src = PROJ01_DATA / "infodengue_teresina.json"
    clima_cache = CACHE_DIR / "climatologia_teresina.json"
    if clima_src.exists():
        info_data = json.loads(clima_src.read_text(encoding="utf-8"))
        clima_mensal = info_data.get("climatologia_mensal", [])
        clima_cache.write_text(json.dumps(clima_mensal, ensure_ascii=False, indent=2), encoding="utf-8")
    elif clima_cache.exists():
        clima_mensal = json.loads(clima_cache.read_text(encoding="utf-8"))
    else:
        raise FileNotFoundError("Climatologia Open-Meteo não encontrada em 01-bairros-e-clima nem no cache.")

    clima_by_mes = {int(c["mes"]): c for c in clima_mensal}

    # Média sazonal sobre anos completos (2020..latest_complete_year) para evitar viés de ano parcial
    full_years_monthly = [m for m in serie_mensal_exclusivos if m["ano"] <= latest_complete_year]
    full_years_monthly_todos = [m for m in serie_mensal_todos if m["ano"] <= latest_complete_year]

    sazonalidade = []
    for mes in range(1, 13):
        ex_m = [x for x in full_years_monthly if x["mes"] == mes]
        td_m = [x for x in full_years_monthly_todos if x["mes"] == mes]
        cl = clima_by_mes.get(mes, {})
        sazonalidade.append({
            "mes": mes,
            "label": MESES_PT[mes - 1],
            "is_bro_bro": bool(cl.get("is_bro_bro", mes in (9, 10, 11, 12))),
            "is_chuvoso": mes in (1, 2, 3, 4),
            "dec_medio_exclusivos": round(sum(x["dec"] for x in ex_m) / len(ex_m), 2) if ex_m else 0.0,
            "fec_medio_exclusivos": round(sum(x["fec"] for x in ex_m) / len(ex_m), 2) if ex_m else 0.0,
            "dec_medio_todos": round(sum(x["dec"] for x in td_m) / len(td_m), 2) if td_m else 0.0,
            "fec_medio_todos": round(sum(x["fec"] for x in td_m) / len(td_m), 2) if td_m else 0.0,
            "temp_max_media": cl.get("temp_max_media"),
            "temp_media": cl.get("temp_media"),
            "umid_media": cl.get("umid_media"),
            "chuva_media_mm": cl.get("chuva_media_mm"),
            "dias_acima_36_ano": cl.get("dias_acima_36_ano"),
        })

    # Comparar período chuvoso (Jan-Abr) vs B-R-O Bró (Set-Dez) vs Transição (Mai-Ago)
    dec_chuvoso = round(sum(x["dec_medio_exclusivos"] for x in sazonalidade if x["is_chuvoso"]) / 4.0, 2)
    dec_brobro = round(sum(x["dec_medio_exclusivos"] for x in sazonalidade if x["is_bro_bro"]) / 4.0, 2)
    dec_transicao = round(sum(x["dec_medio_exclusivos"] for x in sazonalidade if not x["is_chuvoso"] and not x["is_bro_bro"]) / 4.0, 2)
    corr_dec_chuva = _pearson(
        [x["dec_medio_exclusivos"] for x in sazonalidade],
        [float(x["chuva_media_mm"] or 0.0) for x in sazonalidade],
    )
    corr_dec_temp = _pearson(
        [x["dec_medio_exclusivos"] for x in sazonalidade],
        [float(x["temp_max_media"] or 0.0) for x in sazonalidade],
    )
    pior_mes_saz = max(sazonalidade, key=lambda x: x["dec_medio_exclusivos"])
    melhor_mes_saz = min(sazonalidade, key=lambda x: x["dec_medio_exclusivos"])

    # 9. Resumo executivo (último ano completo + parcial atual)
    res_completo_ex = next(x for x in serie_anual_teresina if x["ano"] == latest_complete_year)
    res_completo_td = next(x for x in serie_anual_todos if x["ano"] == latest_complete_year)
    res_parcial_ex = next(x for x in serie_anual_teresina if x["ano"] == latest_year)
    res_parcial_td = next(x for x in serie_anual_todos if x["ano"] == latest_year)

    ativos_completo = []
    for c in conjuntos_out:
        s = next((x for x in c["serie_anual"] if x["ano"] == latest_complete_year), None)
        if s:
            ativos_completo.append((c, s))

    pior_ex = max((x for x in ativos_completo if x[0]["escopo"] == "exclusivo_teresina"), key=lambda x: x[1]["dec"])
    melhor_ex = min((x for x in ativos_completo if x[0]["escopo"] == "exclusivo_teresina"), key=lambda x: x[1]["dec"])
    pior_todos = max(ativos_completo, key=lambda x: x[1]["dec"])

    comp_2020_atual_ex = round(sum(x["compensacao_rs"] or 0.0 for x in serie_anual_teresina), 2)
    comp_2020_atual_todos = round(sum(x["compensacao_rs"] or 0.0 for x in serie_anual_todos), 2)
    comp_ucs_2020_atual_ex = sum(x["compensacao_ucs"] or 0 for x in serie_anual_teresina)
    comp_ano_inicio = min(comp_years_with_data) if comp_years_with_data else 2024

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    output = {
        "updated_at": now_iso,
        "aneel_data_geracao": coletivos_geracao or aneel_data_geracao,
        "distribuidora": {
            "nome": "Equatorial Piauí Distribuidora de Energia S.A.",
            "sigla": "EQUATORIAL PI",
            "cnpj": EQUATORIAL_PI_CNPJ,
        },
        "criterio_filtro": (
            "Relacionamento oficial ANEEL IndQual Município (CodMunicipio = 2211001, Teresina - PI) "
            "cruzado com CNPJ 06840748000189 (Equatorial Piauí). Conjuntos que atendem apenas "
            "Teresina são marcados como 'exclusivo_teresina' (10 conjuntos ativos em 2024–2026); "
            "conjuntos que atendem Teresina e municípios vizinhos são marcados como 'compartilhado' "
            "(4 conjuntos ativos em 2024–2026: Satélite, Marambáia, Nazária e Demerval Lobão)."
        ),
        "reconfiguracao_2024": (
            "A partir de 2024, a ANEEL reconfigurou a divisão de conjuntos da Equatorial Piauí "
            "(ciclo 2024–2028), criando Centro, Esplanada, Ininga e novos códigos para Macaúba, "
            "Polo, Satélite, Teresina, Marambáia e Nazária. Cada código oficial ANEEL é preservado "
            "sem misturar séries de IDs diferentes."
        ),
        "sources": [
            "ANEEL Dados Abertos — Indicadores Coletivos de Continuidade (DEC e FEC, 2020–2029)",
            "ANEEL Dados Abertos — Limites Regulatórios de Continuidade (DEC e FEC)",
            "ANEEL Dados Abertos — Compensações por Violação de Continuidade (2020–2029)",
            "ANEEL Dados Abertos — IndQual Município (chave oficial município × conjunto)",
            "Open-Meteo — Climatologia mensal de Teresina (2023–2026, via Especial #01)",
        ],
        "resumo": {
            "ano_completo_mais_recente": latest_complete_year,
            "ano_mais_recente": latest_year,
            "ultimo_mes_apurado": latest_ym,
            "meses_ano_mais_recente": len(latest_months_in_latest_year),
            "conjuntos_ativos_total": sum(1 for c in conjuntos_out if c["ativo_atual"]),
            "conjuntos_ativos_exclusivos": sum(1 for c in conjuntos_out if c["ativo_atual"] and c["escopo"] == "exclusivo_teresina"),
            "conjuntos_ativos_compartilhados": sum(1 for c in conjuntos_out if c["ativo_atual"] and c["escopo"] == "compartilhado"),
            "ucs_exclusivos_completo": res_completo_ex["ucs_total"],
            "ucs_todos_completo": res_completo_td["ucs_total"],
            "dec_exclusivos_completo": res_completo_ex["dec_medio"],
            "fec_exclusivos_completo": res_completo_ex["fec_medio"],
            "limite_dec_exclusivos_completo": res_completo_ex["limite_dec_medio"],
            "limite_fec_exclusivos_completo": res_completo_ex["limite_fec_medio"],
            "dec_todos_completo": res_completo_td["dec_medio"],
            "fec_todos_completo": res_completo_td["fec_medio"],
            "conjuntos_acima_limite_dec_completo": res_completo_td["conjuntos_acima_limite_dec"],
            "conjuntos_acima_limite_fec_completo": res_completo_td["conjuntos_acima_limite_fec"],
            "dec_exclusivos_parcial": res_parcial_ex["dec_medio"],
            "fec_exclusivos_parcial": res_parcial_ex["fec_medio"],
            "pior_conjunto_exclusivo": {
                "id": pior_ex[0]["id"],
                "nome": pior_ex[0]["nome"],
                "dec": pior_ex[1]["dec"],
                "limite_dec": pior_ex[1]["limite_dec"],
                "fec": pior_ex[1]["fec"],
            },
            "melhor_conjunto_exclusivo": {
                "id": melhor_ex[0]["id"],
                "nome": melhor_ex[0]["nome"],
                "dec": melhor_ex[1]["dec"],
                "limite_dec": melhor_ex[1]["limite_dec"],
                "fec": melhor_ex[1]["fec"],
            },
            "pior_conjunto_geral": {
                "id": pior_todos[0]["id"],
                "nome": pior_todos[0]["nome"],
                "escopo": pior_todos[0]["escopo"],
                "dec": pior_todos[1]["dec"],
                "limite_dec": pior_todos[1]["limite_dec"],
                "fec": pior_todos[1]["fec"],
            },
            "compensacao_serie_ano_inicio": comp_ano_inicio,
            "compensacao_ano_completo_exclusivos_rs": res_completo_ex["compensacao_rs"] or 0.0,
            "compensacao_ano_completo_todos_rs": res_completo_td["compensacao_rs"] or 0.0,
            "compensacao_acumulada_exclusivos_rs": comp_2020_atual_ex,
            "compensacao_acumulada_todos_rs": comp_2020_atual_todos,
            "compensacao_ucs_acumulada_exclusivos": comp_ucs_2020_atual_ex,
        },
        "clima_cruzamento": {
            "periodo_base_anos": [2020, latest_complete_year],
            "dec_medio_mensal_chuvoso_jan_abr": dec_chuvoso,
            "dec_medio_mensal_transicao_mai_ago": dec_transicao,
            "dec_medio_mensal_bro_bro_set_dez": dec_brobro,
            "correlacao_dec_chuva": corr_dec_chuva,
            "correlacao_dec_temp_max": corr_dec_temp,
            "pior_mes": {"mes": pior_mes_saz["mes"], "label": pior_mes_saz["label"], "dec": pior_mes_saz["dec_medio_exclusivos"]},
            "melhor_mes": {"mes": melhor_mes_saz["mes"], "label": melhor_mes_saz["label"], "dec": melhor_mes_saz["dec_medio_exclusivos"]},
            "sazonalidade": sazonalidade,
        },
        "anos_disponiveis": anos_set,
        "serie_anual_exclusivos": serie_anual_teresina,
        "serie_anual_todos": serie_anual_todos,
        "serie_mensal_exclusivos": serie_mensal_exclusivos,
        "serie_mensal_todos": serie_mensal_todos,
        "conjuntos": conjuntos_out,
    }

    out_path = DATA_DIR / "apagoes.json"
    out_path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    return output


if __name__ == "__main__":
    data = run(offline=True)
    r = data["resumo"]
    cc = data["clima_cruzamento"]
    print(f"ANEEL OK | geracao={data['aneel_data_geracao']} | ultimo_mes={r['ultimo_mes_apurado']}")
    print(
        f"  {r['ano_completo_mais_recente']} (Exclusivos={r['conjuntos_ativos_exclusivos']}): "
        f"DEC={r['dec_exclusivos_completo']}h (lim {r['limite_dec_exclusivos_completo']}h) | "
        f"FEC={r['fec_exclusivos_completo']}x (lim {r['limite_fec_exclusivos_completo']}x) | "
        f"UCs={r['ucs_exclusivos_completo']:,} | Comp=R$ {r['compensacao_ano_completo_exclusivos_rs']:,.2f}"
    )
    print(
        f"  {r['ano_completo_mais_recente']} (Todos={r['conjuntos_ativos_total']}): "
        f"DEC={r['dec_todos_completo']}h | acima limite DEC={r['conjuntos_acima_limite_dec_completo']}/{r['conjuntos_ativos_total']} | "
        f"Comp=R$ {r['compensacao_ano_completo_todos_rs']:,.2f} | Acum 2020-26 (todos)=R$ {r['compensacao_acumulada_2020_atual_todos_rs']:,.2f}"
    )
    print(
        f"  Pior exclusivo: {r['pior_conjunto_exclusivo']} | Melhor exclusivo: {r['melhor_conjunto_exclusivo']} | "
        f"Pior geral: {r['pior_conjunto_geral']}"
    )
    print(
        f"  Clima (2020-{r['ano_completo_mais_recente']}): Chuvoso(Jan-Abr)={cc['dec_medio_mensal_chuvoso_jan_abr']}h/mês | "
        f"Transição(Mai-Ago)={cc['dec_medio_mensal_transicao_mai_ago']}h/mês | "
        f"B-R-O Bró(Set-Dez)={cc['dec_medio_mensal_bro_bro_set_dez']}h/mês | "
        f"r(DEC,chuva)={cc['correlacao_dec_chuva']} | r(DEC,temp)={cc['correlacao_dec_temp_max']} | "
        f"pior_mes={cc['pior_mes']} melhor_mes={cc['melhor_mes']}"
    )
    print("\nSérie anual (Exclusivos Teresina):")
    for y in data["serie_anual_exclusivos"]:
        print(f"  {y['ano']} ({y['meses_apurados']:>2}m): DEC={y['dec_medio']:>5}h (lim {y['limite_dec_medio']}) | FEC={y['fec_medio']:>4}x | UCs={y['ucs_total']:>7,} | violDEC={y['conjuntos_acima_limite_dec']}/{y['conjuntos_ativos']} | Comp=R$ {y['compensacao_rs']:>11,.2f}")
    print(f"\nRanking {r['ano_completo_mais_recente']} (todos ativos):")
    for c in data["conjuntos"]:
        s = next((x for x in c["serie_anual"] if x["ano"] == r["ano_completo_mais_recente"]), None)
        if s:
            flag = "VIOLOU" if s["violou_dec"] else "ok"
            print(f"  [{c['escopo'][:4]}] {c['nome']:<16} (ID {c['id']}): DEC={s['dec']:>5}h / lim {s['limite_dec']:>5}h ({flag:<6}) | FEC={s['fec']:>5}x / {s['limite_fec']:>4}x | UCs={s['ucs_media']:>7,} | Comp=R$ {s['compensacao_rs']:>10,.2f}")
