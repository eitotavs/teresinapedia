"""Pipeline REAL 3: Temperatura de Superfície (LST) por Bairro via Satélite Landsat 9 (NASA/USGS).

Fonte oficial:
- Microsoft Planetary Computer STAC API — coleção `landsat-c2-l2` (USGS Collection 2 Level-2)
- Passagem limpa (0,00% de nuvem) sobre Teresina no B-R-O Bró:
  `LC09_L2SP_219063_20250910_02_T1` + `LC09_L2SP_219064_20250910_02_T1` (10/09/2025, ~10h15 local)
- Banda térmica `lwir11` (ST_B10, 30 m reamostrada / 100 m nativa):
  Kelvin = DN * 0.00341802 + 149.0  ->  °C = Kelvin - 273.15
- Máscara `qa_pixel`: remove preenchimento, nuvem, sombra de nuvem, cirros e corpos d'água (rio Poti/Parnaíba).
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
import planetary_computer
import pyproj
import rasterio
from rasterio.mask import mask as rio_mask
from shapely.geometry import shape
from shapely.ops import transform as shapely_transform

from common import DATA_DIR, fetch_json, save_json, update_manifest, utc_now_iso

STAC_ITEM_BASE = "https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items"
# Par de cenas da MESMA passagem Landsat 9 (10/09/2025, 0.00% de nuvem) cobrindo 100% dos 123 bairros de Teresina
SCENE_IDS = [
    "LC09_L2SP_219063_20250910_02_T1",
    "LC09_L2SP_219064_20250910_02_T1",
]

SCALE = 0.00341802
OFFSET = 149.0
KELVIN_TO_C = 273.15

# Bits da QA_PIXEL Collection 2 a mascarar:
# bit 0: Fill, bit 1: Dilated Cloud, bit 2: Cirrus, bit 3: Cloud, bit 4: Cloud Shadow, bit 7: Water
QA_EXCLUDE_MASK = (1 << 0) | (1 << 1) | (1 << 2) | (1 << 3) | (1 << 4) | (1 << 7)


def sample_scenes_for_bairros(
    geo_features: list[dict[str, Any]],
) -> tuple[dict[str, list[float]], list[dict[str, Any]]]:
    pixels_by_bairro: dict[str, list[float]] = {
        str(f["properties"]["id"]): [] for f in geo_features
    }
    scene_meta: list[dict[str, Any]] = []

    for scene_id in SCENE_IDS:
        print(f"[LANDSAT] Consultando metadados e assinando COG público: {scene_id}...")
        item = fetch_json(f"{STAC_ITEM_BASE}/{scene_id}", timeout=30)
        props = item.get("properties", {})
        assets = item.get("assets", {})

        lwir_href = planetary_computer.sign(assets["lwir11"]["href"])
        qa_href = planetary_computer.sign(assets["qa_pixel"]["href"])

        scene_meta.append(
            {
                "id": scene_id,
                "datetime": props.get("datetime"),
                "platform": props.get("platform"),
                "cloud_cover_pct": props.get("eo:cloud_cover"),
                "wrs_path": props.get("landsat:wrs_path"),
                "wrs_row": props.get("landsat:wrs_row"),
            }
        )

        with rasterio.open(lwir_href) as src_lst, rasterio.open(qa_href) as src_qa:
            transformer = pyproj.Transformer.from_crs(
                "EPSG:4326", src_lst.crs, always_xy=True
            ).transform
            bounds_box = shape(
                {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [src_lst.bounds.left, src_lst.bounds.bottom],
                            [src_lst.bounds.right, src_lst.bounds.bottom],
                            [src_lst.bounds.right, src_lst.bounds.top],
                            [src_lst.bounds.left, src_lst.bounds.top],
                            [src_lst.bounds.left, src_lst.bounds.bottom],
                        ]
                    ],
                }
            )

            sampled_in_scene = 0
            for feat in geo_features:
                bid = str(feat["properties"]["id"])
                geom_wgs = shape(feat["geometry"])
                geom_utm = shapely_transform(transformer, geom_wgs)
                if not geom_utm.intersects(bounds_box):
                    continue

                try:
                    lst_arr, _ = rio_mask(
                        src_lst, [geom_utm], crop=True, filled=True, nodata=0, all_touched=True
                    )
                    qa_arr, _ = rio_mask(
                        src_qa, [geom_utm], crop=True, filled=True, nodata=1, all_touched=True
                    )
                except ValueError:
                    continue

                dn = lst_arr[0].astype(np.float64)
                qa = qa_arr[0].astype(np.uint16)

                valid = (dn > 0) & ((qa & QA_EXCLUDE_MASK) == 0)
                if not np.any(valid):
                    # Fallback mantendo apenas pixels sem nuvem/fill caso bairro seja 100% margem fluvial
                    valid = (dn > 0) & ((qa & ((1 << 0) | (1 << 3) | (1 << 4))) == 0)
                if not np.any(valid):
                    continue

                temps_c = dn[valid] * SCALE + OFFSET - KELVIN_TO_C
                # Filtro físico razoável para superfície urbana em Teresina (15°C a 70°C)
                temps_c = temps_c[(temps_c >= 15.0) & (temps_c <= 70.0)]
                if temps_c.size > 0:
                    pixels_by_bairro[bid].extend(temps_c.tolist())
                    sampled_in_scene += 1

            print(f"[LANDSAT] Cena {scene_id}: amostrados {sampled_in_scene} bairros.")

    return pixels_by_bairro, scene_meta


def run() -> dict[str, Any]:
    geo_path = DATA_DIR / "teresina_geo.json"
    censo_path = DATA_DIR / "ibge_censo_2022.json"
    if not geo_path.exists() or not censo_path.exists():
        raise RuntimeError(
            "Execute fetch_ibge_teresina.py antes de fetch_landsat_heat.py."
        )

    geo = json.loads(geo_path.read_text(encoding="utf-8"))
    censo = json.loads(censo_path.read_text(encoding="utf-8"))
    features = geo["bairros"]["features"]

    pixels_by_bairro, scene_meta = sample_scenes_for_bairros(features)

    # Calcular estatísticas por bairro
    raw_medians = []
    stats_by_id: dict[str, dict[str, Any]] = {}
    for b in censo["bairros"]:
        bid = b["id"]
        vals = pixels_by_bairro.get(bid, [])
        if vals:
            arr = np.array(vals, dtype=np.float64)
            med = round(float(np.median(arr)), 1)
            p90 = round(float(np.percentile(arr, 90)), 1)
            p10 = round(float(np.percentile(arr, 10)), 1)
            raw_medians.append(med)
            stats_by_id[bid] = {
                "temp_superficie_c": med,
                "temp_superficie_p90_c": p90,
                "temp_superficie_p10_c": p10,
                "pixels_validos": int(arr.size),
            }
        else:
            stats_by_id[bid] = {
                "temp_superficie_c": None,
                "temp_superficie_p90_c": None,
                "temp_superficie_p10_c": None,
                "pixels_validos": 0,
            }

    teresina_mediana_c = round(float(np.median(raw_medians)), 1) if raw_medians else None
    teresina_min_c = round(float(min(raw_medians)), 1) if raw_medians else None
    teresina_max_c = round(float(max(raw_medians)), 1) if raw_medians else None

    # Enriquecer ibge_censo_2022.json + montar landsat_calor_teresina.json
    bairros_heat = []
    zonas_temps: dict[str, list[float]] = {}

    for b in censo["bairros"]:
        st = stats_by_id[b["id"]]
        t_med = st["temp_superficie_c"]
        delta = (
            round(t_med - teresina_mediana_c, 1)
            if (t_med is not None and teresina_mediana_c is not None)
            else None
        )
        b["temp_superficie_c"] = t_med
        b["temp_superficie_p90_c"] = st["temp_superficie_p90_c"]
        b["delta_ilha_calor_c"] = delta

        if t_med is not None:
            zonas_temps.setdefault(b["zona"], []).append(t_med)

        bairros_heat.append(
            {
                "id": b["id"],
                "nome": b["nome"],
                "zona": b["zona"],
                "populacao": b["populacao"],
                "arborizacao_pct": b["arborizacao_pct"],
                "arborizacao_5plus_pct": b.get("arborizacao_5plus_pct"),
                "temp_superficie_c": t_med,
                "temp_superficie_p90_c": st["temp_superficie_p90_c"],
                "temp_superficie_p10_c": st["temp_superficie_p10_c"],
                "delta_ilha_calor_c": delta,
                "pixels_validos": st["pixels_validos"],
            }
        )

    # Atualizar média térmica por zona e município no ibge_censo_2022.json
    censo["municipio"]["temp_superficie_c"] = teresina_mediana_c
    censo["municipio"]["temp_superficie_data"] = "2025-09-10"
    for z in censo["zonas"]:
        zt = zonas_temps.get(z["zona"], [])
        z["temp_superficie_c"] = round(float(np.mean(zt)), 1) if zt else None

    save_json(censo_path, censo)

    bairros_heat_sorted = sorted(
        bairros_heat,
        key=lambda x: (x["temp_superficie_c"] is not None, x["temp_superficie_c"] or -99),
        reverse=True,
    )

    # Correlação real entre arborização (%) e temperatura de superfície (°C)
    pairs = [
        (b["arborizacao_pct"], b["temp_superficie_c"])
        for b in bairros_heat
        if b["arborizacao_pct"] is not None and b["temp_superficie_c"] is not None
    ]
    corr_arb_temp = None
    if len(pairs) >= 10:
        xs = np.array([p[0] for p in pairs], dtype=np.float64)
        ys = np.array([p[1] for p in pairs], dtype=np.float64)
        if np.std(xs) > 0 and np.std(ys) > 0:
            corr_arb_temp = round(float(np.corrcoef(xs, ys)[0, 1]), 3)

    payload = {
        "source": "USGS / NASA Landsat 9 Collection 2 Level-2 (Banda Térmica ST_B10 via Microsoft Planetary Computer)",
        "status": "real",
        "updated_at": utc_now_iso(),
        "overpass_date": "2025-09-10",
        "overpass_local_time": "~10h15 (horário de Teresina · B-R-O Bró)",
        "cloud_cover_pct": 0.0,
        "scenes": scene_meta,
        "resumo": {
            "bairros_cobertos": len(raw_medians),
            "mediana_teresina_c": teresina_mediana_c,
            "min_bairro_c": teresina_min_c,
            "max_bairro_c": teresina_max_c,
            "amplitude_termica_c": (
                round(teresina_max_c - teresina_min_c, 1)
                if (teresina_max_c is not None and teresina_min_c is not None)
                else None
            ),
            "correlacao_arborizacao_temp": corr_arb_temp,
        },
        "bairros": bairros_heat_sorted,
    }
    save_json(DATA_DIR / "landsat_calor_teresina.json", payload)

    update_manifest(
        "landsat_calor_teresina",
        {
            "title": "Mapa Térmico Real por Satélite (Landsat 9 · B-R-O Bró)",
            "source": "NASA/USGS Landsat 9 C2L2 (Planetary Computer STAC)",
            "status": "real",
            "records": len(raw_medians),
            "files": ["public/data/landsat_calor_teresina.json"],
            "notes": (
                f"Temperatura de superfície real de {len(raw_medians)} bairros na passagem limpa (0% nuvem) "
                f"de 10/09/2025: de {teresina_min_c}°C a {teresina_max_c}°C (mediana {teresina_mediana_c}°C)."
            ),
        },
    )

    print(
        f"[LANDSAT] Concluído! {len(raw_medians)}/123 bairros | "
        f"Mediana THE: {teresina_mediana_c}°C | Faixa: {teresina_min_c}°C – {teresina_max_c}°C | "
        f"Correlação Árvores × Calor: r = {corr_arb_temp}"
    )
    print("Top 5 mais quentes:", [(b["nome"], b["zona"], b["temp_superficie_c"]) for b in bairros_heat_sorted[:5]])
    print("Top 5 mais amenos:", [(b["nome"], b["zona"], b["temp_superficie_c"]) for b in bairros_heat_sorted[-5:]])
    return payload


if __name__ == "__main__":
    run()
