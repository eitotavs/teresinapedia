"""Pipeline 3.2 — Cadê o Ônibus? & Esperar Ônibus no Sol (Teresina - PI).

Fontes oficiais e abertas:
1. OpenStreetMap (Overpass API) — paradas de ônibus, abrigos, bancos, iluminação e rotas mapeadas.
2. IBGE Censo Demográfico 2022 (Tabela 10171 + Malha de 123 Bairros CD2022) — população,
   entorno com ponto de ônibus e arborização.
3. NASA/USGS Landsat 9 C2L2 (ST_B10 · B-R-O Bró, 10/09/2025) — temperatura de superfície (°C).
"""

from __future__ import annotations

import json
import math
import shutil
import ssl
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from statistics import median
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parent
PROJ01_DATA = REPO_ROOT / "01-bairros-e-clima" / "public" / "data"
DATA_DIR = ROOT / "public" / "data"
CACHE_DIR = ROOT / "pipelines" / ".cache"

OVERPASS_MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

# Bbox cobrindo todos os 123 bairros urbanos oficiais do IBGE em Teresina (+ margem 0.01°)
TERESINA_BBOX = (-5.24, -42.89, -4.93, -42.67)  # S, W, N, E
HEADERS = {"User-Agent": "Teresinapedia/1.0 (https://www.teresinapedia.online; civic open data)"}


def _fetch_overpass(cache_path: Path, offline: bool) -> dict[str, Any]:
    if offline and cache_path.exists():
        return json.loads(cache_path.read_text(encoding="utf-8"))

    s, w, n, e = TERESINA_BBOX
    bbox_str = f"{s},{w},{n},{e}"
    query = f"""
[out:json][timeout:90];
(
  node["highway"="bus_stop"]({bbox_str});
  way["highway"="bus_stop"]({bbox_str});
  node["public_transport"="platform"]["bus"="yes"]({bbox_str});
  way["public_transport"="platform"]["bus"="yes"]({bbox_str});
  node["public_transport"="platform"]["bus"="designated"]({bbox_str});
  way["public_transport"="platform"]["bus"="designated"]({bbox_str});
  node["amenity"="bus_station"]({bbox_str});
  way["amenity"="bus_station"]({bbox_str});
  relation["route"="bus"]({bbox_str});
  relation["route_master"="bus"]({bbox_str});
);
out body center;
"""
    ctx = ssl.create_default_context()
    payload = urllib.parse.urlencode({"data": query}).encode("utf-8")
    last_err: Exception | None = None
    for mirror in OVERPASS_MIRRORS:
        try:
            req = urllib.request.Request(mirror, data=payload, headers=HEADERS)
            with urllib.request.urlopen(req, context=ctx, timeout=110) as resp:
                raw = resp.read().decode("utf-8")
                parsed = json.loads(raw)
                parsed["_mirror"] = mirror
                parsed["_fetched_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                cache_path.parent.mkdir(parents=True, exist_ok=True)
                cache_path.write_text(json.dumps(parsed, ensure_ascii=False), encoding="utf-8")
                return parsed
        except Exception as exc:
            last_err = exc
            time.sleep(1.0)

    if cache_path.exists():
        return json.loads(cache_path.read_text(encoding="utf-8"))
    raise RuntimeError(f"Falha ao consultar Overpass API em todos os mirrors: {last_err}")


def point_in_ring(lon: float, lat: float, ring: list[list[float]]) -> bool:
    """Teste ponto-em-polígono (ray-casting em Python puro)."""
    inside = False
    n = len(ring)
    if n < 3:
        return False
    j = n - 1
    for i in range(n):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if ((yi > lat) != (yj > lat)) and (
            lon < (xj - xi) * (lat - yi) / ((yj - yi) or 1e-15) + xi
        ):
            inside = not inside
        j = i
    return inside


def point_in_polygon(lon: float, lat: float, coords: list[list[list[float]]]) -> bool:
    """Suporta anel externo + eventuais furos internos."""
    if not coords or not point_in_ring(lon, lat, coords[0]):
        return False
    for hole in coords[1:]:
        if point_in_ring(lon, lat, hole):
            return False
    return True


def point_in_geometry(lon: float, lat: float, geom: dict[str, Any]) -> bool:
    gtype = geom.get("type")
    coords = geom.get("coordinates", [])
    if gtype == "Polygon":
        return point_in_polygon(lon, lat, coords)
    if gtype == "MultiPolygon":
        return any(point_in_polygon(lon, lat, poly) for poly in coords)
    return False


def ring_area_km2(ring: list[list[float]]) -> float:
    """Área aproximada em km² por shoelace equiretangular centrada em Teresina (-5.09°)."""
    if len(ring) < 3:
        return 0.0
    lat_rad = math.radians(-5.09)
    km_per_deg_lat = 110.574
    km_per_deg_lon = 111.320 * math.cos(lat_rad)
    area = 0.0
    n = len(ring)
    for i in range(n):
        x1 = ring[i][0] * km_per_deg_lon
        y1 = ring[i][1] * km_per_deg_lat
        x2 = ring[(i + 1) % n][0] * km_per_deg_lon
        y2 = ring[(i + 1) % n][1] * km_per_deg_lat
        area += x1 * y2 - x2 * y1
    return abs(area) * 0.5


def geometry_area_km2(geom: dict[str, Any]) -> float:
    gtype = geom.get("type")
    coords = geom.get("coordinates", [])
    if gtype == "Polygon":
        if not coords:
            return 0.0
        outer = ring_area_km2(coords[0])
        holes = sum(ring_area_km2(h) for h in coords[1:])
        return max(0.001, outer - holes)
    if gtype == "MultiPolygon":
        total = 0.0
        for poly in coords:
            if poly:
                total += max(0.0, ring_area_km2(poly[0]) - sum(ring_area_km2(h) for h in poly[1:]))
        return max(0.001, total)
    return 0.0


def geometry_bbox(geom: dict[str, Any]) -> tuple[float, float, float, float]:
    gtype = geom.get("type")
    coords = geom.get("coordinates", [])
    rings = coords if gtype == "Polygon" else [r for p in coords for r in p]
    lons = [pt[0] for r in rings for pt in r]
    lats = [pt[1] for r in rings for pt in r]
    return (min(lons), min(lats), max(lons), max(lats))


def _bool_tag(val: str | None) -> str:
    """Normaliza tag booleana OSM para 'sim' | 'nao' | 'nao_informado'."""
    if not val:
        return "nao_informado"
    v = val.strip().lower()
    if v in ("yes", "true", "1", "covered", "separate"):
        return "sim"
    if v in ("no", "false", "0"):
        return "nao"
    return "nao_informado"


def run(offline: bool = False) -> dict[str, Any]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Copiar teresina_geo.json do Especial 01 (ou manter cópia local no modo offline)
    geo_dst = DATA_DIR / "teresina_geo.json"
    geo_src = PROJ01_DATA / "teresina_geo.json"
    if geo_src.exists():
        shutil.copy2(geo_src, geo_dst)
    elif not geo_dst.exists():
        raise FileNotFoundError(f"teresina_geo.json não encontrado em {geo_src} nem em {geo_dst}")

    geo = json.loads(geo_dst.read_text(encoding="utf-8"))
    ibge_path = PROJ01_DATA / "ibge_censo_2022.json"
    landsat_path = PROJ01_DATA / "landsat_calor_teresina.json"
    ibge_cache = CACHE_DIR / "ibge_censo_2022.json"
    landsat_cache = CACHE_DIR / "landsat_calor_teresina.json"

    if ibge_path.exists():
        shutil.copy2(ibge_path, ibge_cache)
    if landsat_path.exists():
        shutil.copy2(landsat_path, landsat_cache)

    ibge = json.loads((ibge_path if ibge_path.exists() else ibge_cache).read_text(encoding="utf-8"))
    landsat = json.loads((landsat_path if landsat_path.exists() else landsat_cache).read_text(encoding="utf-8"))

    # 2. Obter dados reais do OpenStreetMap (Overpass)
    osm_raw = _fetch_overpass(CACHE_DIR / "osm_onibus_raw.json", offline=offline)
    elements = osm_raw.get("elements", [])

    # Preparar índices dos 123 polígonos IBGE
    features = geo["bairros"]["features"]
    poly_index = []
    for feat in features:
        props = feat["properties"]
        geom = feat["geometry"]
        poly_index.append({
            "id": str(props["id"]),
            "nome": str(props["nome"]),
            "zona": str(props["zona"]),
            "geom": geom,
            "bbox": geometry_bbox(geom),
            "area_km2": round(geometry_area_km2(geom), 3),
        })

    ibge_by_id = {str(b["id"]): b for b in ibge.get("bairros", [])}
    landsat_by_id = {str(b["id"]): b for b in landsat.get("bairros", [])}

    # 3. Separar paradas, terminais e rotas do OSM + spatial join
    paradas_teresina: list[dict[str, Any]] = []
    terminais_teresina: list[dict[str, Any]] = []
    rotas_osm: list[dict[str, Any]] = []
    fora_poligonos_urbanos = 0
    seen_coords: set[tuple[str, int]] = set()

    for el in elements:
        etype = el.get("type")
        eid = el.get("id")
        tags = el.get("tags") or {}

        if etype == "relation":
            route_kind = tags.get("route") or tags.get("route_master")
            if route_kind != "bus":
                continue
            rotas_osm.append({
                "osm_id": eid,
                "tipo": "route_master" if tags.get("route_master") else "route",
                "ref": tags.get("ref") or None,
                "nome": tags.get("name") or tags.get("ref") or f"Rota OSM {eid}",
                "operador": tags.get("operator") or tags.get("network") or None,
                "origem": tags.get("from") or None,
                "destino": tags.get("to") or None,
                "via": tags.get("via") or None,
                "cor": tags.get("colour") or None,
            })
            continue

        # Excluir plataformas ferroviárias (Metrô de Teresina) sem ônibus
        if tags.get("railway") and tags.get("highway") != "bus_stop" and tags.get("bus") not in ("yes", "designated"):
            continue

        is_station = tags.get("amenity") == "bus_station" or tags.get("public_transport") == "station"
        is_bus_stop = (
            tags.get("highway") == "bus_stop"
            or (tags.get("public_transport") == "platform" and tags.get("bus") in ("yes", "designated"))
        )
        if not is_bus_stop and not is_station:
            continue

        if (etype, eid) in seen_coords:
            continue
        seen_coords.add((etype, eid))

        lat = el.get("lat") if etype == "node" else (el.get("center") or {}).get("lat")
        lon = el.get("lon") if etype == "node" else (el.get("center") or {}).get("lon")
        if lat is None or lon is None:
            continue

        # Spatial join com os 123 polígonos IBGE de Teresina
        matched = None
        for p in poly_index:
            minx, miny, maxx, maxy = p["bbox"]
            if minx <= lon <= maxx and miny <= lat <= maxy:
                if point_in_geometry(lon, lat, p["geom"]):
                    matched = p
                    break

        if matched is None:
            fora_poligonos_urbanos += 1
            continue

        record = {
            "id": f"{etype[0]}{eid}",
            "nome": tags.get("name") or None,
            "lat": round(float(lat), 5),
            "lon": round(float(lon), 5),
            "bairro_id": matched["id"],
            "bairro": matched["nome"],
            "zona": matched["zona"],
            "abrigo": _bool_tag(tags.get("shelter")),
            "banco": _bool_tag(tags.get("bench")),
            "iluminacao": _bool_tag(tags.get("lit")),
            "tipo": "terminal" if is_station and not is_bus_stop else "parada",
        }
        if record["tipo"] == "terminal":
            terminais_teresina.append(record)
        else:
            paradas_teresina.append(record)

    # Deduplicar rotas por (ref, nome)
    rotas_dedup = []
    seen_rotas = set()
    for r in sorted(rotas_osm, key=lambda x: (str(x["ref"] or "ZZZ"), x["nome"])):
        key = (r["ref"], r["nome"])
        if key not in seen_rotas:
            seen_rotas.add(key)
            rotas_dedup.append(r)

    # 4. Agregar por bairro (123 bairros IBGE)
    stops_by_bairro: dict[str, list[dict[str, Any]]] = {}
    for st in paradas_teresina:
        stops_by_bairro.setdefault(st["bairro_id"], []).append(st)

    terms_by_bairro: dict[str, list[dict[str, Any]]] = {}
    for tm in terminais_teresina:
        terms_by_bairro.setdefault(tm["bairro_id"], []).append(tm)

    bairros_raw: list[dict[str, Any]] = []
    for p in poly_index:
        bid = p["id"]
        ib = ibge_by_id.get(bid, {})
        ls = landsat_by_id.get(bid, {})
        sts = stops_by_bairro.get(bid, [])
        tms = terms_by_bairro.get(bid, [])

        pop = int(ib.get("populacao") or 0)
        dom = int(ib.get("domicilios") or 0)
        dom_entorno = int(ib.get("domicilios_entorno") or 0)
        ponto_pct = ib.get("ponto_onibus_pct")
        ponto_abs = ib.get("ponto_onibus_abs")
        arb_pct = ib.get("arborizacao_pct")
        arb5_pct = ib.get("arborizacao_5plus_pct")
        calcada_pct = ib.get("calcada_pct")
        calcada_livre_pct = ib.get("calcada_livre_pct")
        rampa_pct = ib.get("rampa_pct")
        ilum_pct = ib.get("iluminacao_pct")
        pct_idosos_60plus = ib.get("pct_idosos_60plus")
        temp_c = ls.get("temp_superficie_c")
        temp_p90_c = ls.get("temp_superficie_p90_c")
        delta_calor = ls.get("delta_ilha_calor_c")

        n_paradas = len(sts)
        n_terminais = len(tms)
        com_abrigo = sum(1 for s in sts if s["abrigo"] == "sim")
        sem_abrigo_marcado = sum(1 for s in sts if s["abrigo"] == "nao")
        abrigo_nao_inf = sum(1 for s in sts if s["abrigo"] == "nao_informado")
        com_banco = sum(1 for s in sts if s["banco"] == "sim")
        com_ilum = sum(1 for s in sts if s["iluminacao"] == "sim")

        area_km2 = p["area_km2"]
        dens_km2 = round(n_paradas / area_km2, 2) if area_km2 > 0 else 0.0
        paradas_10k = round((n_paradas / pop) * 10000.0, 2) if pop > 0 else None

        # % sem abrigo confirmado entre paradas OSM do bairro (com ressalva clara na UI!)
        sem_abrigo_reg_pct = (
            round(((n_paradas - com_abrigo) / n_paradas) * 100.0, 1)
            if n_paradas > 0
            else None
        )
        # Entre paradas que TÊM tag shelter preenchida (sim ou nao):
        abrigo_avaliados = com_abrigo + sem_abrigo_marcado
        sem_abrigo_avaliado_pct = (
            round((sem_abrigo_marcado / abrigo_avaliados) * 100.0, 1)
            if abrigo_avaliados > 0
            else None
        )

        elegivel = pop >= 500 and temp_c is not None and arb_pct is not None and ponto_pct is not None

        bairros_raw.append({
            "id": bid,
            "nome": p["nome"],
            "zona": p["zona"],
            "area_km2": area_km2,
            "populacao": pop,
            "domicilios": dom,
            "domicilios_entorno": dom_entorno,
            "ponto_onibus_pct": round(float(ponto_pct), 2) if ponto_pct is not None else None,
            "ponto_onibus_abs": int(ponto_abs) if ponto_abs is not None else None,
            "arborizacao_pct": round(float(arb_pct), 2) if arb_pct is not None else None,
            "arborizacao_5plus_pct": round(float(arb5_pct), 2) if arb5_pct is not None else None,
            "calcada_pct": round(float(calcada_pct), 2) if calcada_pct is not None else None,
            "calcada_livre_pct": round(float(calcada_livre_pct), 2) if calcada_livre_pct is not None else None,
            "rampa_pct": round(float(rampa_pct), 2) if rampa_pct is not None else None,
            "iluminacao_pct": round(float(ilum_pct), 2) if ilum_pct is not None else None,
            "pct_idosos_60plus": round(float(pct_idosos_60plus), 2) if pct_idosos_60plus is not None else None,
            "temp_superficie_c": round(float(temp_c), 1) if temp_c is not None else None,
            "temp_superficie_p90_c": round(float(temp_p90_c), 1) if temp_p90_c is not None else None,
            "delta_ilha_calor_c": round(float(delta_calor), 1) if delta_calor is not None else None,
            "paradas_osm": n_paradas,
            "terminais_osm": n_terminais,
            "densidade_paradas_km2": dens_km2,
            "paradas_por_10k_hab": paradas_10k,
            "abrigo_sim": com_abrigo,
            "abrigo_nao": sem_abrigo_marcado,
            "abrigo_nao_informado": abrigo_nao_inf,
            "sem_abrigo_registrado_pct": sem_abrigo_reg_pct,
            "sem_abrigo_avaliado_pct": sem_abrigo_avaliado_pct,
            "banco_sim": com_banco,
            "iluminacao_sim": com_ilum,
            "elegivel_ranking": elegivel,
        })

    # 5. Calcular Índice de Exposição Solar na Espera ("Esperar Ônibus no Sol", 0–100)
    # Normalização min-max sobre os bairros elegíveis (pop >= 500, Landsat + IBGE disponíveis):
    #   40% Calor de superfície (Landsat 9 ST_B10, B-R-O Bró)
    #   30% Déficit de arborização no entorno (100 - arborizacao_pct, IBGE Censo 2022)
    #   20% Baixa presença de ponto de ônibus equipado no entorno (100 - ponto_onibus_pct, IBGE)
    #   10% Baixa densidade de paradas mapeadas/abrigadas (combina baixa densidade OSM + ausência de abrigo registrado)
    elig = [b for b in bairros_raw if b["elegivel_ranking"]]
    temps = [b["temp_superficie_c"] for b in elig]
    def_arb = [100.0 - b["arborizacao_pct"] for b in elig]
    def_ponto = [100.0 - b["ponto_onibus_pct"] for b in elig]
    # Para densidade OSM: log1p invertido (0 paradas -> 1.0, alta densidade -> 0.0)
    log_dens = [math.log1p(b["densidade_paradas_km2"]) for b in elig]

    def _norm(val: float, lo: float, hi: float) -> float:
        if hi <= lo:
            return 0.5
        return max(0.0, min(1.0, (val - lo) / (hi - lo)))

    t_lo, t_hi = min(temps), max(temps)
    a_lo, a_hi = min(def_arb), max(def_arb)
    p_lo, p_hi = min(def_ponto), max(def_ponto)
    d_lo, d_hi = min(log_dens), max(log_dens)

    for b in bairros_raw:
        if not b["elegivel_ranking"]:
            b["indice_espera_sol"] = None
            b["faixa_exposicao"] = "Sem amostra urbana"
            continue
        c_temp = _norm(b["temp_superficie_c"], t_lo, t_hi)
        c_arb = _norm(100.0 - b["arborizacao_pct"], a_lo, a_hi)
        c_ponto = _norm(100.0 - b["ponto_onibus_pct"], p_lo, p_hi)
        c_osm_dens = 1.0 - _norm(math.log1p(b["densidade_paradas_km2"]), d_lo, d_hi)
        score = round((0.40 * c_temp + 0.30 * c_arb + 0.20 * c_ponto + 0.10 * c_osm_dens) * 100.0, 1)
        b["indice_espera_sol"] = score
        if score >= 70.0:
            b["faixa_exposicao"] = "Crítica"
        elif score >= 62.0:
            b["faixa_exposicao"] = "Alta"
        elif score >= 54.0:
            b["faixa_exposicao"] = "Moderada"
        else:
            b["faixa_exposicao"] = "Menor exposição"

    # Ordenar bairros por índice de exposição solar (desc) e nome
    bairros_sorted = sorted(
        bairros_raw,
        key=lambda x: (-(x["indice_espera_sol"] if x["indice_espera_sol"] is not None else -1.0), x["nome"]),
    )

    # 6. Agregado por Zona
    zonas_map: dict[str, list[dict[str, Any]]] = {}
    for b in bairros_sorted:
        zonas_map.setdefault(b["zona"], []).append(b)

    zonas_out = []
    for zona_nome in ["Centro", "Norte", "Leste", "Sul", "Sudeste"]:
        items = zonas_map.get(zona_nome, [])
        if not items:
            continue
        pop_z = sum(x["populacao"] for x in items)
        area_z = round(sum(x["area_km2"] for x in items), 2)
        par_z = sum(x["paradas_osm"] for x in items)
        term_z = sum(x["terminais_osm"] for x in items)
        abr_sim_z = sum(x["abrigo_sim"] for x in items)
        abr_nao_z = sum(x["abrigo_nao"] for x in items)
        abr_ni_z = sum(x["abrigo_nao_informado"] for x in items)
        dom_ent_z = sum(x["domicilios_entorno"] for x in items)
        ponto_abs_z = sum(x["ponto_onibus_abs"] or 0 for x in items)
        ponto_pct_z = round((ponto_abs_z / dom_ent_z) * 100.0, 2) if dom_ent_z > 0 else 0.0
        # Médias ponderadas por domicílios_entorno / população
        arb_w = sum((x["arborizacao_pct"] or 0) * x["domicilios_entorno"] for x in items if x["arborizacao_pct"] is not None)
        arb_pct_z = round(arb_w / dom_ent_z, 2) if dom_ent_z > 0 else 0.0
        cl_den = sum(x["domicilios_entorno"] for x in items if x["calcada_livre_pct"] is not None)
        cl_pct_z = round(
            sum(x["calcada_livre_pct"] * x["domicilios_entorno"] for x in items if x["calcada_livre_pct"] is not None) / cl_den, 2
        ) if cl_den > 0 else None
        rm_den = sum(x["domicilios_entorno"] for x in items if x["rampa_pct"] is not None)
        rm_pct_z = round(
            sum(x["rampa_pct"] * x["domicilios_entorno"] for x in items if x["rampa_pct"] is not None) / rm_den, 2
        ) if rm_den > 0 else None
        id_den = sum(x["populacao"] for x in items if x["pct_idosos_60plus"] is not None)
        id_pct_z = round(
            sum(x["pct_idosos_60plus"] * x["populacao"] for x in items if x["pct_idosos_60plus"] is not None) / id_den, 2
        ) if id_den > 0 else None
        elig_z = [x for x in items if x["elegivel_ranking"]]
        pop_elig_z = sum(x["populacao"] for x in elig_z)
        temp_z = round(
            sum(x["temp_superficie_c"] * x["populacao"] for x in elig_z) / pop_elig_z, 1
        ) if pop_elig_z > 0 else None
        idx_z = round(
            sum(x["indice_espera_sol"] * x["populacao"] for x in elig_z) / pop_elig_z, 1
        ) if pop_elig_z > 0 else None

        zonas_out.append({
            "zona": zona_nome,
            "bairros_count": len(items),
            "bairros_sem_parada_osm": sum(1 for x in items if x["paradas_osm"] == 0),
            "populacao": pop_z,
            "area_km2": area_z,
            "paradas_osm": par_z,
            "terminais_osm": term_z,
            "densidade_paradas_km2": round(par_z / area_z, 2) if area_z > 0 else 0.0,
            "paradas_por_10k_hab": round((par_z / pop_z) * 10000.0, 2) if pop_z > 0 else 0.0,
            "abrigo_sim": abr_sim_z,
            "abrigo_nao": abr_nao_z,
            "abrigo_nao_informado": abr_ni_z,
            "sem_abrigo_registrado_pct": round(((par_z - abr_sim_z) / par_z) * 100.0, 1) if par_z > 0 else None,
            "ponto_onibus_pct": ponto_pct_z,
            "arborizacao_pct": arb_pct_z,
            "calcada_livre_pct": cl_pct_z,
            "rampa_pct": rm_pct_z,
            "pct_idosos_60plus": id_pct_z,
            "temp_superficie_c": temp_z,
            "indice_espera_sol": idx_z,
        })

    # 7. Resumo municipal
    total_paradas = len(paradas_teresina)
    total_terminais = len(terminais_teresina)
    total_abrigo_sim = sum(1 for s in paradas_teresina if s["abrigo"] == "sim")
    total_abrigo_nao = sum(1 for s in paradas_teresina if s["abrigo"] == "nao")
    total_abrigo_ni = sum(1 for s in paradas_teresina if s["abrigo"] == "nao_informado")
    total_banco = sum(1 for s in paradas_teresina if s["banco"] == "sim")
    total_ilum = sum(1 for s in paradas_teresina if s["iluminacao"] == "sim")
    bairros_sem_osm = sum(1 for b in bairros_sorted if b["paradas_osm"] == 0)
    bairros_criticos = [b for b in bairros_sorted if b["faixa_exposicao"] == "Crítica"]
    pop_critica = sum(b["populacao"] for b in bairros_criticos)

    elig_scores = [b["indice_espera_sol"] for b in bairros_sorted if b["indice_espera_sol"] is not None]
    mun_ibge = ibge.get("municipio", {})

    # Status transparente de fontes municipais (Inthegra / STRANS / Subsídios)
    transparencia_transporte = {
        "gps_tempo_real_status": "indisponivel_aberto",
        "gps_tempo_real_resumo": (
            "A API do sistema Inthegra (STRANS/PMT) exige cadastro e credenciais privadas "
            "(chave de API + login) e Teresina não publica feed GTFS aberto sem autenticação. "
            "Por isso, esta página não exibe estimativa fictícia de tempo de espera ou atraso."
        ),
        "subsidios_status": "sem_api_estruturada_aberta",
        "subsidios_resumo": (
            "Não há base aberta estruturada em CSV/JSON de repasses mensais de subsídio "
            "ao SETUT com auditoria por linha. O monitoramento público segue os portais de "
            "Transparência da PMT e fiscalizações do TCE-PI."
        ),
        "osm_ressalva": (
            "Paradas e atributos de abrigo (shelter), banco (bench) e iluminação (lit) do "
            "OpenStreetMap são mapeamento colaborativo aberto: a ausência da tag 'shelter=yes' "
            "indica 'não registrado no OSM', não necessariamente ausência física de cobertura. "
            "Por isso, o índice 'Esperar Ônibus no Sol' concentra 90% do peso em dados censitários "
            "universais do IBGE (2022) e temperatura real de satélite Landsat 9."
        ),
    }

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    output = {
        "updated_at": now_iso,
        "osm_fetched_at": osm_raw.get("_fetched_at", now_iso),
        "osm_mirror": osm_raw.get("_mirror", OVERPASS_MIRRORS[0]),
        "sources": [
            "OpenStreetMap (Overpass API — highway=bus_stop, public_transport=platform, route=bus)",
            "IBGE Censo Demográfico 2022 (Tabela 10171 — Entorno dos Domicílios + Malha 123 Bairros)",
            "NASA/USGS Landsat 9 C2L2 (ST_B10 · passagem limpa 10/09/2025 · B-R-O Bró)",
        ],
        "resumo": {
            "total_bairros": len(bairros_sorted),
            "bairros_elegiveis_ranking": len(elig),
            "total_paradas_osm": total_paradas,
            "total_terminais_osm": total_terminais,
            "fora_poligonos_urbanos_descartados": fora_poligonos_urbanos,
            "rotas_osm_mapeadas": len(rotas_dedup),
            "abrigo_sim": total_abrigo_sim,
            "abrigo_nao": total_abrigo_nao,
            "abrigo_nao_informado": total_abrigo_ni,
            "sem_abrigo_registrado_pct": round(((total_paradas - total_abrigo_sim) / total_paradas) * 100.0, 1) if total_paradas else 0.0,
            "abrigo_sim_pct": round((total_abrigo_sim / total_paradas) * 100.0, 1) if total_paradas else 0.0,
            "banco_sim": total_banco,
            "iluminacao_sim": total_ilum,
            "bairros_sem_parada_osm": bairros_sem_osm,
            "ponto_onibus_ibge_pct": mun_ibge.get("ponto_onibus_pct"),
            "arborizacao_ibge_pct": mun_ibge.get("arborizacao_pct"),
            "calcada_livre_ibge_pct": mun_ibge.get("calcada_livre_pct"),
            "rampa_ibge_pct": mun_ibge.get("rampa_pct"),
            "pct_idosos_60plus_ibge": mun_ibge.get("pct_idosos_60plus"),
            "temp_superficie_mediana_c": landsat.get("resumo", {}).get("mediana_teresina_c"),
            "indice_espera_sol_mediana": round(median(elig_scores), 1) if elig_scores else None,
            "bairros_exposicao_critica": len(bairros_criticos),
            "populacao_exposicao_critica": pop_critica,
            "pior_bairro": bairros_sorted[0]["nome"] if bairros_sorted else None,
            "pior_bairro_score": bairros_sorted[0]["indice_espera_sol"] if bairros_sorted else None,
        },
        "transparencia": transparencia_transporte,
        "zonas": zonas_out,
        "bairros": bairros_sorted,
        "paradas": paradas_teresina,
        "terminais": terminais_teresina,
        "rotas": rotas_dedup,
    }

    out_path = DATA_DIR / "onibus.json"
    out_path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    return output


if __name__ == "__main__":
    data = run(offline=False)
    r = data["resumo"]
    print(
        f"ONIBUS OK: {r['total_paradas_osm']} paradas + {r['total_terminais_osm']} terminais em Teresina "
        f"({r['fora_poligonos_urbanos_descartados']} fora dos 123 bairros descartados), "
        f"{r['rotas_osm_mapeadas']} rotas OSM, abrigo_sim={r['abrigo_sim']} ({r['abrigo_sim_pct']}%), "
        f"sem_parada_osm={r['bairros_sem_parada_osm']} bairros, "
        f"exposicao critica={r['bairros_exposicao_critica']} bairros ({r['populacao_exposicao_critica']:,} hab)"
    )
    print("\nTop 10 piores bairros (Esperar Ônibus no Sol):")
    for b in data["bairros"][:10]:
        print(
            f"  {b['nome']:<24} ({b['zona']:<7}) | score={b['indice_espera_sol']:>5} | "
            f"temp={b['temp_superficie_c']}°C | arb={b['arborizacao_pct']}% | "
            f"IBGE_ponto={b['ponto_onibus_pct']}% | OSM={b['paradas_osm']} (abr={b['abrigo_sim']})"
        )
    print("\nZonas:")
    for z in data["zonas"]:
        print(
            f"  {z['zona']:<8} | paradas={z['paradas_osm']:>3} ({z['paradas_por_10k_hab']:>4}/10k) | "
            f"dens={z['densidade_paradas_km2']:>4}/km² | IBGE_ponto={z['ponto_onibus_pct']:>5}% | "
            f"temp={z['temp_superficie_c']}°C | score={z['indice_espera_sol']}"
        )
