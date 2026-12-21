"""Pipeline REAL 4: Índice de Qualidade de Vida de Teresina (IQV-THE v1.0) — 100% Auditado.

Especificação completa: ../iqv-the/METODOLOGIA.md
Protocolo estatístico: Manual OCDE/JRC (2008) + equidade intraurbana (IQVU-BH) + média geométrica (IDH).

Fontes oficiais utilizadas (cobertura real por bairro em Teresina — IBGE 2211001):
1. IBGE Censo Demográfico 2022 — Agregados por Bairro:
   - caracteristicas_domicilio2: água rede (V00111), esgoto rede (V00309+V00310),
     fossa séptica (V00311), coleta de lixo (V00397+V00398), banheiro exclusivo (V00232..V00238).
   - alfabetizacao: alfabetização 15+ geral (V00900/V00901) e responsáveis (V00984/V00985).
   - demografia: população 60+ anos corrigida (V01040 + V01041; excluído V01039 que é 50–59 anos).
   - Pesquisa Urbanística do Entorno (Tabela 10171): arborização, asfalto, iluminação,
     bueiro, calçada, obstáculo, rampa, ponto de ônibus e ciclovia.
2. NASA/USGS Landsat 9 C2L2 (lwir11 / ST_B10, 10/09/2025, 0% nuvens):
   - Temperatura real de superfície (LST) por bairro no B-R-O Bró.

Os 5 Pilares Independentes do IQV-THE v1.0 (16 indicadores não-redundantes):
  P1. Saneamento & Saúde Ambiental (30%): esgoto escalonado (45%), água (20%), lixo (15%), banheiro excl. (10%), conforto habitacional (10%)
  P2. Clima & Conforto Térmico (25%):     Landsat 9 LST 38–52°C inv. (50%), sombra densa 5+ (30%), arborização 1+ (20%)
  P3. Acessibilidade & Caminhab. (15%):   calçada livre (45%), rampa (35%), calçada (20%)
  P4. Infraestrutura & Mobilidade (15%):  bueiro (35%), asfalto (25%), iluminação (15%), ônibus 0–25% (15%), ciclovia 0–15% (10%)
  P5. Educação & Capital Humano (15%):    alfabetização 15+ 75–100% (50%), alfabetização responsáveis 75–100% (50%)

Agregação: aritmética ponderada intra-pilar + geométrica ponderada inter-pilares (piso ε = 1,0).
Elegibilidade: >= 50 domicílios particulares permanentes ocupados e cobertura nos 5 pilares.
"""
from __future__ import annotations

import csv
import io
import json
import math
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
DEMOG_ZIP = "Agregados_por_bairros_demografia_BR.zip"

IQV_VERSION = "1.0"
MIN_DOMICILIOS_ELEGIVEL = 50
GEOM_FLOOR = 1.0

# Campos legados do protótipo CNES (17 pontos) a remover do JSON oficial
LEGACY_CNES_KEYS = (
    "pilar_saude",
    "dist_saude_km",
    "unidades_saude_2km",
    "unidades_sus_2km",
    "cnes_total_unidades",
)


def download_cached(filename: str) -> bytes:
    path = CACHE_DIR / filename
    if path.exists():
        return path.read_bytes()
    print(f"[IQV-THE] Baixando {filename}...")
    raw = fetch_url(BASE_FTP + filename, timeout=90)
    path.write_bytes(raw)
    print(f"[IQV-THE] Salvo em cache ({len(raw) / 1024:.0f} KB)")
    return raw


def parse_num(val: Any) -> int | None:
    """Converte número IBGE preservando sigilo estatístico (X, .., ..., -) como None."""
    if val is None:
        return None
    s = str(val).strip()
    if s in ("", "-", "X", "...", ".."):
        return None
    try:
        return int(round(float(s.replace(",", "."))))
    except ValueError:
        return None


def sum_opt(*vals: int | None) -> int | None:
    """Soma valores opcionais; retorna None se todos estiverem ausentes/suprimidos."""
    clean = [v for v in vals if v is not None]
    if not clean:
        return None
    return sum(clean)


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


def pct(num: int | None, den: int) -> float | None:
    if num is None or den <= 0:
        return None
    return round(min(100.0, (num / den) * 100.0), 2)


def norm_pos(val: float | None, low: float, high: float) -> float | None:
    """Normalização linear crescente com balizas normativas fixas [low, high] -> [0, 100]."""
    if val is None or high <= low:
        return None
    score = ((val - low) / (high - low)) * 100.0
    return max(0.0, min(100.0, score))


def norm_neg(val: float | None, low: float, high: float) -> float | None:
    """Normalização linear decrescente (quanto menor, melhor) [low, high] -> [100, 0]."""
    if val is None or high <= low:
        return None
    score = ((high - val) / (high - low)) * 100.0
    return max(0.0, min(100.0, score))


def weighted_arith(pairs: list[tuple[float | None, float]]) -> float | None:
    """Média aritmética ponderada intra-pilar com reponderação automática se houver ausência."""
    clean = [(v, w) for v, w in pairs if v is not None]
    if not clean:
        return None
    tot_w = sum(w for _, w in clean)
    if tot_w <= 0:
        return None
    return sum(v * w for v, w in clean) / tot_w


def weighted_geom(pairs: list[tuple[float | None, float]], floor: float = GEOM_FLOOR) -> float | None:
    """Média geométrica ponderada inter-pilares (exige todos os pilares preenchidos)."""
    if any(v is None for v, _ in pairs):
        return None
    tot_w = sum(w for _, w in pairs)
    if tot_w <= 0:
        return None
    log_sum = sum((w / tot_w) * math.log(max(floor, float(v))) for v, w in pairs)
    return math.exp(log_sum)


def classify_faixa(score: float | None) -> str | None:
    if score is None:
        return None
    if score >= 65.0:
        return "Alto"
    if score >= 55.0:
        return "Médio-Alto"
    if score >= 45.0:
        return "Médio-Baixo"
    return "Crítico"


def pop_weighted_mean(items: list[dict[str, Any]], key: str) -> float | None:
    pairs = [
        (it.get(key), it.get("populacao") or 0)
        for it in items
        if it.get(key) is not None and (it.get("populacao") or 0) > 0
    ]
    if not pairs:
        return None
    tot_pop = sum(pop for _, pop in pairs)
    if tot_pop <= 0:
        return None
    return round(sum(float(v) * pop for v, pop in pairs) / tot_pop, 1)


def run() -> dict[str, Any]:
    censo_path = DATA_DIR / "ibge_censo_2022.json"
    if not censo_path.exists():
        raise RuntimeError("Execute fetch_ibge_teresina.py primeiro.")

    censo = json.loads(censo_path.read_text(encoding="utf-8"))

    dom2_rows = read_teresina_rows_from_zip(download_cached(DOM2_ZIP))
    alfab_rows = read_teresina_rows_from_zip(download_cached(ALFAB_ZIP))
    demog_rows = read_teresina_rows_from_zip(download_cached(DEMOG_ZIP))
    print(
        f"[IQV-THE] Extraídos {len(dom2_rows)} bairros (Domicílios), "
        f"{len(alfab_rows)} (Alfabetização) e {len(demog_rows)} (Demografia)."
    )

    mun_agg = {
        "dom": 0,
        "agua": 0,
        "esgoto_rede": 0,
        "esgoto_adeq": 0,
        "lixo": 0,
        "banheiro": 0,
        "alf_sim": 0,
        "alf_tot": 0,
        "resp_sim": 0,
        "resp_tot": 0,
        "idosos_60": 0,
        "pop_demog": 0,
    }
    zona_agg: dict[str, dict[str, int]] = {}

    for b in censo["bairros"]:
        # Remover campos legados do protótipo CNES
        for legacy_k in LEGACY_CNES_KEYS:
            b.pop(legacy_k, None)

        bid = b["id"]
        drow = dom2_rows.get(bid, {})
        arow = alfab_rows.get(bid, {})
        dmrow = demog_rows.get(bid, {})

        dom = b.get("domicilios") or b.get("domicilios_entorno") or 0
        pop_ref = b.get("populacao") or 0

        # 1. Domicílios / Saneamento (IBGE caracteristicas_domicilio2)
        agua_abs = parse_num(drow.get("V00111")) if drow else None
        esg_rede_abs = sum_opt(parse_num(drow.get("V00309")), parse_num(drow.get("V00310"))) if drow else None
        esg_fossa_sep = parse_num(drow.get("V00311")) if drow else None
        esg_adeq_abs = sum_opt(esg_rede_abs, esg_fossa_sep) if drow else None
        lixo_abs = sum_opt(parse_num(drow.get("V00397")), parse_num(drow.get("V00398"))) if drow else None
        banh_abs = (
            sum_opt(
                *(
                    parse_num(drow.get(v))
                    for v in ("V00232", "V00233", "V00234", "V00235", "V00236", "V00237", "V00238")
                )
            )
            if drow
            else None
        )

        # Sigilo estatístico de micro-bairro no IBGE (ex.: Santa Rosa com dom=2 e todos os agregados zerados)
        dom2_sigilo = bool(
            drow
            and dom > 0
            and (agua_abs or 0) == 0
            and (lixo_abs or 0) == 0
            and (banh_abs or 0) == 0
        )

        if dom2_sigilo:
            agua_pct = None
            esg_rede_pct = None
            esg_adeq_pct = None
            lixo_pct = None
            banh_pct = None
        else:
            agua_pct = pct(agua_abs, dom)
            esg_rede_pct = pct(esg_rede_abs, dom)
            esg_adeq_pct = pct(esg_adeq_abs, dom)
            lixo_pct = pct(lixo_abs, dom)
            banh_pct = round(min(100.0, (banh_abs / dom) * 100.0), 1) if banh_abs is not None and dom > 0 else None

        # 2. Alfabetização (15+ geral e responsáveis)
        alf_sim = parse_num(arow.get("V00900")) if arow else None
        alf_nao = parse_num(arow.get("V00901")) if arow else None
        alf_tot = (alf_sim + alf_nao) if (alf_sim is not None and alf_nao is not None) else 0
        alfab_pct = pct(alf_sim, alf_tot) if alf_tot > 0 else None

        resp_sim = parse_num(arow.get("V00984")) if arow else None
        resp_nao = parse_num(arow.get("V00985")) if arow else None
        resp_tot = (resp_sim + resp_nao) if (resp_sim is not None and resp_nao is not None) else 0
        alfab_resp_pct = pct(resp_sim, resp_tot) if resp_tot > 0 else None

        # 3. Demografia corrigida: população 60+ anos = V01040 (60–69) + V01041 (70+)
        # (Corrigido: V01039 era 50–59 anos e foi removido)
        pop_60_plus = (
            sum_opt(parse_num(dmrow.get("V01040")), parse_num(dmrow.get("V01041")))
            if dmrow
            else None
        )
        pct_idosos = (
            round(min(100.0, (pop_60_plus / pop_ref) * 100.0), 1)
            if pop_ref > 0 and pop_60_plus is not None and pop_60_plus > 0
            else None
        )

        # 4. Derivados auxiliares
        obst = b.get("obstaculo_calcada_pct")
        calcada_livre_pct = round(max(0.0, 100.0 - obst), 2) if obst is not None else None
        temp_c = b.get("temp_superficie_c")
        conforto_termico_raw = norm_neg(temp_c, 38.0, 52.0)
        conforto_termico = round(conforto_termico_raw, 1) if conforto_termico_raw is not None else None

        # =====================================================================
        # IQV-THE v1.0 — 5 PILARES INDEPENDENTES (../iqv-the/METODOLOGIA.md Seção 4–5)
        # =====================================================================

        # P1. Saneamento & Saúde Ambiental (30%)
        esgoto_escalonado = (
            0.65 * esg_rede_pct + 0.35 * esg_adeq_pct
            if (esg_rede_pct is not None and esg_adeq_pct is not None)
            else esg_rede_pct
        )
        conforto_habitacional = norm_neg(b.get("media_moradores"), 2.5, 4.5)
        p1_raw = weighted_arith(
            [
                (esgoto_escalonado, 0.45),
                (agua_pct, 0.20),
                (lixo_pct, 0.15),
                (banh_pct, 0.10),
                (conforto_habitacional, 0.10),
            ]
        )

        # P2. Clima & Conforto Térmico — B-R-O Bró (25%)
        p2_raw = weighted_arith(
            [
                (conforto_termico_raw, 0.50),
                (b.get("arborizacao_5plus_pct"), 0.30),
                (b.get("arborizacao_pct"), 0.20),
            ]
        )
        clima_parcial = temp_c is None and p2_raw is not None

        # P3. Acessibilidade & Caminhabilidade (15%)
        p3_raw = weighted_arith(
            [
                (calcada_livre_pct, 0.45),
                (b.get("rampa_pct"), 0.35),
                (b.get("calcada_pct"), 0.20),
            ]
        )

        # P4. Infraestrutura & Mobilidade Urbana (15%)
        p4_raw = weighted_arith(
            [
                (b.get("bueiro_pct"), 0.35),
                (b.get("asfalto_pct"), 0.25),
                (b.get("iluminacao_pct"), 0.15),
                (norm_pos(b.get("ponto_onibus_pct"), 0.0, 25.0), 0.15),
                (norm_pos(b.get("ciclovia_pct"), 0.0, 15.0), 0.10),
            ]
        )

        # P5. Educação & Capital Humano (15%)
        p5_raw = weighted_arith(
            [
                (norm_pos(alfab_pct, 75.0, 100.0), 0.50),
                (norm_pos(alfab_resp_pct, 75.0, 100.0), 0.50),
            ]
        )

        p1 = round(p1_raw, 1) if p1_raw is not None else None
        p2 = round(p2_raw, 1) if p2_raw is not None else None
        p3 = round(p3_raw, 1) if p3_raw is not None else None
        p4 = round(p4_raw, 1) if p4_raw is not None else None
        p5 = round(p5_raw, 1) if p5_raw is not None else None

        # Regra de elegibilidade (>= 50 domicílios e 5 pilares válidos)
        motivos: list[str] = []
        if dom < MIN_DOMICILIOS_ELEGIVEL:
            motivos.append(f"Amostra insuficiente ({dom} domicílios; mínimo {MIN_DOMICILIOS_ELEGIVEL})")
        if any(p is None for p in (p1_raw, p2_raw, p3_raw, p4_raw, p5_raw)):
            motivos.append("Sigilo estatístico IBGE em variáveis censitárias")

        iqv_elegivel = len(motivos) == 0
        iqv_motivo = " · ".join(motivos) if motivos else None

        if iqv_elegivel:
            iqv_raw = weighted_geom(
                [
                    (p1_raw, 0.30),
                    (p2_raw, 0.25),
                    (p3_raw, 0.15),
                    (p4_raw, 0.15),
                    (p5_raw, 0.15),
                ]
            )
            qualidade_vida = round(iqv_raw, 1) if iqv_raw is not None else None
        else:
            qualidade_vida = None

        iqv_faixa = classify_faixa(qualidade_vida)

        # Gravar campos no bairro
        b["agua_rede_abs"] = None if dom2_sigilo else agua_abs
        b["agua_rede_pct"] = agua_pct
        b["esgoto_rede_abs"] = None if dom2_sigilo else esg_rede_abs
        b["esgoto_rede_pct"] = esg_rede_pct
        b["esgoto_adequado_pct"] = esg_adeq_pct
        b["lixo_coletado_abs"] = None if dom2_sigilo else lixo_abs
        b["lixo_coletado_pct"] = lixo_pct
        b["banheiro_exclusivo_pct"] = banh_pct
        b["alfabetizacao_pct"] = alfab_pct
        b["alfabetizacao_resp_pct"] = alfab_resp_pct
        b["pct_idosos_60plus"] = pct_idosos
        b["calcada_livre_pct"] = calcada_livre_pct
        b["conforto_termico_score"] = conforto_termico

        b["pilar_saneamento"] = p1
        b["pilar_clima_verde"] = p2
        b["pilar_caminhabilidade"] = p3
        b["pilar_infra"] = p4
        b["pilar_educacao"] = p5

        b["qualidade_vida"] = qualidade_vida
        b["indice_urbano"] = qualidade_vida
        b["iqv_versao"] = IQV_VERSION
        b["iqv_elegivel"] = iqv_elegivel
        b["iqv_motivo_inelegivel"] = iqv_motivo
        b["iqv_cobertura_parcial"] = bool(iqv_elegivel and clima_parcial)
        b["iqv_faixa"] = iqv_faixa

        # Acumuladores municipais e zonais (apenas dados válidos sem sigilo)
        za = zona_agg.setdefault(
            b["zona"],
            {"dom": 0, "agua": 0, "esgoto_rede": 0, "esgoto_adeq": 0, "lixo": 0, "banheiro": 0, "alf_sim": 0, "alf_tot": 0},
        )
        if not dom2_sigilo and drow:
            mun_agg["dom"] += dom
            mun_agg["agua"] += agua_abs or 0
            mun_agg["esgoto_rede"] += esg_rede_abs or 0
            mun_agg["esgoto_adeq"] += esg_adeq_abs or 0
            mun_agg["lixo"] += lixo_abs or 0
            mun_agg["banheiro"] += banh_abs or 0

            za["dom"] += dom
            za["agua"] += agua_abs or 0
            za["esgoto_rede"] += esg_rede_abs or 0
            za["esgoto_adeq"] += esg_adeq_abs or 0
            za["lixo"] += lixo_abs or 0
            za["banheiro"] += banh_abs or 0

        if alf_tot > 0:
            mun_agg["alf_sim"] += alf_sim or 0
            mun_agg["alf_tot"] += alf_tot
            za["alf_sim"] += alf_sim or 0
            za["alf_tot"] += alf_tot
        if resp_tot > 0:
            mun_agg["resp_sim"] += resp_sim or 0
            mun_agg["resp_tot"] += resp_tot
        if pop_ref > 0 and pop_60_plus is not None and pop_60_plus > 0:
            mun_agg["idosos_60"] += pop_60_plus
            mun_agg["pop_demog"] += pop_ref

    # Ranking competitivo estritamente entre bairros elegíveis (#1 a #121)
    elegiveis = [b for b in censo["bairros"] if b["iqv_elegivel"]]
    inelegiveis = [b for b in censo["bairros"] if not b["iqv_elegivel"]]

    ranked = sorted(
        elegiveis,
        key=lambda x: (x["qualidade_vida"] if x["qualidade_vida"] is not None else -1.0, x["populacao"]),
        reverse=True,
    )
    for idx, b in enumerate(ranked, start=1):
        b["rank_indice_geral"] = idx

    z_rank: dict[str, int] = {}
    for b in ranked:
        zname = b["zona"]
        z_rank[zname] = z_rank.get(zname, 0) + 1
        b["rank_indice_zona"] = z_rank[zname]

    for b in inelegiveis:
        b["rank_indice_geral"] = None
        b["rank_indice_zona"] = None

    # Atualizar município (agregação ponderada pela população dos 121 bairros elegíveis)
    m = censo["municipio"]
    for legacy_k in LEGACY_CNES_KEYS:
        m.pop(legacy_k, None)

    m["agua_rede_pct"] = pct(mun_agg["agua"], mun_agg["dom"])
    m["esgoto_rede_pct"] = pct(mun_agg["esgoto_rede"], mun_agg["dom"])
    m["esgoto_adequado_pct"] = pct(mun_agg["esgoto_adeq"], mun_agg["dom"])
    m["lixo_coletado_pct"] = pct(mun_agg["lixo"], mun_agg["dom"])
    m["banheiro_exclusivo_pct"] = (
        round(min(100.0, (mun_agg["banheiro"] / mun_agg["dom"]) * 100.0), 1)
        if mun_agg["dom"] > 0
        else None
    )
    m["alfabetizacao_pct"] = pct(mun_agg["alf_sim"], mun_agg["alf_tot"])
    m["alfabetizacao_resp_pct"] = pct(mun_agg["resp_sim"], mun_agg["resp_tot"])
    m["pct_idosos_60plus"] = (
        round((mun_agg["idosos_60"] / mun_agg["pop_demog"]) * 100.0, 1)
        if mun_agg["pop_demog"] > 0
        else None
    )
    m["calcada_livre_pct"] = (
        round(max(0.0, 100.0 - m["obstaculo_calcada_pct"]), 2)
        if m.get("obstaculo_calcada_pct") is not None
        else None
    )
    m_conf_raw = norm_neg(m.get("temp_superficie_c"), 38.0, 52.0)
    m["conforto_termico_score"] = round(m_conf_raw, 1) if m_conf_raw is not None else None

    for pk in (
        "pilar_saneamento",
        "pilar_clima_verde",
        "pilar_caminhabilidade",
        "pilar_infra",
        "pilar_educacao",
        "qualidade_vida",
    ):
        m[pk] = pop_weighted_mean(elegiveis, pk)

    m["indice_urbano"] = m["qualidade_vida"]
    m["iqv_versao"] = IQV_VERSION
    m["iqv_faixa"] = classify_faixa(m["qualidade_vida"])
    m["bairros_elegiveis_count"] = len(elegiveis)
    m["bairros_inelegiveis_count"] = len(inelegiveis)

    # Atualizar zonas administrativas (ponderado por população dos bairros elegíveis)
    for z in censo["zonas"]:
        for legacy_k in LEGACY_CNES_KEYS:
            z.pop(legacy_k, None)
        z_eleg = [b for b in elegiveis if b["zona"] == z["zona"]]
        za = zona_agg.get(z["zona"], {})
        z["bairros_elegiveis_count"] = len(z_eleg)
        z["agua_rede_pct"] = pct(za.get("agua", 0), za.get("dom", 0))
        z["esgoto_rede_pct"] = pct(za.get("esgoto_rede", 0), za.get("dom", 0))
        z["esgoto_adequado_pct"] = pct(za.get("esgoto_adeq", 0), za.get("dom", 0))
        z["lixo_coletado_pct"] = pct(za.get("lixo", 0), za.get("dom", 0))
        z["alfabetizacao_pct"] = pct(za.get("alf_sim", 0), za.get("alf_tot", 0))
        for pk in (
            "pilar_saneamento",
            "pilar_clima_verde",
            "pilar_caminhabilidade",
            "pilar_infra",
            "pilar_educacao",
            "qualidade_vida",
        ):
            z[pk] = pop_weighted_mean(z_eleg, pk)
        z["indice_urbano"] = z["qualidade_vida"]
        z["iqv_faixa"] = classify_faixa(z["qualidade_vida"])

    censo["updated_at"] = utc_now_iso()
    save_json(censo_path, censo)

    update_manifest(
        "ibge_qualidade_vida",
        {
            "title": "IQV-THE v1.0 — Índice de Qualidade de Vida de Teresina (5 Pilares · OCDE/JRC)",
            "source": "IBGE Censo 2022 (Domicílios, Alfabetização, Demografia e Entorno 10171) + NASA/USGS Landsat 9",
            "status": "real",
            "records": len(elegiveis),
            "files": ["public/data/ibge_censo_2022.json"],
            "notes": (
                f"IQV-THE v1.0 (média ponderada): {m['qualidade_vida']}/100 ({m['iqv_faixa']}) em "
                f"{len(elegiveis)}/{len(censo['bairros'])} bairros elegíveis | "
                f"P1 Saneamento {m['pilar_saneamento']} · P2 Clima {m['pilar_clima_verde']} · "
                f"P3 Acessib. {m['pilar_caminhabilidade']} · P4 Infra {m['pilar_infra']} · "
                f"P5 Educação {m['pilar_educacao']}."
            ),
        },
    )

    print(
        f"[IQV-THE v{IQV_VERSION}] Concluído! Teresina: {m['qualidade_vida']}/100 ({m['iqv_faixa']}) | "
        f"Elegíveis: {len(elegiveis)}/{len(censo['bairros'])} | "
        f"P1={m['pilar_saneamento']} P2={m['pilar_clima_verde']} P3={m['pilar_caminhabilidade']} "
        f"P4={m['pilar_infra']} P5={m['pilar_educacao']} | Idosos 60+: {m['pct_idosos_60plus']}%"
    )
    print(
        "Top 5 IQV-THE v1.0:",
        [(b["rank_indice_geral"], b["nome"], b["zona"], b["qualidade_vida"], b["iqv_faixa"]) for b in ranked[:5]],
    )
    print(
        "Bottom 5 IQV-THE v1.0:",
        [(b["rank_indice_geral"], b["nome"], b["zona"], b["qualidade_vida"], b["iqv_cobertura_parcial"]) for b in ranked[-5:]],
    )
    print(
        "Inelegíveis:",
        [(b["nome"], b["domicilios"], b["iqv_motivo_inelegivel"]) for b in inelegiveis],
    )
    return censo


if __name__ == "__main__":
    run()
