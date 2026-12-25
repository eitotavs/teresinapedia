"""Pipeline 4.3 — Teresina em 40 Anos (MapBiomas Brasil Coleção 11 · 1985–2025).

Baixa a tabela oficial de cobertura 30m por município da Coleção 11 do MapBiomas
(1985–2025, 41 anos) e extrai via streaming XML de alta velocidade os registros
reais de Teresina (IBGE 2211001) e Timon-MA (IBGE 2112209) para comparação de
fronteira metropolitana.
"""

from __future__ import annotations

import json
import re
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree as ET

import requests

ROOT = Path(__file__).resolve().parents[1]
CACHE_DIR = ROOT / "pipelines" / ".cache"
OUT_DATA = ROOT / "public" / "data"

MAPBIOMAS_DRIVE_ID = "1otOqymHuixvkRGVl65zTTNyfaHo46Gqk"
MAPBIOMAS_ZIP_URL = (
    f"https://drive.usercontent.google.com/download?id={MAPBIOMAS_DRIVE_ID}"
    "&export=download&confirm=t"
)
MAPBIOMAS_STATS_PAGE = "https://brasil.mapbiomas.org/estatisticas/"
ZIP_FILENAME = "MAPBIOMAS_BRAZIL-COL.11-BIOME_STATE_MUNICIPALITY.zip"
EXTRACTED_CACHE = "mapbiomas_col11_2211001_2112209.json"

TARGET_GEOCODES = {"2211001", "2112209"}
FOOTBALL_FIELD_HA = 0.714  # Padrão FIFA 105m x 68m = 7.140 m² = 0,714 ha

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL_NS = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def col_to_idx(cell_ref: str) -> int:
    letters = "".join(ch for ch in cell_ref if ch.isalpha())
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch.upper()) - ord("A") + 1)
    return idx - 1


def download_zip(zip_path: Path) -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    session = requests.Session()
    session.headers.update(
        {"User-Agent": "Teresinapedia-DataBot/1.0 (+https://www.teresinapedia.online)"}
    )
    print(f"[4.3 MapBiomas] Baixando Coleção 11 (~78 MB) para {zip_path.name}...")
    with session.get(MAPBIOMAS_ZIP_URL, stream=True, timeout=180) as resp:
        resp.raise_for_status()
        with zip_path.open("wb") as fh:
            for chunk in resp.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    fh.write(chunk)


def extract_rows_from_xlsx_zip(zip_path: Path) -> list[dict]:
    """Lê COVERAGE_11 diretamente via streaming XML (muito mais rápido que openpyxl)."""
    with zipfile.ZipFile(zip_path) as outer:
        xlsx_name = next(n for n in outer.namelist() if n.lower().endswith(".xlsx"))
        with outer.open(xlsx_name) as xlsx_stream:
            with zipfile.ZipFile(xlsx_stream) as zf:
                # 1. Localiza a planilha COVERAGE_11 no workbook.xml + rels
                wb_xml = ET.fromstring(zf.read("xl/workbook.xml"))
                rels_xml = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
                rel_map = {
                    el.attrib["Id"]: el.attrib["Target"].lstrip("/")
                    for el in rels_xml
                }
                sheet_target = None
                for sh in wb_xml.iter(f"{NS}sheet"):
                    name = sh.attrib.get("name", "")
                    if name.upper().startswith("COVERAGE"):
                        rid = sh.attrib[f"{REL_NS}id"]
                        sheet_target = rel_map[rid]
                        if not sheet_target.startswith("xl/"):
                            sheet_target = "xl/" + sheet_target
                        break
                if not sheet_target:
                    raise RuntimeError("Planilha COVERAGE não encontrada no XLSX MapBiomas.")

                # 2. Carrega sharedStrings.xml
                shared_strings: list[str] = []
                if "xl/sharedStrings.xml" in zf.namelist():
                    with zf.open("xl/sharedStrings.xml") as ss_f:
                        for _, elem in ET.iterparse(ss_f, events=("end",)):
                            if elem.tag == f"{NS}si":
                                shared_strings.append(
                                    "".join(elem.itertext())
                                )
                                elem.clear()

                # 3. Streaming nas linhas da planilha COVERAGE
                headers: list[str] = []
                geocode_col = -1
                matched_rows: list[dict] = []

                with zf.open(sheet_target) as sh_f:
                    for _, elem in ET.iterparse(sh_f, events=("end",)):
                        if elem.tag != f"{NS}row":
                            continue
                        row_num = int(elem.attrib.get("r", "0"))
                        row_vals: dict[int, str | float | None] = {}
                        for c in elem:
                            ref = c.attrib.get("r", "")
                            idx = col_to_idx(ref) if ref else len(row_vals)
                            ctype = c.attrib.get("t")
                            v_el = c.find(f"{NS}v")
                            if ctype == "s" and v_el is not None and v_el.text is not None:
                                row_vals[idx] = shared_strings[int(v_el.text)]
                            elif ctype == "inlineStr":
                                row_vals[idx] = "".join(c.itertext())
                            elif v_el is not None and v_el.text is not None:
                                raw = v_el.text
                                if row_num == 1 or idx == geocode_col:
                                    row_vals[idx] = raw
                                else:
                                    try:
                                        row_vals[idx] = float(raw)
                                    except ValueError:
                                        row_vals[idx] = raw
                            else:
                                row_vals[idx] = None

                        if row_num == 1:
                            max_col = max(row_vals.keys(), default=0)
                            headers = [
                                str(row_vals.get(i, "") or "").strip()
                                for i in range(max_col + 1)
                            ]
                            geocode_col = headers.index("geocode")
                        else:
                            geo = row_vals.get(geocode_col)
                            geo_str = (
                                str(int(geo))
                                if isinstance(geo, float)
                                else str(geo or "").strip()
                            )
                            if geo_str in TARGET_GEOCODES:
                                rec = {}
                                for i, h in enumerate(headers):
                                    if not h:
                                        continue
                                    rec[h] = row_vals.get(i)
                                rec["geocode"] = geo_str
                                matched_rows.append(rec)
                        elem.clear()

                return matched_rows


def map_macro_class(row: dict) -> tuple[str, str]:
    """Mapeia classes oficiais do MapBiomas Col. 11 para 5 macro-classes legíveis."""
    l1 = str(row.get("class_level_1") or "").lower()
    l2 = str(row.get("class_level_2") or "").lower()
    l3 = str(row.get("class_level_3") or "").lower()
    l4 = str(row.get("class_level_4") or "").lower()
    all_txt = f"{l1} {l2} {l3} {l4}"

    if "urban" in all_txt or "infraestrutura urbana" in all_txt:
        return ("urbana", "Área Urbanizada")
    if "water" in l1 or "água" in l1 or "river" in all_txt or "lake" in all_txt or "aquaculture" in all_txt:
        return ("agua", "Rios e Corpos d'Água")
    if (
        "1. forest" in l1
        or "2. herbaceous" in l1
        or "floresta" in l1
        or "savanna" in all_txt
        or "wetland" in all_txt
        or "grassland" in all_txt
        or "non forest natural" in l1
    ):
        return ("vegetacao_nativa", "Vegetação Nativa")
    if "3. farming" in l1 or "agropecu" in l1 or "pasture" in all_txt or "agriculture" in all_txt or "mosaic" in all_txt:
        return ("agropecuaria", "Agropecuária e Pastagem")
    return ("outras", "Outras Áreas Não Vegetadas")


def translate_subclasse(raw: str) -> str:
    table = {
        "1.1. Forest Formation": "Formação Florestal",
        "1.2. Savanna Formation": "Formação Savânica (Cerrado/Transição)",
        "1.5. Wooded Sandbank Vegetation": "Vegetação Arbórea de Restinga",
        "2.1. Wetland": "Campo Alagado e Área Pantanosa",
        "2.2. Grassland": "Formação Campestre",
        "2.2. Grassland Formation": "Formação Campestre",
        "Grassland Formation": "Formação Campestre",
        "2.3. Hypersaline Tidal Flat": "Apicum",
        "2.4. Rocky Outcrop": "Afloramento Rochoso",
        "2.5. Herbaceous Sandbank Vegetation": "Restinga Herbácea",
        "3.1. Pasture": "Pastagem",
        "3.2. Agriculture": "Agricultura",
        "3.2.1. Temporary Crop": "Lavoura Temporária",
        "3.2.1.1. Soybean": "Soja",
        "3.2.1.2. Sugar cane": "Cana-de-açúcar",
        "3.2.1.3. Rice": "Arroz",
        "3.2.1.5. Other Temporary Crops": "Outras Lavouras Temporárias",
        "3.2.2. Perennial Crop": "Lavoura Perene",
        "3.2.2.4. Other Perennial Crops": "Outras Lavouras Perenes",
        "3.3. Forest Plantation": "Silvicultura",
        "3.4. Mosaic of Uses": "Mosaico de Usos",
        "4.1. Beach, Dune and Sand Spot": "Praia, Duna e Areal",
        "4.2. Urban Area": "Área Urbanizada",
        "4.3. Mining": "Mineração",
        "4.4. Other non Vegetated Areas": "Outras Áreas Não Vegetadas",
        "Other non Vegetated Areas": "Outras Áreas Não Vegetadas",
        "4.5. Photovoltaic Power Plant": "Usina Fotovoltaica",
        "5.1. River, Lake and Ocean": "Rio, Lago e Lagoa",
        "5.2. Aquaculture": "Aquicultura",
        "6. Not Observed": "Não Observado",
    }
    clean = raw.strip()
    if clean in table:
        return table[clean]
    # Remove leading numeric prefix like "3.2.1. "
    return re.sub(r"^\d+(?:\.\d+)*\.?\s*", "", clean)


def aggregate_municipality(rows: list[dict], years: list[int]) -> dict:
    serie_anual: list[dict] = []
    subclasses_map: dict[str, dict] = {}
    biomes = sorted({str(r.get("biome") or "") for r in rows if r.get("biome")})

    for year in years:
        yk = f"y{year}"
        totals = {
            "urbana": 0.0,
            "vegetacao_nativa": 0.0,
            "agropecuaria": 0.0,
            "agua": 0.0,
            "outras": 0.0,
        }
        floresta_ha = 0.0
        savana_ha = 0.0
        pastagem_ha = 0.0
        agricultura_ha = 0.0
        mosaico_ha = 0.0
        solar_ha = 0.0

        for r in rows:
            val = float(r.get(yk) or 0.0)
            if val <= 0:
                continue
            key, _ = map_macro_class(r)
            totals[key] += val
            l2 = str(r.get("class_level_2") or "")
            l3 = str(r.get("class_level_3") or "")
            l4 = str(r.get("class_level_4") or "")
            if "Forest Formation" in l2:
                floresta_ha += val
            elif "Savanna Formation" in l2:
                savana_ha += val
            elif "Pasture" in l2:
                pastagem_ha += val
            elif "Agriculture" in l2:
                agricultura_ha += val
            elif "Mosaic of Uses" in l2:
                mosaico_ha += val
            if "Photovoltaic" in l4 or "Photovoltaic" in l3 or "Photovoltaic" in l2:
                solar_ha += val

        total_ha = sum(totals.values())
        if total_ha <= 0:
            continue

        serie_anual.append(
            {
                "ano": year,
                "total_ha": round(total_ha, 1),
                "urbana_ha": round(totals["urbana"], 1),
                "vegetacao_nativa_ha": round(totals["vegetacao_nativa"], 1),
                "agropecuaria_ha": round(totals["agropecuaria"], 1),
                "agua_ha": round(totals["agua"], 1),
                "outras_ha": round(totals["outras"], 1),
                "urbana_pct": round((totals["urbana"] / total_ha) * 100.0, 2),
                "vegetacao_nativa_pct": round(
                    (totals["vegetacao_nativa"] / total_ha) * 100.0, 2
                ),
                "agropecuaria_pct": round(
                    (totals["agropecuaria"] / total_ha) * 100.0, 2
                ),
                "agua_pct": round((totals["agua"] / total_ha) * 100.0, 2),
                "outras_pct": round((totals["outras"] / total_ha) * 100.0, 2),
                "detalhe": {
                    "floresta_ha": round(floresta_ha, 1),
                    "savana_ha": round(savana_ha, 1),
                    "pastagem_ha": round(pastagem_ha, 1),
                    "agricultura_ha": round(agricultura_ha, 1),
                    "mosaico_ha": round(mosaico_ha, 1),
                    "usina_solar_ha": round(solar_ha, 1),
                },
            }
        )

    # Subclasses detalhadas (1985 vs último ano)
    y0_k = f"y{years[0]}"
    y1_k = f"y{years[-1]}"
    for r in rows:
        raw_sub = str(r.get("class_level_3") or r.get("class_level_2") or "Outros")
        macro_key, macro_label = map_macro_class(r)
        cur = subclasses_map.setdefault(
            raw_sub,
            {
                "classe_raw": raw_sub,
                "classe": translate_subclasse(raw_sub),
                "macro": macro_key,
                "macro_label": macro_label,
                "ha_inicio": 0.0,
                "ha_fim": 0.0,
            },
        )
        cur["ha_inicio"] += float(r.get(y0_k) or 0.0)
        cur["ha_fim"] += float(r.get(y1_k) or 0.0)

    subclasses = []
    for item in subclasses_map.values():
        h0 = round(item["ha_inicio"], 1)
        h1 = round(item["ha_fim"], 1)
        if h0 < 0.5 and h1 < 0.5:
            continue
        delta = round(h1 - h0, 1)
        subclasses.append(
            {
                "classe": item["classe"],
                "macro": item["macro"],
                "macro_label": item["macro_label"],
                "ha_inicio": h0,
                "ha_fim": h1,
                "delta_ha": delta,
                "delta_pct": round(((h1 - h0) / h0) * 100.0, 1) if h0 >= 1.0 else None,
            }
        )
    subclasses.sort(key=lambda x: -x["ha_fim"])

    return {
        "biomas": biomes,
        "serie_anual": serie_anual,
        "subclasses": subclasses,
    }


def sync_mapbiomas(offline: bool = False) -> dict:
    OUT_DATA.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    zip_path = CACHE_DIR / ZIP_FILENAME
    extracted_path = CACHE_DIR / EXTRACTED_CACHE

    rows: list[dict]
    if extracted_path.exists():
        rows = json.loads(extracted_path.read_text(encoding="utf-8"))
    else:
        if not zip_path.exists():
            if offline:
                raise FileNotFoundError(
                    f"Cache ausente em modo --offline: {zip_path} ou {extracted_path}"
                )
            download_zip(zip_path)
        print(f"[4.3 MapBiomas] Extraindo Teresina (2211001) e Timon (2112209) de {zip_path.name}...")
        rows = extract_rows_from_xlsx_zip(zip_path)
        extracted_path.write_text(
            json.dumps(rows, ensure_ascii=False), encoding="utf-8"
        )

    the_rows = [r for r in rows if r.get("geocode") == "2211001"]
    timon_rows = [r for r in rows if r.get("geocode") == "2112209"]
    if not the_rows:
        raise RuntimeError("Nenhum registro encontrado para Teresina (2211001) no MapBiomas.")

    year_cols = sorted(
        int(k[1:]) for k in the_rows[0].keys() if re.fullmatch(r"y\d{4}", k)
    )
    ano_ini, ano_fim = year_cols[0], year_cols[-1]

    the_agg = aggregate_municipality(the_rows, year_cols)
    timon_agg = aggregate_municipality(timon_rows, year_cols) if timon_rows else None

    serie = the_agg["serie_anual"]
    first = serie[0]
    last = serie[-1]

    urb_delta_ha = round(last["urbana_ha"] - first["urbana_ha"], 1)
    urb_fator = round(last["urbana_ha"] / first["urbana_ha"], 2) if first["urbana_ha"] > 0 else None
    veg_delta_ha = round(last["vegetacao_nativa_ha"] - first["vegetacao_nativa_ha"], 1)
    veg_delta_pct = (
        round((veg_delta_ha / first["vegetacao_nativa_ha"]) * 100.0, 1)
        if first["vegetacao_nativa_ha"] > 0
        else None
    )
    agua_delta_ha = round(last["agua_ha"] - first["agua_ha"], 1)
    agro_delta_ha = round(last["agropecuaria_ha"] - first["agropecuaria_ha"], 1)

    # Marcos de década e maior salto anual urbano
    marcos_anos = [y for y in (1985, 1995, 2005, 2015, ano_fim) if ano_ini <= y <= ano_fim]
    by_year = {s["ano"]: s for s in serie}
    decadas = []
    for a, b in zip(marcos_anos[:-1], marcos_anos[1:]):
        sa, sb = by_year[a], by_year[b]
        decadas.append(
            {
                "periodo": f"{a}–{b}",
                "ano_ini": a,
                "ano_fim": b,
                "delta_urbana_ha": round(sb["urbana_ha"] - sa["urbana_ha"], 1),
                "delta_vegetacao_ha": round(
                    sb["vegetacao_nativa_ha"] - sa["vegetacao_nativa_ha"], 1
                ),
                "delta_agro_ha": round(
                    sb["agropecuaria_ha"] - sa["agropecuaria_ha"], 1
                ),
                "delta_agua_ha": round(sb["agua_ha"] - sa["agua_ha"], 1),
            }
        )

    # Maior expansão urbana em um único ano
    melhor_ano_urb = max(
        (
            {
                "ano": serie[i]["ano"],
                "delta_ha": round(
                    serie[i]["urbana_ha"] - serie[i - 1]["urbana_ha"], 1
                ),
            }
            for i in range(1, len(serie))
        ),
        key=lambda x: x["delta_ha"],
    )

    # Comparativo metropolitano com Timon-MA
    timon_resumo = None
    if timon_agg and timon_agg["serie_anual"]:
        t0 = timon_agg["serie_anual"][0]
        t1 = timon_agg["serie_anual"][-1]
        timon_resumo = {
            "municipio": "Timon - MA",
            "ibge": "2112209",
            "area_total_ha": t1["total_ha"],
            "urbana_inicio_ha": t0["urbana_ha"],
            "urbana_fim_ha": t1["urbana_ha"],
            "urbana_fator": round(t1["urbana_ha"] / t0["urbana_ha"], 2)
            if t0["urbana_ha"] > 0
            else None,
            "vegetacao_inicio_ha": t0["vegetacao_nativa_ha"],
            "vegetacao_fim_ha": t1["vegetacao_nativa_ha"],
            "delta_vegetacao_ha": round(
                t1["vegetacao_nativa_ha"] - t0["vegetacao_nativa_ha"], 1
            ),
            "serie_urbana": [
                {"ano": s["ano"], "urbana_ha": s["urbana_ha"], "urbana_pct": s["urbana_pct"]}
                for s in timon_agg["serie_anual"]
            ],
        }

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = {
        "source": "MapBiomas Brasil — Coleção 11 (Cobertura e Uso da Terra 30m, 1985–2025)",
        "source_urls": [
            MAPBIOMAS_STATS_PAGE,
            MAPBIOMAS_ZIP_URL,
            "https://plataforma.brasil.mapbiomas.org/",
        ],
        "status": "real",
        "updated_at": now_iso,
        "colecao": "Coleção 11",
        "resolucao_m": 30,
        "municipio": {
            "ibge": "2211001",
            "nome": "Teresina",
            "uf": "PI",
            "biomas": the_agg["biomas"],
            "area_total_ha": last["total_ha"],
            "area_total_km2": round(last["total_ha"] / 100.0, 1),
        },
        "periodo": [ano_ini, ano_fim],
        "anos_total": len(serie),
        "resumo": {
            "urbana_inicio_ha": first["urbana_ha"],
            "urbana_fim_ha": last["urbana_ha"],
            "urbana_inicio_pct": first["urbana_pct"],
            "urbana_fim_pct": last["urbana_pct"],
            "urbana_delta_ha": urb_delta_ha,
            "urbana_fator": urb_fator,
            "urbana_campos_futebol": round(urb_delta_ha / FOOTBALL_FIELD_HA),
            "vegetacao_inicio_ha": first["vegetacao_nativa_ha"],
            "vegetacao_fim_ha": last["vegetacao_nativa_ha"],
            "vegetacao_inicio_pct": first["vegetacao_nativa_pct"],
            "vegetacao_fim_pct": last["vegetacao_nativa_pct"],
            "vegetacao_delta_ha": veg_delta_ha,
            "vegetacao_delta_pct": veg_delta_pct,
            "vegetacao_campos_futebol_perdidos": round(
                abs(min(0.0, veg_delta_ha)) / FOOTBALL_FIELD_HA
            ),
            "agropecuaria_inicio_ha": first["agropecuaria_ha"],
            "agropecuaria_fim_ha": last["agropecuaria_ha"],
            "agropecuaria_delta_ha": agro_delta_ha,
            "agua_inicio_ha": first["agua_ha"],
            "agua_fim_ha": last["agua_ha"],
            "agua_delta_ha": agua_delta_ha,
            "pico_expansao_urbana_anual": melhor_ano_urb,
            "usina_solar_fim_ha": last["detalhe"]["usina_solar_ha"],
        },
        "decadas": decadas,
        "subclasses": the_agg["subclasses"],
        "timon_comparativo": timon_resumo,
        "serie_anual": serie,
    }

    out_path = OUT_DATA / "mapbiomas_40anos.json"
    out_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(
        f"[4.3 MapBiomas] {len(serie)} anos ({ano_ini}-{ano_fim}) | "
        f"Urbana: {first['urbana_ha']} -> {last['urbana_ha']} ha ({urb_fator}x) | "
        f"Veg Nativa: {first['vegetacao_nativa_ha']} -> {last['vegetacao_nativa_ha']} ha"
    )
    return payload


if __name__ == "__main__":
    sync_mapbiomas()
