"""Pipeline 4.1 — Ilhas de Calor no B-R-O Bró (Landsat 9 + IBGE Censo 2022 + Open-Meteo).

Sincroniza e cruza os dados oficiais validados do Especial 01 (01-bairros-e-clima)
com o cálculo transparente e reproduzível do Índice de Forno (0–100) e do
Risco Térmico Duplo (Calor × Idosos 60+) para os 123 bairros oficiais de Teresina.
"""

from __future__ import annotations

import json
import math
import shutil
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parent
PROJ01_DATA = REPO_ROOT / "01-bairros-e-clima" / "public" / "data"
OUT_DATA = ROOT / "public" / "data"

MIN_DOMICILIOS_ELEGIVEL = 50
TEMP_MED_MIN = 38.0
TEMP_MED_MAX = 52.0
TEMP_P90_MIN = 40.0
TEMP_P90_MAX = 55.0
IDOSOS_MAX_REF = 30.0


def clamp(value: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, value))


def pearson(xs: list[float], ys: list[float]) -> float | None:
    if len(xs) < 3 or len(xs) != len(ys):
        return None
    mx = sum(xs) / len(xs)
    my = sum(ys) / len(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    den_x = math.sqrt(sum((x - mx) ** 2 for x in xs))
    den_y = math.sqrt(sum((y - my) ** 2 for y in ys))
    if den_x == 0 or den_y == 0:
        return None
    return round(num / (den_x * den_y), 3)


def faixa_forno(score: float | None) -> str:
    if score is None:
        return "Sem medição térmica"
    if score >= 75.0:
        return "Forno crítico"
    if score >= 60.0:
        return "Quente"
    if score >= 45.0:
        return "Moderado"
    return "Ameno relativo"


def compute_forno(
    temp_c: float | None,
    p90_c: float | None,
    arborizacao_pct: float | None,
    arborizacao_5plus_pct: float | None,
    pct_idosos_60plus: float | None,
) -> dict[str, float | None]:
    arb = arborizacao_pct if arborizacao_pct is not None else 0.0
    arb5 = arborizacao_5plus_pct if arborizacao_5plus_pct is not None else 0.0
    sombra_composta = 0.5 * arb + 0.5 * arb5
    deficit_sombra = round(clamp(100.0 - sombra_composta, 0.0, 100.0), 1)

    if temp_c is None or p90_c is None:
        return {
            "calor_mediano_score": None,
            "pico_p90_score": None,
            "deficit_sombra": deficit_sombra,
            "indice_forno": None,
            "risco_duplo_60plus": None,
        }

    calor_mediano_score = round(
        clamp(((temp_c - TEMP_MED_MIN) / (TEMP_MED_MAX - TEMP_MED_MIN)) * 100.0), 1
    )
    pico_p90_score = round(
        clamp(((p90_c - TEMP_P90_MIN) / (TEMP_P90_MAX - TEMP_P90_MIN)) * 100.0), 1
    )
    indice_forno = round(
        0.45 * calor_mediano_score + 0.20 * pico_p90_score + 0.35 * deficit_sombra, 1
    )

    risco_duplo = None
    if pct_idosos_60plus is not None:
        idosos_score = clamp((pct_idosos_60plus / IDOSOS_MAX_REF) * 100.0)
        risco_duplo = round(0.60 * indice_forno + 0.40 * idosos_score, 1)

    return {
        "calor_mediano_score": calor_mediano_score,
        "pico_p90_score": pico_p90_score,
        "deficit_sombra": deficit_sombra,
        "indice_forno": indice_forno,
        "risco_duplo_60plus": risco_duplo,
    }


def sync_ilhas(offline: bool = False) -> dict:
    del offline  # Fonte local validada do Projeto 01
    OUT_DATA.mkdir(parents=True, exist_ok=True)

    landsat_path = PROJ01_DATA / "landsat_calor_teresina.json"
    ibge_path = PROJ01_DATA / "ibge_censo_2022.json"
    clima_path = PROJ01_DATA / "infodengue_teresina.json"
    geo_src = PROJ01_DATA / "teresina_geo.json"
    geo_dst = OUT_DATA / "teresina_geo.json"

    for p in (landsat_path, ibge_path, clima_path, geo_src):
        if not p.exists():
            raise FileNotFoundError(f"Arquivo base ausente no Especial 01: {p}")

    shutil.copy2(geo_src, geo_dst)

    landsat = json.loads(landsat_path.read_text(encoding="utf-8"))
    ibge = json.loads(ibge_path.read_text(encoding="utf-8"))
    clima = json.loads(clima_path.read_text(encoding="utf-8"))

    landsat_by_id = {b["id"]: b for b in landsat["bairros"]}
    bairros_out: list[dict] = []

    for b in ibge["bairros"]:
        bid = b["id"]
        lb = landsat_by_id.get(bid, {})
        temp_c = lb.get("temp_superficie_c")
        p90_c = lb.get("temp_superficie_p90_c")
        p10_c = lb.get("temp_superficie_p10_c")
        delta_c = lb.get("delta_ilha_calor_c")
        pixels = int(lb.get("pixels_validos") or 0)
        domicilios = int(b.get("domicilios") or 0)
        populacao = int(b.get("populacao") or 0)
        arb = b.get("arborizacao_pct")
        arb5 = b.get("arborizacao_5plus_pct")
        idosos = b.get("pct_idosos_60plus")

        scores = compute_forno(temp_c, p90_c, arb, arb5, idosos)

        motivo_inelegivel = None
        if temp_c is None or pixels == 0:
            motivo_inelegivel = (
                "Sem pixel térmico válido na passagem Landsat 9 de 10/09/2025"
            )
        elif domicilios < MIN_DOMICILIOS_ELEGIVEL:
            motivo_inelegivel = (
                f"Amostra insuficiente no Censo 2022 ({domicilios} domicílios; "
                f"mínimo {MIN_DOMICILIOS_ELEGIVEL})"
            )

        elegivel = motivo_inelegivel is None

        bairros_out.append(
            {
                "id": bid,
                "nome": b["nome"],
                "zona": b["zona"],
                "populacao": populacao,
                "domicilios": domicilios,
                "area_km2": b.get("area_km2"),
                "densidade_hab_km2": b.get("densidade_hab_km2"),
                "centroid": b.get("centroid"),
                "arborizacao_pct": arb,
                "arborizacao_5plus_pct": arb5,
                "asfalto_pct": b.get("asfalto_pct"),
                "pct_idosos_60plus": idosos,
                "temp_superficie_c": temp_c,
                "temp_superficie_p90_c": p90_c,
                "temp_superficie_p10_c": p10_c,
                "delta_ilha_calor_c": delta_c,
                "pixels_validos": pixels,
                "calor_mediano_score": scores["calor_mediano_score"],
                "pico_p90_score": scores["pico_p90_score"],
                "deficit_sombra": scores["deficit_sombra"],
                "indice_forno": scores["indice_forno"],
                "faixa_forno": faixa_forno(scores["indice_forno"]),
                "risco_duplo_60plus": scores["risco_duplo_60plus"],
                "elegivel": elegivel,
                "motivo_inelegivel": motivo_inelegivel,
                "rank_forno": None,
                "rank_temp": None,
                "rank_risco_duplo": None,
            }
        )

    # Rankings apenas entre bairros elegíveis (desempate por temp_superficie_c e nome)
    elegiveis = [b for b in bairros_out if b["elegivel"]]
    for idx, item in enumerate(
        sorted(
            elegiveis,
            key=lambda x: (
                -(x["indice_forno"] or 0.0),
                -(x["temp_superficie_c"] or 0.0),
                x["nome"],
            ),
        ),
        start=1,
    ):
        item["rank_forno"] = idx

    for idx, item in enumerate(
        sorted(
            elegiveis,
            key=lambda x: (
                -(x["temp_superficie_c"] or 0.0),
                -(x["temp_superficie_p90_c"] or 0.0),
                x["nome"],
            ),
        ),
        start=1,
    ):
        item["rank_temp"] = idx

    elegiveis_duplo = [b for b in elegiveis if b["risco_duplo_60plus"] is not None]
    for idx, item in enumerate(
        sorted(
            elegiveis_duplo,
            key=lambda x: (
                -(x["risco_duplo_60plus"] or 0.0),
                -(x["indice_forno"] or 0.0),
                x["nome"],
            ),
        ),
        start=1,
    ):
        item["rank_risco_duplo"] = idx

    # Ordena lista principal: elegíveis por Índice de Forno desc, depois inelegíveis por nome
    bairros_out.sort(
        key=lambda x: (
            0 if x["elegivel"] else 1,
            x["rank_forno"] if x["rank_forno"] is not None else 999,
            x["nome"],
        )
    )

    # Agregados por zona (ponderados por população entre elegíveis)
    zonas_order = ["Centro", "Norte", "Sul", "Leste", "Sudeste"]
    zonas_out = []
    for zona in zonas_order:
        all_z = [b for b in bairros_out if b["zona"] == zona]
        elig_z = [b for b in all_z if b["elegivel"]]
        pop_tot = sum(b["populacao"] for b in all_z)
        pop_elig = sum(max(1, b["populacao"]) for b in elig_z) or 1

        def wavg(field: str) -> float | None:
            valid = [b for b in elig_z if b[field] is not None]
            if not valid:
                return None
            wsum = sum(b[field] * max(1, b["populacao"]) for b in valid)
            wtot = sum(max(1, b["populacao"]) for b in valid)
            return round(wsum / wtot, 1)

        zonas_out.append(
            {
                "zona": zona,
                "bairros_count": len(all_z),
                "elegiveis_count": len(elig_z),
                "populacao": pop_tot,
                "indice_forno_medio": wavg("indice_forno"),
                "temp_superficie_media_c": wavg("temp_superficie_c"),
                "pico_p90_medio_c": wavg("temp_superficie_p90_c"),
                "arborizacao_media_pct": wavg("arborizacao_pct"),
                "deficit_sombra_medio": wavg("deficit_sombra"),
                "risco_duplo_medio": wavg("risco_duplo_60plus"),
                "top_bairro": elig_z[0]["nome"] if elig_z else None,
            }
        )

    # Estatísticas globais reais
    temps_all = [
        b["temp_superficie_c"]
        for b in bairros_out
        if b["temp_superficie_c"] is not None
    ]
    temps_elig = [b["temp_superficie_c"] for b in elegiveis]
    fornos_elig = [b["indice_forno"] for b in elegiveis]
    pops_elig = [max(1, b["populacao"]) for b in elegiveis]
    forno_ponderado = round(
        sum(f * p for f, p in zip(fornos_elig, pops_elig)) / sum(pops_elig), 1
    )

    sorted_forno = sorted(elegiveis, key=lambda x: x["rank_forno"])
    sorted_temp = sorted(elegiveis, key=lambda x: x["rank_temp"])
    sorted_duplo = sorted(elegiveis_duplo, key=lambda x: x["rank_risco_duplo"])

    climatologia = clima.get("climatologia_mensal", [])
    bro_meses = [m for m in climatologia if m.get("is_bro_bro")]
    pico_clima = max(climatologia, key=lambda m: m.get("temp_max_media", 0)) if climatologia else None

    inelegiveis_docs = [
        {
            "id": b["id"],
            "nome": b["nome"],
            "zona": b["zona"],
            "populacao": b["populacao"],
            "domicilios": b["domicilios"],
            "temp_superficie_c": b["temp_superficie_c"],
            "motivo": b["motivo_inelegivel"],
        }
        for b in bairros_out
        if not b["elegivel"]
    ]

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = {
        "source": (
            "NASA/USGS Landsat 9 Collection 2 Level-2 (Banda Térmica ST_B10, 10/09/2025) "
            "+ IBGE Censo 2022 (Tabelas 9923, 9922 e 10171) + Open-Meteo (2023–2026)"
        ),
        "source_urls": [
            "https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2",
            "https://servicodados.ibge.gov.br/api/v3/agregados/10171",
            "https://servicodados.ibge.gov.br/api/v3/agregados/9923",
            "https://archive-api.open-meteo.com/v1/archive",
        ],
        "status": "real",
        "updated_at": now_iso,
        "overpass_date": landsat["overpass_date"],
        "overpass_local_time": landsat["overpass_local_time"],
        "cloud_cover_pct": landsat["cloud_cover_pct"],
        "scenes": landsat["scenes"],
        "metodologia": {
            "pesos": {
                "calor_mediano_pct": 45,
                "pico_p90_pct": 20,
                "deficit_sombra_pct": 35,
            },
            "reguas": {
                "temp_mediana_min_c": TEMP_MED_MIN,
                "temp_mediana_max_c": TEMP_MED_MAX,
                "temp_p90_min_c": TEMP_P90_MIN,
                "temp_p90_max_c": TEMP_P90_MAX,
                "idosos_60plus_ref_pct": IDOSOS_MAX_REF,
                "min_domicilios_elegivel": MIN_DOMICILIOS_ELEGIVEL,
            },
            "formula_forno": (
                "0,45 × Norm(LST_mediana; 38–52°C) + 0,20 × Norm(LST_p90; 40–55°C) "
                "+ 0,35 × (100 − (0,5 × Arborização + 0,5 × Arborização_5+))"
            ),
            "formula_risco_duplo": (
                "0,60 × Índice_de_Forno + 0,40 × Norm(%_Idosos_60+; 0–30%)"
            ),
        },
        "resumo": {
            "total_bairros": len(bairros_out),
            "bairros_cobertos_landsat": len(temps_all),
            "bairros_elegiveis": len(elegiveis),
            "bairros_inelegiveis": len(inelegiveis_docs),
            "mediana_teresina_c": landsat["resumo"]["mediana_teresina_c"],
            "min_all_c": min(temps_all),
            "max_all_c": max(temps_all),
            "amplitude_total_c": round(max(temps_all) - min(temps_all), 1),
            "min_elegivel_c": min(temps_elig),
            "max_elegivel_c": max(temps_elig),
            "amplitude_elegivel_c": round(max(temps_elig) - min(temps_elig), 1),
            "indice_forno_medio_ponderado": forno_ponderado,
            "arborizacao_teresina_pct": ibge["municipio"]["arborizacao_pct"],
            "arborizacao_5plus_teresina_pct": ibge["municipio"]["arborizacao_5plus_pct"],
            "pct_idosos_teresina": ibge["municipio"]["pct_idosos_60plus"],
            "correlacao_sombra_temp": pearson(
                [b["deficit_sombra"] for b in elegiveis],
                [b["temp_superficie_c"] for b in elegiveis],
            ),
            "correlacao_arborizacao_temp": pearson(
                [b["arborizacao_pct"] for b in elegiveis],
                [b["temp_superficie_c"] for b in elegiveis],
            ),
            "mais_critico_forno": {
                "id": sorted_forno[0]["id"],
                "nome": sorted_forno[0]["nome"],
                "zona": sorted_forno[0]["zona"],
                "indice_forno": sorted_forno[0]["indice_forno"],
                "temp_superficie_c": sorted_forno[0]["temp_superficie_c"],
                "arborizacao_pct": sorted_forno[0]["arborizacao_pct"],
            },
            "mais_ameno_forno": {
                "id": sorted_forno[-1]["id"],
                "nome": sorted_forno[-1]["nome"],
                "zona": sorted_forno[-1]["zona"],
                "indice_forno": sorted_forno[-1]["indice_forno"],
                "temp_superficie_c": sorted_forno[-1]["temp_superficie_c"],
                "arborizacao_pct": sorted_forno[-1]["arborizacao_pct"],
            },
            "mais_quente_elegivel": {
                "id": sorted_temp[0]["id"],
                "nome": sorted_temp[0]["nome"],
                "zona": sorted_temp[0]["zona"],
                "temp_superficie_c": sorted_temp[0]["temp_superficie_c"],
            },
            "mais_ameno_elegivel": {
                "id": sorted_temp[-1]["id"],
                "nome": sorted_temp[-1]["nome"],
                "zona": sorted_temp[-1]["zona"],
                "temp_superficie_c": sorted_temp[-1]["temp_superficie_c"],
            },
            "maior_risco_duplo": {
                "id": sorted_duplo[0]["id"],
                "nome": sorted_duplo[0]["nome"],
                "zona": sorted_duplo[0]["zona"],
                "risco_duplo_60plus": sorted_duplo[0]["risco_duplo_60plus"],
                "pct_idosos_60plus": sorted_duplo[0]["pct_idosos_60plus"],
                "temp_superficie_c": sorted_duplo[0]["temp_superficie_c"],
            },
            "bro_bro_dias_acima_36": round(
                sum(m.get("dias_acima_36_ano", 0.0) for m in bro_meses), 1
            ),
            "pico_mensal_ar": pico_clima,
        },
        "inelegiveis": inelegiveis_docs,
        "zonas": zonas_out,
        "climatologia_mensal": climatologia,
        "bairros": bairros_out,
    }

    out_path = OUT_DATA / "ilhas_calor.json"
    out_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(
        f"[4.1 Ilhas] {len(bairros_out)} bairros ({len(elegiveis)} elegiveis) -> {out_path}"
    )
    return payload


if __name__ == "__main__":
    sync_ilhas()
