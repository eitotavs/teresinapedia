"""Pipeline REAL 4: Saneamento, Alfabetização e Índice de Qualidade de Vida (0–100) por Bairro.

Fontes oficiais utilizadas (IBGE Censo Demográfico 2022 — Agregados por Bairro):
1. Agregados_por_bairros_caracteristicas_domicilio2_BR_20250417.zip:
   - V00111: Domicílios com água pela rede geral de distribuição
   - V00309 + V00310: Domicílios com esgoto ligado à rede geral/pluvial ou fossa ligada à rede
   - V00311: Fossa séptica/filtro não ligada à rede (para esgotamento adequado)
   - V00397 + V00398: Lixo coletado no domicílio ou em caçamba de serviço de limpeza
2. Agregados_por_bairros_alfabetizacao_BR.zip:
   - V00900: Moradores de 15 anos ou mais que sabem ler e escrever
   - V00901: Moradores de 15 anos ou mais que não sabem ler e escrever

Fórmula transparente de Qualidade de Vida (0–100) — média dos 4 pilares (25% cada):
  1. Saneamento & Educação: média(água rede, esgoto rede, coleta de lixo, alfabetização 15+)
  2. Infraestrutura da Rua: média(asfalto, iluminação pública, bueiro/drenagem)
  3. Caminhabilidade:       média(calçada, calçada livre de obstáculos, rampa p/ cadeirante)
  4. Clima & Verde:         média(arborização, sombra densa 5+ árvores, conforto térmico Landsat 9)
"""
from __future__ import annotations

import csv
import io
import json
import zipfile
from typing import Any

from common import (
    CACHE_DIR,
    DATA_DIR,
    TERESINA_IBGE,
    fetch_url,
    save_json,
    update_manifest,
    utc_now_iso,
)

BASE_FTP = (
    "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/"
    "Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/"
)
DOM2_ZIP = "Agregados_por_bairros_caracteristicas_domicilio2_BR_20250417.zip"
ALFAB_ZIP = "Agregados_por_bairros_alfabetizacao_BR.zip"


def download_cached(filename: str) -> bytes:
    path = CACHE_DIR / filename
    if path.exists():
        return path.read_bytes()
    print(f"[IBGE-QV] Baixando {filename}...")
    raw = fetch_url(BASE_FTP + filename, timeout=90)
    path.write_bytes(raw)
    print(f"[IBGE-QV] Salvo em cache ({len(raw) / 1024:.0f} KB)")
    return raw


def parse_num(val: Any) -> int:
    if val is None:
        return 0
    s = str(val).strip()
    if s in ("", "-", "X", "...", ".."):
        return 0
    try:
        return int(round(float(s.replace(",", "."))))
    except ValueError:
        return 0


def read_teresina_rows_from_zip(raw_zip: bytes) -> dict[str, dict[str, str]]:
    out: dict[str, dict[str, str]] = {}
    with zipfile.ZipFile(io.BytesIO(raw_zip)) as zf:
        csv_name = next(n for n in zf.namelist() if n.lower().endswith(".csv"))
        with zf.open(csv_name) as f:
            text = io.TextIOWrapper(f, encoding="utf-8-sig", errors="replace")
            sample = text.read(4096)
            text.seek(0)
            delimiter = ";" if sample.count(";") >= sample.count(",") else ","
            reader = csv.DictReader(text, delimiter=delimiter)
            for row in reader:
                cd_bairro = str(row.get("CD_BAIRRO", "")).strip()
                if cd_bairro.startswith(TERESINA_IBGE):
                    out[cd_bairro] = row
    return out


def pct(num: int, den: int) -> float | None:
    if den <= 0:
        return None
    return round(min(100.0, (num / den) * 100.0), 2)


def mean_non_null(vals: list[float | None]) -> float | None:
    clean = [v for v in vals if v is not None]
    if not clean:
        return None
    return round(sum(clean) / len(clean), 1)


def thermal_comfort_score(temp_c: float | None) -> float | None:
    """Converte temperatura de superfície Landsat 9 (°C) em escala 0–100 (38°C = 100, 52°C = 0)."""
    if temp_c is None:
        return None
    score = ((52.0 - temp_c) / (52.0 - 38.0)) * 100.0
    return round(max(0.0, min(100.0, score)), 1)


def run() -> dict[str, Any]:
    censo_path = DATA_DIR / "ibge_censo_2022.json"
    if not censo_path.exists():
        raise RuntimeError("Execute fetch_ibge_teresina.py primeiro.")

    censo = json.loads(censo_path.read_text(encoding="utf-8"))

    dom2_rows = read_teresina_rows_from_zip(download_cached(DOM2_ZIP))
    alfab_rows = read_teresina_rows_from_zip(download_cached(ALFAB_ZIP))
    print(
        f"[IBGE-QV] Extraídos {len(dom2_rows)} bairros (Domicílios/Saneamento) e "
        f"{len(alfab_rows)} bairros (Alfabetização)."
    )

    # Acumuladores municipais (urbanos) e por zona
    mun_agg = {
        "dom": 0,
        "agua": 0,
        "esgoto_rede": 0,
        "esgoto_adeq": 0,
        "lixo": 0,
        "alf_sim": 0,
        "alf_tot": 0,
    }
    zona_agg: dict[str, dict[str, Any]] = {}

    for b in censo["bairros"]:
        bid = b["id"]
        drow = dom2_rows.get(bid, {})
        arow = alfab_rows.get(bid, {})

        dom = b.get("domicilios") or b.get("domicilios_entorno") or 0
        agua_abs = parse_num(drow.get("V00111"))
        esg_rede_abs = parse_num(drow.get("V00309")) + parse_num(drow.get("V00310"))
        esg_adeq_abs = esg_rede_abs + parse_num(drow.get("V00311"))
        lixo_abs = parse_num(drow.get("V00397")) + parse_num(drow.get("V00398"))

        alf_sim = parse_num(arow.get("V00900"))
        alf_nao = parse_num(arow.get("V00901"))
        alf_tot = alf_sim + alf_nao

        agua_pct = pct(agua_abs, dom) if drow else None
        esg_rede_pct = pct(esg_rede_abs, dom) if drow else None
        esg_adeq_pct = pct(esg_adeq_abs, dom) if drow else None
        lixo_pct = pct(lixo_abs, dom) if drow else None
        alfab_pct = pct(alf_sim, alf_tot) if alf_tot > 0 else None

        obst = b.get("obstaculo_calcada_pct")
        calcada_livre_pct = round(max(0.0, 100.0 - obst), 2) if obst is not None else None
        conforto_termico = thermal_comfort_score(b.get("temp_superficie_c"))

        # Os 4 pilares da Qualidade de Vida (0–100)
        pilar_saneamento = mean_non_null([agua_pct, esg_rede_pct, lixo_pct, alfab_pct])
        pilar_infra = mean_non_null([b.get("asfalto_pct"), b.get("iluminacao_pct"), b.get("bueiro_pct")])
        pilar_caminhabilidade = mean_non_null([b.get("calcada_pct"), calcada_livre_pct, b.get("rampa_pct")])
        pilar_clima_verde = mean_non_null([b.get("arborizacao_pct"), b.get("arborizacao_5plus_pct"), conforto_termico])

        qualidade_vida = mean_non_null(
            [pilar_saneamento, pilar_infra, pilar_caminhabilidade, pilar_clima_verde]
        )

        b["agua_rede_abs"] = agua_abs
        b["agua_rede_pct"] = agua_pct
        b["esgoto_rede_abs"] = esg_rede_abs
        b["esgoto_rede_pct"] = esg_rede_pct
        b["esgoto_adequado_pct"] = esg_adeq_pct
        b["lixo_coletado_abs"] = lixo_abs
        b["lixo_coletado_pct"] = lixo_pct
        b["alfabetizacao_pct"] = alfab_pct
        b["calcada_livre_pct"] = calcada_livre_pct
        b["conforto_termico_score"] = conforto_termico

        b["pilar_saneamento"] = pilar_saneamento
        b["pilar_infra"] = pilar_infra
        b["pilar_caminhabilidade"] = pilar_caminhabilidade
        b["pilar_clima_verde"] = pilar_clima_verde
        b["qualidade_vida"] = qualidade_vida
        # Mantém indice_urbano sincronizado com qualidade_vida para compatibilidade de URLs/filtros
        b["indice_urbano"] = qualidade_vida

        if drow:
            mun_agg["dom"] += dom
            mun_agg["agua"] += agua_abs
            mun_agg["esgoto_rede"] += esg_rede_abs
            mun_agg["esgoto_adeq"] += esg_adeq_abs
            mun_agg["lixo"] += lixo_abs
        if alf_tot > 0:
            mun_agg["alf_sim"] += alf_sim
            mun_agg["alf_tot"] += alf_tot

        za = zona_agg.setdefault(
            b["zona"],
            {"dom": 0, "agua": 0, "esgoto_rede": 0, "lixo": 0, "alf_sim": 0, "alf_tot": 0, "qv": []},
        )
        if drow:
            za["dom"] += dom
            za["agua"] += agua_abs
            za["esgoto_rede"] += esg_rede_abs
            za["lixo"] += lixo_abs
        if alf_tot > 0:
            za["alf_sim"] += alf_sim
            za["alf_tot"] += alf_tot
        if qualidade_vida is not None:
            za["qv"].append((qualidade_vida, max(1, b.get("populacao") or 1)))

    # Recalcular ranking geral (#1 a #123) e por zona com base em Qualidade de Vida
    ranked = sorted(
        censo["bairros"],
        key=lambda x: (x.get("qualidade_vida") if x.get("qualidade_vida") is not None else -1, x["populacao"]),
        reverse=True,
    )
    for idx, b in enumerate(ranked, start=1):
        b["rank_indice_geral"] = idx

    z_rank: dict[str, int] = {}
    for b in ranked:
        zname = b["zona"]
        z_rank[zname] = z_rank.get(zname, 0) + 1
        b["rank_indice_zona"] = z_rank[zname]

    # Atualizar município
    m = censo["municipio"]
    m["agua_rede_pct"] = pct(mun_agg["agua"], mun_agg["dom"])
    m["esgoto_rede_pct"] = pct(mun_agg["esgoto_rede"], mun_agg["dom"])
    m["esgoto_adequado_pct"] = pct(mun_agg["esgoto_adeq"], mun_agg["dom"])
    m["lixo_coletado_pct"] = pct(mun_agg["lixo"], mun_agg["dom"])
    m["alfabetizacao_pct"] = pct(mun_agg["alf_sim"], mun_agg["alf_tot"])
    m["calcada_livre_pct"] = (
        round(max(0.0, 100.0 - m["obstaculo_calcada_pct"]), 2)
        if m.get("obstaculo_calcada_pct") is not None
        else None
    )
    m["conforto_termico_score"] = thermal_comfort_score(m.get("temp_superficie_c"))

    m_saneamento = mean_non_null([m["agua_rede_pct"], m["esgoto_rede_pct"], m["lixo_coletado_pct"], m["alfabetizacao_pct"]])
    m_infra = mean_non_null([m.get("asfalto_pct"), m.get("iluminacao_pct"), m.get("bueiro_pct")])
    m_caminh = mean_non_null([m.get("calcada_pct"), m["calcada_livre_pct"], m.get("rampa_pct")])
    m_clima = mean_non_null([m.get("arborizacao_pct"), m.get("arborizacao_5plus_pct"), m["conforto_termico_score"]])
    m_qv = mean_non_null([m_saneamento, m_infra, m_caminh, m_clima])

    m["pilar_saneamento"] = m_saneamento
    m["pilar_infra"] = m_infra
    m["pilar_caminhabilidade"] = m_caminh
    m["pilar_clima_verde"] = m_clima
    m["qualidade_vida"] = m_qv
    m["indice_urbano"] = m_qv

    # Atualizar zonas
    for z in censo["zonas"]:
        za = zona_agg.get(z["zona"], {})
        z["agua_rede_pct"] = pct(za.get("agua", 0), za.get("dom", 0))
        z["esgoto_rede_pct"] = pct(za.get("esgoto_rede", 0), za.get("dom", 0))
        z["lixo_coletado_pct"] = pct(za.get("lixo", 0), za.get("dom", 0))
        z["alfabetizacao_pct"] = pct(za.get("alf_sim", 0), za.get("alf_tot", 0))
        qv_pairs = za.get("qv", [])
        if qv_pairs:
            w_sum = sum(v * w for v, w in qv_pairs)
            w_tot = sum(w for _, w in qv_pairs)
            z["qualidade_vida"] = round(w_sum / w_tot, 1)
            z["indice_urbano"] = z["qualidade_vida"]

    censo["updated_at"] = utc_now_iso()
    save_json(censo_path, censo)

    update_manifest(
        "ibge_qualidade_vida",
        {
            "title": "Qualidade de Vida (4 Pilares: Saneamento, Infra, Caminhabilidade e Clima)",
            "source": "IBGE Censo 2022 (Domicílios + Alfabetização + Entorno) + NASA/USGS Landsat 9",
            "status": "real",
            "records": len(censo["bairros"]),
            "files": ["public/data/ibge_censo_2022.json"],
            "notes": (
                f"Qualidade de Vida média de Teresina: {m_qv}/100 | "
                f"Água rede: {m['agua_rede_pct']}% | Esgoto rede: {m['esgoto_rede_pct']}% | "
                f"Lixo: {m['lixo_coletado_pct']}% | Alfabetização 15+: {m['alfabetizacao_pct']}%."
            ),
        },
    )

    print(
        f"[IBGE-QV] Concluído! Teresina Qualidade de Vida: {m_qv}/100 | "
        f"Água: {m['agua_rede_pct']}% | Esgoto rede: {m['esgoto_rede_pct']}% | "
        f"Lixo: {m['lixo_coletado_pct']}% | Alfabetização: {m['alfabetizacao_pct']}%"
    )
    print(
        "Top 5 Qualidade de Vida:",
        [(b["nome"], b["zona"], b["qualidade_vida"], b["esgoto_rede_pct"], b["alfabetizacao_pct"]) for b in ranked[:5]],
    )
    print(
        "Bottom 5 Qualidade de Vida:",
        [(b["nome"], b["zona"], b["qualidade_vida"], b["esgoto_rede_pct"], b["alfabetizacao_pct"]) for b in ranked[-5:]],
    )
    return censo


if __name__ == "__main__":
    run()
