#!/usr/bin/env python3
"""
Auditoria enxuta de dados e docs para agentes — Rede Teresinapédia (01, 02, 03, 04 e 07).
Evita ler JSONs gigantes no contexto da IA.

Uso:
    python scripts/audit-dados.py
    python scripts/audit-dados.py --json
    python scripts/audit-dados.py --strict   # sai com código 1 se houver warnings
"""
from __future__ import annotations

import argparse
import json
import math
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D01 = ROOT / "01-bairros-e-clima" / "public" / "data"
D02 = ROOT / "02-bolso-teresina" / "public" / "data"
D03 = ROOT / "03-energia-e-onibus" / "public" / "data"
D04 = ROOT / "04-calor-queimadas-40anos" / "public" / "data"
D07 = ROOT / "07-inflacao-e-precos" / "public" / "data"
IQV_DOCS = [ROOT / "iqv-the" / f for f in ("README.md", "METODOLOGIA.md", "DADOS.md")]

MOJIBAKE_RE = re.compile(r"Ã[\x80-\xbfƒ“”‘’•†‡…]|\ufffd")


def fold(text: str | None) -> str:
    if not text:
        return ""
    norm = unicodedata.normalize("NFD", text)
    return "".join(c for c in norm if unicodedata.category(c) != "Mn").upper().strip()


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def has_nan_or_inf(obj) -> bool:
    if isinstance(obj, float):
        return math.isnan(obj) or math.isinf(obj)
    if isinstance(obj, dict):
        return any(has_nan_or_inf(v) for v in obj.values())
    if isinstance(obj, list):
        return any(has_nan_or_inf(v) for v in obj)
    return False


def run_audit() -> dict:
    findings: list[dict] = []

    def add(level: str, area: str, msg: str):
        findings.append({"level": level, "area": area, "msg": msg})

    # --- Projeto 01 ---
    m01 = load(D01 / "manifest.json")
    ibge = load(D01 / "ibge_censo_2022.json")
    lst = load(D01 / "landsat_calor_teresina.json")
    dengue = load(D01 / "infodengue_teresina.json")

    bairros = ibge.get("bairros", [])
    ibge_names = {fold(b.get("nome")) for b in bairros}
    partial_iqv = [b["nome"] for b in bairros if b.get("iqv_cobertura_parcial")]
    inelig = [b["nome"] for b in bairros if b.get("iqv_elegivel") is False]
    missing_p10 = sum(1 for b in lst.get("bairros", []) if b.get("temp_superficie_p10_c") is None)
    sems = dengue.get("semanas") or dengue.get("serie") or []
    last_se = sems[-1].get("se") if sems else None

    if partial_iqv:
        add("info", "01:iqv", f"cobertura parcial clima: {', '.join(partial_iqv)}")
    if inelig:
        add("info", "01:iqv", f"inelegiveis ({len(inelig)}): {', '.join(inelig)}")
    if missing_p10:
        add("info", "01:landsat", f"{missing_p10} bairros sem pixel p10")

    # --- Projeto 02 — Gasolina ---
    m02 = load(D02 / "manifest.json")
    gas = load(D02 / "gasolina.json")
    mojibake_hits = set()
    by_fold: dict[str, set[str]] = {}
    unmatched = set()
    low_weeks = []
    for w in gas:
        if len(w["postos"]) <= 15:
            low_weeks.append(f"{w['inicio']}(n={len(w['postos'])})")
        for p in w["postos"]:
            raw = p.get("bairro")
            if raw and MOJIBAKE_RE.search(raw):
                mojibake_hits.add(raw)
            fk = fold(raw)
            if raw:
                by_fold.setdefault(fk, set()).add(raw)
            if fk and fk not in ibge_names:
                unmatched.add(raw)
            elif not raw:
                unmatched.add("<null>")

    dupes = {k: sorted(v) for k, v in by_fold.items() if len(v) > 1}
    if mojibake_hits:
        add("warn", "02:gasolina", f"mojibake bairro: {sorted(mojibake_hits)}")
    if dupes:
        add("warn", "02:gasolina", f"bairros duplicados por acento/encoding: {dupes}")
    if unmatched:
        add("info", "02:gasolina", f"bairros fora da malha IBGE: {sorted(unmatched)}")
    if low_weeks:
        add("info", "02:gasolina", f"semanas amostra <=15: {', '.join(low_weeks)}")

    # --- Projeto 02 — Voos ---
    voos = load(D02 / "voos.json")
    by_comp: dict[str, int] = {}
    by_dest: dict[str, int] = {}
    for f in voos:
        by_comp[f["empresa"]] = by_comp.get(f["empresa"], 0) + 1
        other = f["origem"] if f["sentido"] == "Chegada" else f["destino"]
        by_dest[other] = by_dest.get(other, 0) + 1
    small_comp = {k: v for k, v in by_comp.items() if v < 10}
    small_dest = {k: v for k, v in by_dest.items() if v < 10}
    if small_comp:
        add("warn", "02:voos", f"empresas outlier (n<10): {small_comp}")
    if small_dest:
        add("warn", "02:voos", f"rotas outlier (n<10): {small_dest}")

    # --- Projeto 03 — Energia & Mobilidade (/infra) ---
    m03 = load(D03 / "manifest.json")
    ap03 = load(D03 / "apagoes.json")
    on03 = load(D03 / "onibus.json")
    geo03 = load(D03 / "teresina_geo.json")

    for name, payload in (("apagoes.json", ap03), ("onibus.json", on03)):
        if has_nan_or_inf(payload):
            add("warn", "03:infra", f"{name} contem NaN/Inf")
    if len(geo03.get("bairros", {}).get("features", [])) != 123:
        add("warn", "03:geo", "teresina_geo.json nao tem 123 feicoes")
    ap_res = ap03.get("resumo", {})
    on_res = on03.get("resumo", {})
    if ap_res.get("conjuntos_ativos_total", 0) < 10:
        add("warn", "03:aneel", f"poucos conjuntos ativos ({ap_res.get('conjuntos_ativos_total')})")
    if on_res.get("total_paradas_osm", 0) < 100:
        add("warn", "03:onibus", f"amostra OSM muito baixa ({on_res.get('total_paradas_osm')})")
    if on03.get("transparencia", {}).get("gps_tempo_real_status") == "indisponivel_aberto":
        add("info", "03:onibus", "Inthegra GPS tempo real indisponivel via API aberta (documentado)")
    if ap_res.get("meses_ano_mais_recente", 12) < 12:
        add(
            "info",
            "03:aneel",
            f"ano {ap_res.get('ano_mais_recente')} parcial ({ap_res.get('meses_ano_mais_recente')} meses ate {ap_res.get('ultimo_mes_apurado')})",
        )
    for ds_key, ds_val in m03.get("datasets", {}).items():
        if ds_val.get("status") != "real":
            add("info", f"03:{ds_key}", f"status dataset = {ds_val.get('status')}")

    # --- Projeto 04 — Meio Ambiente, Calor & 40 Anos (/ambiente) ---
    m04 = load(D04 / "manifest.json")
    il04 = load(D04 / "ilhas_calor.json")
    qu04 = load(D04 / "queimadas.json")
    mb04 = load(D04 / "mapbiomas_40anos.json")
    geo04 = load(D04 / "teresina_geo.json")

    for name, payload in (("ilhas_calor.json", il04), ("queimadas.json", qu04), ("mapbiomas_40anos.json", mb04)):
        if has_nan_or_inf(payload):
            add("warn", "04:ambiente", f"{name} contem NaN/Inf")
    if len(geo04.get("bairros", {}).get("features", [])) != 123:
        add("warn", "04:geo", "teresina_geo.json nao tem 123 feicoes")
    if il04.get("resumo", {}).get("bairros_elegiveis", 0) < 115:
        add("warn", "04:ilhas", f"poucos bairros elegiveis ({il04.get('resumo', {}).get('bairros_elegiveis')})")
    if qu04.get("resumo", {}).get("total_focos_serie", 0) < 500:
        add("warn", "04:queimadas", f"poucos focos na serie ({qu04.get('resumo', {}).get('total_focos_serie')})")
    mb_years = mb04.get("anos_total", 0)
    if mb_years < 38:
        add("warn", "04:mapbiomas", f"serie MapBiomas curta ({mb_years} anos)")
    if qu04.get("resumo", {}).get("ano_mais_recente", {}).get("parcial"):
        add(
            "info",
            "04:queimadas",
            f"ano {qu04['resumo']['ano_mais_recente']['ano']} parcial ate {qu04.get('ultima_data_foco')}",
        )
    for ds_key, ds_val in m04.get("datasets", {}).items():
        if ds_val.get("status") != "real":
            add("info", f"04:{ds_key}", f"status dataset = {ds_val.get('status')}")

    # --- Projeto 07 — Inflação e Preços ---
    m07 = load(D07 / "manifest.json")
    i07_dir = D07 / "inflacao"
    res07 = load(i07_dir / "resumo.json")
    hier07 = load(i07_dir / "hierarquia.json")
    th07 = load(i07_dir / "teresina.json")
    meta07 = res07.get("meta", {})
    ref07 = meta07.get("ultimaReferencia")
    anos07 = meta07.get("anosDisponiveis", [])
    sub_files = sorted(i07_dir.glob("subitens-*.json"))
    sub_years = {int(p.stem.split("-")[1]) for p in sub_files if p.stem.split("-")[1].isdigit()}
    missing_years = [y for y in anos07 if y not in sub_years]
    if missing_years:
        add("warn", "07:inflacao", f"arquivos subitens ausentes para anos: {missing_years}")
    br_series = res07.get("serieRegioes", {}).get("BR", {})
    if not br_series.get("m") or br_series["m"][-1] is None:
        add("warn", "07:inflacao", "serie IPCA BR sem valor mensal mais recente")
    if th07.get("ceproIpc", {}).get("disponivel") is False:
        add("info", "07:cepro", "CEPRO-PI indisponivel (status transparente documentado)")
    comb_series = th07.get("combustiveisAnp", {}).get("series", [])
    if comb_series:
        last_comb = max(x["fim"] for x in comb_series)
        low_comb = [f"{x['produto']}(n={x['n']})" for x in comb_series if x["fim"] == last_comb and x.get("n", 0) <= 5]
        if low_comb:
            add("info", "07:anp", f"amostra reduzida em {last_comb}: {', '.join(low_comb)}")
    cesta_series = th07.get("dieeseCesta", {}).get("series", [])
    last_cesta = cesta_series[-1]["mes"] if cesta_series else None
    if last_cesta and ref07 and last_cesta < ref07:
        add("warn", "07:dieese", f"cesta basica atrasada ({last_cesta} < IPCA {ref07})")
    nodes07 = len(hier07.get("nos", [])) if isinstance(hier07, dict) else 0

    # --- Consolidados do Portal (rede_resumo.json e rede_status.json) ---
    for fname in ("rede_resumo.json", "rede_status.json"):
        fp = D01 / fname
        if not fp.exists():
            add("warn", "portal:consolidado", f"{fname} ausente (rode scripts/build-rede-resumo.py)")
        else:
            data_c = load(fp)
            if fname == "rede_resumo.json" and ("infra" not in data_c or "ambiente" not in data_c):
                add("warn", "portal:consolidado", "rede_resumo.json sem secoes infra/ambiente")

    # Docs IQV-THE regressão "16 indicadores"
    for doc in IQV_DOCS:
        if doc.exists():
            txt = doc.read_text(encoding="utf-8")
            if re.search(r"\b16 indicadores\b", txt, flags=re.IGNORECASE):
                add("warn", "iqv-docs", f"{doc.name} ainda cita '16 indicadores'")

    return {
        "summary": {
            "01_updated_at": m01.get("updated_at"),
            "01_bairros": len(bairros),
            "01_infodengue_ultima_se": last_se,
            "02_gasolina_semanas": len(gas),
            "02_gasolina_ultima": gas[-1]["fim"] if gas else None,
            "02_voos_total": len(voos),
            "03_updated_at": m03.get("updated_at"),
            "03_aneel_ultimo_mes": ap_res.get("ultimo_mes_apurado"),
            "03_aneel_conjuntos": ap_res.get("conjuntos_ativos_total"),
            "03_osm_paradas": on_res.get("total_paradas_osm"),
            "04_updated_at": m04.get("updated_at"),
            "04_queimadas_focos": qu04.get("resumo", {}).get("total_focos_serie"),
            "04_queimadas_ate": qu04.get("ultima_data_foco"),
            "04_mapbiomas_anos": mb_years,
            "07_updated_at": m07.get("atualizado"),
            "07_ipca_ref": ref07,
            "07_cesta_ref": last_cesta,
            "07_nos": nodes07,
            "warns": sum(1 for x in findings if x["level"] == "warn"),
        },
        "findings": findings,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--strict", action="store_true")
    args = ap.parse_args()

    res = run_audit()
    if args.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        s = res["summary"]
        print(
            f"AUDIT | 01={s['01_bairros']}b (SE {s['01_infodengue_ultima_se']}) | "
            f"02=gas:{s['02_gasolina_semanas']}sem, voos:{s['02_voos_total']} | "
            f"03=aneel:{s['03_aneel_conjuntos']}conj ({s['03_aneel_ultimo_mes']}), osm:{s['03_osm_paradas']}par | "
            f"04=queim:{s['04_queimadas_focos']} ({s['04_queimadas_ate']}), mb:{s['04_mapbiomas_anos']}a | "
            f"07=ipca:{s['07_ipca_ref']}, cesta:{s['07_cesta_ref']} | "
            f"warns={s['warns']}"
        )
        for f in res["findings"]:
            print(f"[{f['level'].upper()}] {f['area']}: {f['msg']}")

    if args.strict and res["summary"]["warns"] > 0:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
