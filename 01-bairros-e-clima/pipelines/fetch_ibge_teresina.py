"""Pipeline REAL 1: IBGE Censo 2022 (Malha de Bairros GPKG + População + Entorno dos Domicílios).

Fontes oficiais utilizadas:
1. Malha de Bairros do Piauí (Censo 2022 - IBGE GeoFTP):
   https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/bairros/gpkg/UF/PI/PI_bairros_CD2022.gpkg
2. Malha Municipal de Teresina (IBGE API v3):
   https://servicodados.ibge.gov.br/api/v3/malhas/municipios/2211001?formato=application/vnd.geo+json&qualidade=intermediaria
3. API Agregados IBGE (Censo 2022):
   - Tabela 9923: População residente por bairro (N102) e município (N6[2211001])
   - Tabela 9922: Domicílios particulares permanentes ocupados e média de moradores (N102 e N6)
   - Tabela 10171: Pesquisa Urbanística do Entorno dos Domicílios (N102 e N6):
     arborização, iluminação pública, via pavimentada, calçada, rampa para cadeirante, bueiro/boca de lobo.
"""
from __future__ import annotations

import json
import sqlite3
import struct
from pathlib import Path
from typing import Any

from common import (
    CACHE_DIR,
    DATA_DIR,
    TERESINA_IBGE,
    fetch_json,
    fetch_url,
    save_json,
    update_manifest,
    utc_now_iso,
)

GPKG_URL = (
    "https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/"
    "malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/"
    "bairros/gpkg/UF/PI/PI_bairros_CD2022.gpkg"
)
MUNICIPIO_GEO_URL = (
    f"https://servicodados.ibge.gov.br/api/v3/malhas/municipios/{TERESINA_IBGE}"
    "?formato=application/vnd.geo+json&qualidade=intermediaria"
)

# Categorias da Classificação 14 (Características do entorno) na Tabela 10171
ENTORNO_CATS = {
    "total": "200",
    "arborizacao": "50653",
    "arborizacao_5plus": "72281",
    "iluminacao": "72254",
    "asfalto": "72246",
    "calcada": "72266",
    "obstaculo_calcada": "72270",
    "rampa": "72274",
    "bueiro": "72250",
    "ponto_onibus": "72258",
    "ciclovia": "72262",
}


# ---------------------------------------------------------------------------
# Parser puro-Python de GeoPackage Binary (GPKG -> GeoJSON Polygon/MultiPolygon)
# ---------------------------------------------------------------------------
def _parse_wkb_geometry(buf: bytes, offset: int = 0) -> tuple[dict[str, Any], int]:
    byte_order = buf[offset]
    offset += 1
    endian = "<" if byte_order == 1 else ">"
    wkb_type = struct.unpack_from(f"{endian}I", buf, offset)[0]
    offset += 4

    has_z = bool(wkb_type & 0x80000000) or (1000 <= (wkb_type % 4000) < 2000)
    has_m = bool(wkb_type & 0x40000000) or (2000 <= (wkb_type % 4000) < 3000)
    has_srid = bool(wkb_type & 0x20000000)
    if has_srid:
        offset += 4

    base_type = (wkb_type & 0xFF) % 1000
    dim = 2 + (1 if has_z else 0) + (1 if has_m else 0)
    coord_fmt = f"{endian}{'d' * dim}"
    coord_size = 8 * dim

    def read_ring(pos: int) -> tuple[list[list[float]], int]:
        n_pts = struct.unpack_from(f"{endian}I", buf, pos)[0]
        pos += 4
        pts: list[list[float]] = []
        for _ in range(n_pts):
            vals = struct.unpack_from(coord_fmt, buf, pos)
            pos += coord_size
            pts.append([round(vals[0], 5), round(vals[1], 5)])
        # Simplificação leve removendo pontos consecutivos idênticos
        cleaned: list[list[float]] = []
        for pt in pts:
            if not cleaned or cleaned[-1] != pt:
                cleaned.append(pt)
        if len(cleaned) >= 3 and cleaned[0] != cleaned[-1]:
            cleaned.append(cleaned[0])
        return cleaned, pos

    if base_type == 3:  # Polygon
        n_rings = struct.unpack_from(f"{endian}I", buf, offset)[0]
        offset += 4
        rings = []
        for _ in range(n_rings):
            ring, offset = read_ring(offset)
            rings.append(ring)
        return {"type": "Polygon", "coordinates": rings}, offset

    if base_type == 6:  # MultiPolygon
        n_polys = struct.unpack_from(f"{endian}I", buf, offset)[0]
        offset += 4
        polys = []
        for _ in range(n_polys):
            poly, offset = _parse_wkb_geometry(buf, offset)
            polys.append(poly["coordinates"])
        return {"type": "MultiPolygon", "coordinates": polys}, offset

    raise ValueError(f"Tipo WKB não suportado: {base_type}")


def gpkg_blob_to_geojson(blob: bytes) -> dict[str, Any]:
    if not blob or blob[:2] != b"GP":
        raise ValueError("Blob não possui cabeçalho GeoPackage (GP).")
    flags = blob[3]
    envelope_indicator = (flags >> 1) & 0x07
    envelope_sizes = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}
    env_bytes = envelope_sizes.get(envelope_indicator, 0)
    wkb_offset = 8 + env_bytes
    geom, _ = _parse_wkb_geometry(blob, wkb_offset)
    return geom


def compute_centroid(geom: dict[str, Any]) -> tuple[float, float]:
    xs: list[float] = []
    ys: list[float] = []
    if geom["type"] == "Polygon":
        rings = [geom["coordinates"][0]]
    else:
        rings = [poly[0] for poly in geom["coordinates"] if poly]
    for ring in rings:
        for x, y in ring:
            xs.append(x)
            ys.append(y)
    if not xs:
        return (-42.8019, -5.0892)
    return (round((min(xs) + max(xs)) / 2, 5), round((min(ys) + max(ys)) / 2, 5))


def extract_teresina_bairros_geojson() -> tuple[dict[str, Any], dict[str, dict[str, Any]]]:
    gpkg_path = CACHE_DIR / "PI_bairros_CD2022.gpkg"
    if not gpkg_path.exists():
        print("[IBGE] Baixando malha oficial de bairros Censo 2022 (PI_bairros_CD2022.gpkg)...")
        raw = fetch_url(GPKG_URL, timeout=60)
        gpkg_path.write_bytes(raw)
        print(f"[IBGE] GPKG salvo ({len(raw) / 1024:.0f} KB)")

    conn = sqlite3.connect(str(gpkg_path))
    cur = conn.cursor()
    cur.execute("SELECT table_name, column_name FROM gpkg_geometry_columns LIMIT 1")
    row = cur.fetchone()
    if not row:
        raise RuntimeError("Tabela de geometria não encontrada no GPKG.")
    table_name, geom_col = row
    cur.execute(f'PRAGMA table_info("{table_name}")')
    cols = [r[1] for r in cur.fetchall()]

    # Localizar colunas padrão IBGE Censo 2022
    col_map = {c.upper(): c for c in cols}
    cd_mun_col = col_map.get("CD_MUN", "CD_MUN")
    cd_bairro_col = col_map.get("CD_BAIRRO", "CD_BAIRRO")
    nm_bairro_col = col_map.get("NM_BAIRRO", "NM_BAIRRO")
    nm_subdist_col = col_map.get("NM_SUBDIST")
    area_col = col_map.get("AREA_KM2")

    select_cols = [cd_bairro_col, nm_bairro_col, geom_col]
    if nm_subdist_col:
        select_cols.append(nm_subdist_col)
    if area_col:
        select_cols.append(area_col)

    query = f'SELECT {", ".join(f"{c}" for c in select_cols)} FROM "{table_name}" WHERE "{cd_mun_col}" = ?'
    cur.execute(query, (TERESINA_IBGE,))
    rows = cur.fetchall()
    conn.close()

    features = []
    meta_by_id: dict[str, dict[str, Any]] = {}
    for r in rows:
        cd_bairro = str(r[0]).strip()
        nm_bairro = str(r[1]).strip()
        geom_blob = r[2]
        idx = 3
        zona = str(r[idx]).strip() if nm_subdist_col and r[idx] else "Teresina"
        if nm_subdist_col:
            idx += 1
        area_km2 = float(r[idx]) if area_col and r[idx] is not None else None

        geom = gpkg_blob_to_geojson(geom_blob)
        lon, lat = compute_centroid(geom)

        # Normalizar zona com base na geometria/nome caso subdistrito venha vazio
        if not zona or zona.lower() in ("none", "teresina", ""):
            zona = infer_zona_from_coords(lon, lat)

        meta_by_id[cd_bairro] = {
            "id": cd_bairro,
            "nome": nm_bairro,
            "zona": zona,
            "area_km2": round(area_km2, 3) if area_km2 is not None else None,
            "centroid": [lon, lat],
        }
        features.append(
            {
                "type": "Feature",
                "id": cd_bairro,
                "properties": {
                    "id": cd_bairro,
                    "nome": nm_bairro,
                    "zona": zona,
                    "area_km2": round(area_km2, 3) if area_km2 is not None else None,
                },
                "geometry": geom,
            }
        )

    print(f"[IBGE] Extraídos {len(features)} polígonos oficiais de bairros de Teresina.")
    return {"type": "FeatureCollection", "features": features}, meta_by_id


def infer_zona_from_coords(lon: float, lat: float) -> str:
    """Fallback geográfico aproximado (Poti / Centro) caso o GPKG não traga NM_SUBDIST."""
    if -5.102 <= lat <= -5.078 and -42.825 <= lon <= -42.798:
        return "Centro"
    if lon > -42.792 and lat >= -5.095:
        return "Leste"
    if lon > -42.785 and lat < -5.095:
        return "Sudeste"
    if lat > -5.085:
        return "Norte"
    return "Sul"


def parse_ibge_num(val: Any) -> int:
    if val is None:
        return 0
    s = str(val).strip()
    if s in ("", "-", "...", "X", ".."):
        return 0
    try:
        return int(round(float(s.replace(",", "."))))
    except ValueError:
        return 0


def parse_ibge_float(val: Any) -> float | None:
    if val is None:
        return None
    s = str(val).strip()
    if s in ("", "-", "...", "X", ".."):
        return None
    try:
        return float(s.replace(",", "."))
    except ValueError:
        return None


def chunked(items: list[str], size: int) -> list[list[str]]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def fetch_populacao_domicilios(bairro_ids: list[str]) -> tuple[dict[str, dict[str, Any]], dict[str, Any]]:
    print("[IBGE] Consultando Tabelas 9923 (População) e 9922 (Domicílios) para Teresina e bairros...")
    loc_str = ",".join(bairro_ids)

    # Município (N6)
    pop_mun_raw = fetch_json(
        f"https://servicodados.ibge.gov.br/api/v3/agregados/9923/periodos/2022/variaveis/93?localidades=N6[{TERESINA_IBGE}]&classificacao=1[6795]"
    )
    dom_mun_raw = fetch_json(
        f"https://servicodados.ibge.gov.br/api/v3/agregados/9922/periodos/2022/variaveis/381|5930?localidades=N6[{TERESINA_IBGE}]"
    )
    pop_total = parse_ibge_num(pop_mun_raw[0]["resultados"][0]["series"][0]["serie"].get("2022"))
    dom_total = 0
    media_moradores = None
    for item in dom_mun_raw:
        vid = str(item.get("id"))
        val = item["resultados"][0]["series"][0]["serie"].get("2022")
        if vid == "381":
            dom_total = parse_ibge_num(val)
        elif vid == "5930":
            media_moradores = parse_ibge_float(val)

    # Bairros (N102) em lotes de 45 para evitar URL longa
    by_bairro: dict[str, dict[str, Any]] = {}
    for batch in chunked(bairro_ids, 45):
        b_param = ",".join(batch)
        pop_b = fetch_json(
            f"https://servicodados.ibge.gov.br/api/v3/agregados/9923/periodos/2022/variaveis/93?localidades=N102[{b_param}]&classificacao=1[6795]"
        )
        for s in pop_b[0]["resultados"][0]["series"]:
            bid = str(s["localidade"]["id"])
            by_bairro.setdefault(bid, {})["populacao"] = parse_ibge_num(s["serie"].get("2022"))
            by_bairro[bid]["nome_ibge"] = s["localidade"]["nome"].split(" - ")[0].strip()

        dom_b = fetch_json(
            f"https://servicodados.ibge.gov.br/api/v3/agregados/9922/periodos/2022/variaveis/381|5930?localidades=N102[{b_param}]"
        )
        for item in dom_b:
            vid = str(item.get("id"))
            for s in item["resultados"][0]["series"]:
                bid = str(s["localidade"]["id"])
                val = s["serie"].get("2022")
                if vid == "381":
                    by_bairro.setdefault(bid, {})["domicilios"] = parse_ibge_num(val)
                elif vid == "5930":
                    by_bairro.setdefault(bid, {})["media_moradores"] = parse_ibge_float(val)

    return by_bairro, {
        "populacao": pop_total,
        "domicilios": dom_total,
        "media_moradores": media_moradores,
    }


def fetch_entorno_censo2022(bairro_ids: list[str]) -> tuple[dict[str, dict[str, int]], dict[str, int]]:
    print("[IBGE] Consultando Tabela 10171 (Entorno dos Domicílios - Censo 2022) para Teresina e 123 bairros...")
    cats_param = ",".join(ENTORNO_CATS.values())
    cat_id_to_key = {v: k for k, v in ENTORNO_CATS.items()}

    # Município (N6) - Espécie 59998 (Particular permanente ocupado)
    # Variáveis 13544 (em Favelas/Comunidades Urbanas) + 13545 (fora de Favelas/Comunidades Urbanas) = 100% dos domicílios
    mun_raw = fetch_json(
        f"https://servicodados.ibge.gov.br/api/v3/agregados/10171/periodos/2022/variaveis/13544|13545"
        f"?localidades=N6[{TERESINA_IBGE}]&classificacao=3[59998]|14[{cats_param}]",
        timeout=45,
    )
    mun_entorno: dict[str, int] = {}
    for var_block in mun_raw:
        for res in var_block["resultados"]:
            cat_dict = res["classificacoes"][1]["categoria"]
            cat_id = next(iter(cat_dict.keys()))
            key = cat_id_to_key.get(str(cat_id))
            if key:
                mun_entorno[key] = mun_entorno.get(key, 0) + parse_ibge_num(
                    res["series"][0]["serie"].get("2022")
                )

    # Bairros (N102) em lotes de 25
    bairros_entorno: dict[str, dict[str, int]] = {}
    for batch in chunked(bairro_ids, 25):
        b_param = ",".join(batch)
        raw = fetch_json(
            f"https://servicodados.ibge.gov.br/api/v3/agregados/10171/periodos/2022/variaveis/13544|13545"
            f"?localidades=N102[{b_param}]&classificacao=3[59998]|14[{cats_param}]",
            timeout=60,
        )
        for var_block in raw:
            for res in var_block["resultados"]:
                cat_dict = res["classificacoes"][1]["categoria"]
                cat_id = next(iter(cat_dict.keys()))
                key = cat_id_to_key.get(str(cat_id))
                if not key:
                    continue
                for s in res["series"]:
                    bid = str(s["localidade"]["id"])
                    entry = bairros_entorno.setdefault(bid, {})
                    entry[key] = entry.get(key, 0) + parse_ibge_num(
                        s["serie"].get("2022")
                    )

    return bairros_entorno, mun_entorno


def pct(num: int, den: int) -> float | None:
    if not den or den <= 0:
        return None
    return round((num / den) * 100.0, 2)


def run() -> dict[str, Any]:
    geo_bairros, meta_by_id = extract_teresina_bairros_geojson()

    # Também baixar contorno do município de Teresina para contexto visual
    print("[IBGE] Baixando contorno oficial do município de Teresina (2211001)...")
    mun_geo = fetch_json(MUNICIPIO_GEO_URL, timeout=30)

    bairro_ids = sorted(meta_by_id.keys())
    pop_dom_by_bairro, mun_pop_dom = fetch_populacao_domicilios(bairro_ids)
    entorno_by_bairro, mun_entorno = fetch_entorno_censo2022(bairro_ids)

    mun_total_entorno = mun_entorno.get("total", 0)
    municipio_metricas = {
        "arborizacao_pct": pct(mun_entorno.get("arborizacao", 0), mun_total_entorno),
        "arborizacao_5plus_pct": pct(mun_entorno.get("arborizacao_5plus", 0), mun_total_entorno),
        "iluminacao_pct": pct(mun_entorno.get("iluminacao", 0), mun_total_entorno),
        "asfalto_pct": pct(mun_entorno.get("asfalto", 0), mun_total_entorno),
        "calcada_pct": pct(mun_entorno.get("calcada", 0), mun_total_entorno),
        "obstaculo_calcada_pct": pct(mun_entorno.get("obstaculo_calcada", 0), mun_total_entorno),
        "rampa_pct": pct(mun_entorno.get("rampa", 0), mun_total_entorno),
        "bueiro_pct": pct(mun_entorno.get("bueiro", 0), mun_total_entorno),
        "ponto_onibus_pct": pct(mun_entorno.get("ponto_onibus", 0), mun_total_entorno),
        "ciclovia_pct": pct(mun_entorno.get("ciclovia", 0), mun_total_entorno),
    }
    mun_indice_vals = [
        municipio_metricas[k]
        for k in ("arborizacao_pct", "iluminacao_pct", "asfalto_pct", "calcada_pct", "rampa_pct", "bueiro_pct")
        if municipio_metricas[k] is not None
    ]
    municipio_metricas["indice_urbano"] = (
        round(sum(mun_indice_vals) / len(mun_indice_vals), 1) if mun_indice_vals else None
    )

    bairros_records = []
    zonas_agg: dict[str, dict[str, Any]] = {}

    for bid in bairro_ids:
        meta = meta_by_id[bid]
        pd = pop_dom_by_bairro.get(bid, {})
        ent = entorno_by_bairro.get(bid, {})
        tot_ent = ent.get("total", 0)

        arb_pct = pct(ent.get("arborizacao", 0), tot_ent)
        arb5_pct = pct(ent.get("arborizacao_5plus", 0), tot_ent)
        ilum_pct = pct(ent.get("iluminacao", 0), tot_ent)
        asf_pct = pct(ent.get("asfalto", 0), tot_ent)
        calc_pct = pct(ent.get("calcada", 0), tot_ent)
        obst_pct = pct(ent.get("obstaculo_calcada", 0), tot_ent)
        ramp_pct = pct(ent.get("rampa", 0), tot_ent)
        bue_pct = pct(ent.get("bueiro", 0), tot_ent)
        bus_pct = pct(ent.get("ponto_onibus", 0), tot_ent)
        cic_pct = pct(ent.get("ciclovia", 0), tot_ent)

        core_vals = [v for v in (arb_pct, ilum_pct, asf_pct, calc_pct, ramp_pct, bue_pct) if v is not None]
        indice_urbano = round(sum(core_vals) / len(core_vals), 1) if len(core_vals) == 6 else None

        rec = {
            "id": bid,
            "nome": meta["nome"],
            "zona": meta["zona"],
            "area_km2": meta["area_km2"],
            "centroid": meta["centroid"],
            "populacao": pd.get("populacao", 0),
            "domicilios": pd.get("domicilios", 0),
            "media_moradores": pd.get("media_moradores"),
            "domicilios_entorno": tot_ent,
            "arborizacao_abs": ent.get("arborizacao", 0),
            "arborizacao_pct": arb_pct,
            "arborizacao_5plus_abs": ent.get("arborizacao_5plus", 0),
            "arborizacao_5plus_pct": arb5_pct,
            "iluminacao_abs": ent.get("iluminacao", 0),
            "iluminacao_pct": ilum_pct,
            "asfalto_abs": ent.get("asfalto", 0),
            "asfalto_pct": asf_pct,
            "calcada_abs": ent.get("calcada", 0),
            "calcada_pct": calc_pct,
            "obstaculo_calcada_abs": ent.get("obstaculo_calcada", 0),
            "obstaculo_calcada_pct": obst_pct,
            "rampa_abs": ent.get("rampa", 0),
            "rampa_pct": ramp_pct,
            "bueiro_abs": ent.get("bueiro", 0),
            "bueiro_pct": bue_pct,
            "ponto_onibus_abs": ent.get("ponto_onibus", 0),
            "ponto_onibus_pct": bus_pct,
            "ciclovia_abs": ent.get("ciclovia", 0),
            "ciclovia_pct": cic_pct,
            "indice_urbano": indice_urbano,
        }
        if meta["area_km2"] and meta["area_km2"] > 0 and rec["populacao"] > 0:
            rec["densidade_hab_km2"] = round(rec["populacao"] / meta["area_km2"], 1)
        else:
            rec["densidade_hab_km2"] = None

        bairros_records.append(rec)

        z = zonas_agg.setdefault(
            meta["zona"],
            {
                "zona": meta["zona"],
                "bairros_count": 0,
                "populacao": 0,
                "domicilios": 0,
                "domicilios_entorno": 0,
                "arborizacao_abs": 0,
                "iluminacao_abs": 0,
                "asfalto_abs": 0,
                "calcada_abs": 0,
                "rampa_abs": 0,
                "bueiro_abs": 0,
            },
        )
        z["bairros_count"] += 1
        z["populacao"] += rec["populacao"]
        z["domicilios"] += rec["domicilios"]
        z["domicilios_entorno"] += tot_ent
        for k in ("arborizacao_abs", "iluminacao_abs", "asfalto_abs", "calcada_abs", "rampa_abs", "bueiro_abs"):
            z[k] += rec[k]

    zonas_list = []
    for z in sorted(zonas_agg.values(), key=lambda x: x["populacao"], reverse=True):
        den = z["domicilios_entorno"]
        z_arb = pct(z["arborizacao_abs"], den)
        z_ilum = pct(z["iluminacao_abs"], den)
        z_asf = pct(z["asfalto_abs"], den)
        z_calc = pct(z["calcada_abs"], den)
        z_ramp = pct(z["rampa_abs"], den)
        z_bue = pct(z["bueiro_abs"], den)
        z_core = [v for v in (z_arb, z_ilum, z_asf, z_calc, z_ramp, z_bue) if v is not None]
        zonas_list.append(
            {
                **z,
                "arborizacao_pct": z_arb,
                "iluminacao_pct": z_ilum,
                "asfalto_pct": z_asf,
                "calcada_pct": z_calc,
                "rampa_pct": z_ramp,
                "bueiro_pct": z_bue,
                "indice_urbano": round(sum(z_core) / len(z_core), 1) if z_core else None,
            }
        )

    # Calcular ranking geral (por Índice Urbano) e ranking na zona
    ranked_geral = sorted(
        bairros_records,
        key=lambda x: (x["indice_urbano"] if x["indice_urbano"] is not None else -1, x["populacao"]),
        reverse=True,
    )
    for pos, b in enumerate(ranked_geral, start=1):
        b["rank_indice_geral"] = pos

    by_zona_rank: dict[str, int] = {}
    for b in ranked_geral:
        zname = b["zona"]
        by_zona_rank[zname] = by_zona_rank.get(zname, 0) + 1
        b["rank_indice_zona"] = by_zona_rank[zname]

    bairros_records.sort(key=lambda x: x["populacao"], reverse=True)

    # Salvar GeoJSON leve (bairros + contorno municipal separado)
    geo_payload = {
        "bairros": geo_bairros,
        "municipio": mun_geo,
    }
    save_json(DATA_DIR / "teresina_geo.json", geo_payload, compact=True)

    censo_payload = {
        "source": "IBGE — Censo Demográfico 2022 (Tabelas 9923, 9922 e 10171 + Malha de Bairros CD2022)",
        "source_urls": [
            "https://servicodados.ibge.gov.br/api/v3/agregados/9923",
            "https://servicodados.ibge.gov.br/api/v3/agregados/9922",
            "https://servicodados.ibge.gov.br/api/v3/agregados/10171",
            GPKG_URL,
        ],
        "status": "real",
        "updated_at": utc_now_iso(),
        "municipio": {
            "ibge": TERESINA_IBGE,
            "nome": "Teresina",
            "uf": "PI",
            "populacao": mun_pop_dom["populacao"],
            "domicilios": mun_pop_dom["domicilios"],
            "media_moradores": mun_pop_dom["media_moradores"],
            "domicilios_entorno": mun_total_entorno,
            "entorno_abs": mun_entorno,
            **municipio_metricas,
        },
        "zonas": zonas_list,
        "bairros": bairros_records,
    }
    save_json(DATA_DIR / "ibge_censo_2022.json", censo_payload)

    update_manifest(
        "ibge_censo_2022",
        {
            "title": "IBGE Censo 2022 — Bairros e Entorno dos Domicílios",
            "source": "IBGE (API Agregados + Malha Censo 2022)",
            "status": "real",
            "records": len(bairros_records),
            "files": ["public/data/ibge_censo_2022.json", "public/data/teresina_geo.json"],
            "notes": f"{len(bairros_records)} bairros oficiais de Teresina com polígonos reais e entorno urbano.",
        },
    )
    print(
        f"[IBGE] Concluído! População Teresina: {mun_pop_dom['populacao']:,} | "
        f"Bairros: {len(bairros_records)} | Arborização média: {municipio_metricas['arborizacao_pct']}%"
    )
    return censo_payload


if __name__ == "__main__":
    run()
