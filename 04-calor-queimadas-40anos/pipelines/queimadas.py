"""Pipeline 4.2 — Radar de Queimadas & Vento (INPE BDQueimadas + Open-Meteo Archive).

Coleta focos de calor oficiais do Satélite de Referência do INPE (2016–2026) para
Teresina (PI), Timon (MA) e entorno metropolitano imediato (bbox -5.55..-4.75,
-43.25..-42.45), combinados com a série diária real de vento de superfície (10m)
da Open-Meteo Archive API (2023–2026) para montar a Rosa dos Ventos e a estimativa
direcional de exposição à fumaça por zona de Teresina.
"""

from __future__ import annotations

import csv
import io
import json
import math
import unicodedata
import zipfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
CACHE_DIR = ROOT / "pipelines" / ".cache" / "queimadas"
OUT_DATA = ROOT / "public" / "data"

LAT_MIN, LAT_MAX = -5.55, -4.75
LON_MIN, LON_MAX = -43.25, -42.45
TERESINA_LAT, TERESINA_LON = -5.0892, -42.8019

YEARS_STATE_ZIP = list(range(2016, 2025))  # 2016..2024
YEAR_BR_ZIP = 2025
YEAR_WFS = 2026

INPE_STATE_BASE = "https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/anual/EstadosBr_sat_ref"
INPE_BR_2025 = "https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/anual/Brasil_sat_ref/focos_br_ref_2025.zip"
INPE_WFS = "https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/ows"
OPEN_METEO_ARCHIVE = "https://archive-api.open-meteo.com/v1/archive"

SECTORS_16 = [
    "N", "NNE", "NE", "ENE",
    "E", "ESE", "SE", "SSE",
    "S", "SSW", "SW", "WSW",
    "W", "WNW", "NW", "NNW",
]
SECTOR_PT = {
    "N": "Norte",
    "NNE": "Nor-Nordeste",
    "NE": "Nordeste",
    "ENE": "Lés-Nordeste",
    "E": "Leste",
    "ESE": "Lés-Sudeste",
    "SE": "Sudeste",
    "SSE": "Sul-Sudeste",
    "S": "Sul",
    "SSW": "Sul-Sudoeste",
    "SW": "Sudoeste",
    "WSW": "Oés-Sudoeste",
    "W": "Oeste",
    "WNW": "Oés-Noroeste",
    "NW": "Noroeste",
    "NNW": "Nor-Noroeste",
}
MONTH_LABELS = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez",
]


PT_LOWER = {"da", "das", "de", "do", "dos", "e"}


def title_pt(s: str) -> str:
    words = s.strip().lower().split()
    return " ".join(
        w if (i > 0 and w in PT_LOWER) else w.capitalize()
        for i, w in enumerate(words)
    )


def norm_text(s: str) -> str:
    s = unicodedata.normalize("NFD", s.strip().upper())
    return "".join(ch for ch in s if unicodedata.category(ch) != "Mn")


def deg_to_sector_idx(deg: float) -> int:
    return int(((deg % 360.0) + 11.25) // 22.5) % 16


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def bearing_deg(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Azimute (0–360°, 0=N, 90=E) do ponto 1 para o ponto 2."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360.0) % 360.0


def angular_diff(a: float, b: float) -> float:
    d = abs((a - b + 180.0) % 360.0 - 180.0)
    return d


def classify_scope(municipio_raw: str, estado_raw: str) -> str:
    mun = norm_text(municipio_raw)
    est = norm_text(estado_raw)
    if mun == "TERESINA" and ("PIAUI" in est or est == "PI"):
        return "teresina"
    if mun == "TIMON" and ("MARANHAO" in est or est == "MA"):
        return "timon"
    return "entorno"


def in_bbox(lat: float, lon: float) -> bool:
    return LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX


def parse_inpe_zip(content: bytes, default_sat: str = "AQUA_M-T") -> list[dict]:
    records: list[dict] = []
    with zipfile.ZipFile(io.BytesIO(content)) as zf:
        csv_name = next(n for n in zf.namelist() if n.lower().endswith(".csv"))
        raw = zf.read(csv_name).decode("utf-8", errors="replace")
        reader = csv.DictReader(io.StringIO(raw))
        for row in reader:
            try:
                lat = float((row.get("lat") or row.get("latitude") or "").strip())
                lon = float((row.get("lon") or row.get("longitude") or "").strip())
            except ValueError:
                continue
            mun = (row.get("municipio") or "").strip()
            est = (row.get("estado") or "").strip()
            scope = classify_scope(mun, est)
            if scope == "entorno" and not in_bbox(lat, lon):
                continue
            dt_str = (
                row.get("data_pas") or row.get("data_hora_gmt") or ""
            ).strip()
            if len(dt_str) < 10:
                continue
            ano = int(dt_str[:4])
            mes = int(dt_str[5:7])
            records.append(
                {
                    "id": (row.get("foco_id") or row.get("id_bdq") or "").strip(),
                    "lat": round(lat, 4),
                    "lon": round(lon, 4),
                    "data": dt_str[:10],
                    "ano": ano,
                    "mes": mes,
                    "municipio": title_pt(mun),
                    "estado": title_pt(est),
                    "bioma": (row.get("bioma") or "Cerrado").strip(),
                    "satelite": (row.get("satelite") or default_sat).strip(),
                    "escopo": scope,
                }
            )
    return records


def fetch_or_cache_bytes(
    session: requests.Session, url: str, filename: str, offline: bool
) -> bytes:
    path = CACHE_DIR / filename
    if path.exists() and path.stat().st_size > 100:
        return path.read_bytes()
    if offline:
        raise FileNotFoundError(f"Cache ausente em modo --offline: {path}")
    resp = session.get(url, timeout=90)
    resp.raise_for_status()
    path.write_bytes(resp.content)
    return resp.content


def fetch_wfs_2026(session: requests.Session, offline: bool) -> list[dict]:
    cache_path = CACHE_DIR / "inpe_wfs_2026_satref.json"
    if cache_path.exists():
        data = json.loads(cache_path.read_text(encoding="utf-8"))
    else:
        if offline:
            raise FileNotFoundError(f"Cache ausente em modo --offline: {cache_path}")
        cql = (
            "data_hora_gmt >= '2026-01-01T00:00:00Z' "
            f"AND latitude >= {LAT_MIN} AND latitude <= {LAT_MAX} "
            f"AND longitude >= {LON_MIN} AND longitude <= {LON_MAX} "
            "AND eh_satelite_referencia = true"
        )
        params = {
            "service": "WFS",
            "version": "1.0.0",
            "request": "GetFeature",
            "typeName": "bdqueimadas2:focos",
            "outputFormat": "application/json",
            "CQL_FILTER": cql,
            "maxFeatures": "5000",
        }
        resp = session.get(INPE_WFS, params=params, timeout=60)
        resp.raise_for_status()
        data = resp.json()
        cache_path.write_text(
            json.dumps(data, ensure_ascii=False), encoding="utf-8"
        )

    records: list[dict] = []
    for feat in data.get("features", []):
        p = feat.get("properties") or {}
        lat = p.get("latitude")
        lon = p.get("longitude")
        dt_str = str(p.get("data_hora_gmt") or "")
        if lat is None or lon is None or len(dt_str) < 10:
            continue
        mun = str(p.get("municipio") or "").strip()
        est = str(p.get("estado") or "").strip()
        scope = classify_scope(mun, est)
        records.append(
            {
                "id": str(p.get("id_foco_bdq") or feat.get("id") or ""),
                "lat": round(float(lat), 4),
                "lon": round(float(lon), 4),
                "data": dt_str[:10],
                "ano": int(dt_str[:4]),
                "mes": int(dt_str[5:7]),
                "municipio": title_pt(mun),
                "estado": title_pt(est),
                "bioma": str(p.get("bioma") or "Cerrado").strip(),
                "satelite": str(p.get("satelite") or "AQUA_M-T").strip(),
                "escopo": scope,
            }
        )
    return records


def fetch_wind_open_meteo(session: requests.Session, offline: bool) -> dict:
    cache_path = CACHE_DIR / "open_meteo_vento_2023_2026.json"
    if cache_path.exists():
        return json.loads(cache_path.read_text(encoding="utf-8"))
    if offline:
        raise FileNotFoundError(f"Cache ausente em modo --offline: {cache_path}")
    params = {
        "latitude": TERESINA_LAT,
        "longitude": TERESINA_LON,
        "start_date": "2023-01-01",
        "end_date": "2026-12-20",
        "daily": "wind_speed_10m_max,wind_direction_10m_dominant,temperature_2m_max,precipitation_sum",
        "timezone": "America/Fortaleza",
    }
    resp = session.get(OPEN_METEO_ARCHIVE, params=params, timeout=45)
    resp.raise_for_status()
    data = resp.json()
    cache_path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def build_wind_rose(daily: dict, only_bro_bro: bool = False) -> dict:
    times = daily.get("time", [])
    speeds = daily.get("wind_speed_10m_max", [])
    dirs = daily.get("wind_direction_10m_dominant", [])
    temps = daily.get("temperature_2m_max", [])

    counts = [0] * 16
    speed_sums = [0.0] * 16
    ux_sum = 0.0
    uy_sum = 0.0
    valid_days = 0
    all_speeds: list[float] = []
    all_temps: list[float] = []

    for t, spd, deg, tmp in zip(times, speeds, dirs, temps):
        if spd is None or deg is None:
            continue
        mes = int(t[5:7])
        if only_bro_bro and mes not in (9, 10, 11, 12):
            continue
        valid_days += 1
        all_speeds.append(float(spd))
        if tmp is not None:
            all_temps.append(float(tmp))
        idx = deg_to_sector_idx(float(deg))
        counts[idx] += 1
        speed_sums[idx] += float(spd)
        rad = math.radians(float(deg))
        ux_sum += math.sin(rad) * float(spd)
        uy_sum += math.cos(rad) * float(spd)

    setores = []
    for i, code in enumerate(SECTORS_16):
        c = counts[i]
        pct = round((c / valid_days) * 100.0, 1) if valid_days else 0.0
        avg_spd = round(speed_sums[i] / c, 1) if c else 0.0
        setores.append(
            {
                "setor": code,
                "nome": SECTOR_PT[code],
                "angulo_deg": i * 22.5,
                "dias": c,
                "pct": pct,
                "vel_media_kmh": avg_spd,
            }
        )

    dom_idx = max(range(16), key=lambda i: counts[i])
    vec_deg = (math.degrees(math.atan2(ux_sum, uy_sum)) + 360.0) % 360.0
    push_deg = (vec_deg + 180.0) % 360.0
    push_idx = deg_to_sector_idx(push_deg)

    # Frequência combinada nos 3 setores em torno do predominante (ex.: E + ESE + SE)
    top3_idxs = [(dom_idx - 1) % 16, dom_idx, (dom_idx + 1) % 16]
    top3_pct = round(sum(counts[i] for i in top3_idxs) / max(1, valid_days) * 100.0, 1)

    return {
        "dias_analisados": valid_days,
        "setor_predominante": SECTORS_16[dom_idx],
        "setor_predominante_nome": SECTOR_PT[SECTORS_16[dom_idx]],
        "direcao_media_origem_deg": round(vec_deg, 1),
        "direcao_transporte_deg": round(push_deg, 1),
        "transporte_para_setor": SECTORS_16[push_idx],
        "transporte_para_nome": SECTOR_PT[SECTORS_16[push_idx]],
        "concentracao_setor_central_pct": top3_pct,
        "vel_max_media_kmh": round(sum(all_speeds) / max(1, len(all_speeds)), 1),
        "temp_max_media_c": round(sum(all_temps) / max(1, len(all_temps)), 1)
        if all_temps
        else None,
        "setores": setores,
    }


def compute_zone_smoke_exposure(
    focos_recentes: list[dict], wind_bro: dict
) -> list[dict]:
    """Estimativa direcional de exposição à fumaça por zona de Teresina (não é modelo PM2.5)."""
    ilhas_path = OUT_DATA / "ilhas_calor.json"
    zone_coords: dict[str, tuple[float, float]] = {
        "Centro": (-5.091, -42.811),
        "Norte": (-5.041, -42.817),
        "Sul": (-5.146, -42.796),
        "Leste": (-5.069, -42.760),
        "Sudeste": (-5.107, -42.749),
    }
    if ilhas_path.exists():
        ilhas = json.loads(ilhas_path.read_text(encoding="utf-8"))
        by_z: dict[str, list[tuple[float, float, int]]] = defaultdict(list)
        for b in ilhas.get("bairros", []):
            c = b.get("centroid")
            if isinstance(c, list) and len(c) == 2:
                by_z[b["zona"]].append((float(c[1]), float(c[0]), max(1, int(b["populacao"]))))
        for z, pts in by_z.items():
            wt = sum(p[2] for p in pts)
            zone_coords[z] = (
                sum(p[0] * p[2] for p in pts) / wt,
                sum(p[1] * p[2] for p in pts) / wt,
            )

    sector_weight = {s["setor"]: s["pct"] / 100.0 for s in wind_bro["setores"]}
    bro_focos = [f for f in focos_recentes if f["mes"] in (9, 10, 11, 12)]
    if not bro_focos:
        bro_focos = focos_recentes

    raw_scores = []
    for zona, (zlat, zlon) in zone_coords.items():
        score_raw = 0.0
        focos_barlavento = 0
        focos_proximos_15km = 0
        origem_counter: Counter[str] = Counter()

        for f in bro_focos:
            dist = haversine_km(f["lat"], f["lon"], zlat, zlon)
            if dist > 45.0:
                continue
            if dist <= 15.0:
                focos_proximos_15km += 1
            # Direção de onde o foco está em relação à zona (barlavento = vento vem dessa direção)
            bearing_zone_to_fire = bearing_deg(zlat, zlon, f["lat"], f["lon"])
            sec = SECTORS_16[deg_to_sector_idx(bearing_zone_to_fire)]
            w = sector_weight.get(sec, 0.0)
            # Vento soprando da direção do foco em direção à zona
            decay = 1.0 / (1.0 + dist / 10.0)
            contrib = w * decay
            score_raw += contrib
            if angular_diff(bearing_zone_to_fire, wind_bro["direcao_media_origem_deg"]) <= 45.0:
                focos_barlavento += 1
                origem_counter[f["escopo"]] += 1

        raw_scores.append(
            {
                "zona": zona,
                "lat": round(zlat, 4),
                "lon": round(zlon, 4),
                "raw": score_raw,
                "focos_barlavento_bro": focos_barlavento,
                "focos_ate_15km_bro": focos_proximos_15km,
                "barlavento_teresina": origem_counter.get("teresina", 0),
                "barlavento_entorno": origem_counter.get("entorno", 0),
                "barlavento_timon": origem_counter.get("timon", 0),
            }
        )

    max_raw = max((x["raw"] for x in raw_scores), default=1.0) or 1.0
    result = []
    for item in raw_scores:
        idx = round((item["raw"] / max_raw) * 100.0, 1)
        nivel = "Alta" if idx >= 80 else "Moderada-Alta" if idx >= 65 else "Moderada"
        result.append(
            {
                "zona": item["zona"],
                "lat": item["lat"],
                "lon": item["lon"],
                "indice_direcional": idx,
                "nivel_exposicao": nivel,
                "focos_barlavento_bro": item["focos_barlavento_bro"],
                "focos_ate_15km_bro": item["focos_ate_15km_bro"],
                "barlavento_teresina": item["barlavento_teresina"],
                "barlavento_entorno": item["barlavento_entorno"],
                "barlavento_timon": item["barlavento_timon"],
            }
        )
    result.sort(key=lambda x: -x["indice_direcional"])
    return result


def sync_queimadas(offline: bool = False) -> dict:
    OUT_DATA.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    session = requests.Session()
    session.headers.update(
        {"User-Agent": "Teresinapedia-DataBot/1.0 (+https://www.teresinapedia.online)"}
    )

    all_focos: list[dict] = []

    # 1. Anos 2016–2024: zips estaduais PI + MA (satélite de referência)
    for ano in YEARS_STATE_ZIP:
        for uf in ("PI", "MA"):
            uf_lo = uf.lower()
            fname = f"focos_br_{uf_lo}_ref_{ano}.zip"
            url = f"{INPE_STATE_BASE}/{uf}/{fname}"
            content = fetch_or_cache_bytes(session, url, fname, offline)
            all_focos.extend(parse_inpe_zip(content))

    # 2. Ano 2025: zip nacional Brasil_sat_ref (5.9 MB)
    content_2025 = fetch_or_cache_bytes(
        session, INPE_BR_2025, "focos_br_ref_2025.zip", offline
    )
    all_focos.extend(parse_inpe_zip(content_2025))

    # 3. Ano 2026: WFS oficial bdqueimadas2:focos (eh_satelite_referencia = true)
    focos_2026 = fetch_wfs_2026(session, offline)
    all_focos.extend(focos_2026)

    # Deduplica por (id, data, lat, lon)
    seen: set[tuple] = set()
    dedup: list[dict] = []
    for f in all_focos:
        key = (f["data"], f["lat"], f["lon"], f["escopo"])
        if key not in seen:
            seen.add(key)
            dedup.append(f)
    all_focos = dedup

    # Série anual (2016–2026)
    years = sorted({f["ano"] for f in all_focos})
    serie_anual = []
    for ano in years:
        sub = [f for f in all_focos if f["ano"] == ano]
        the_c = sum(1 for f in sub if f["escopo"] == "teresina")
        tim_c = sum(1 for f in sub if f["escopo"] == "timon")
        ent_c = sum(1 for f in sub if f["escopo"] == "entorno")
        bro_c = sum(1 for f in sub if f["mes"] in (9, 10, 11, 12))
        serie_anual.append(
            {
                "ano": ano,
                "teresina": the_c,
                "timon": tim_c,
                "entorno": ent_c,
                "total_regiao": len(sub),
                "bro_bro_regiao": bro_c,
                "pct_bro_bro": round((bro_c / len(sub)) * 100.0, 1) if sub else 0.0,
                "parcial": ano == YEAR_WFS,
            }
        )

    # Sazonalidade mensal (média anual 2016–2026 + totais)
    n_years = max(1, len(years))
    serie_mensal = []
    for m in range(1, 13):
        sub = [f for f in all_focos if f["mes"] == m]
        the_c = sum(1 for f in sub if f["escopo"] == "teresina")
        tim_c = sum(1 for f in sub if f["escopo"] == "timon")
        ent_c = sum(1 for f in sub if f["escopo"] == "entorno")
        serie_mensal.append(
            {
                "mes": m,
                "label": MONTH_LABELS[m - 1],
                "is_bro_bro": m in (9, 10, 11, 12),
                "teresina_total": the_c,
                "timon_total": tim_c,
                "entorno_total": ent_c,
                "total_regiao": len(sub),
                "media_anual_teresina": round(the_c / n_years, 1),
                "media_anual_regiao": round(len(sub) / n_years, 1),
                "pct_do_ano": round((len(sub) / max(1, len(all_focos))) * 100.0, 1),
            }
        )

    # Ranking de municípios na bbox
    mun_counts: Counter[tuple[str, str, str]] = Counter()
    for f in all_focos:
        mun_counts[(f["municipio"], f["estado"], f["escopo"])] += 1
    municipios_bbox = [
        {
            "municipio": m,
            "estado": e,
            "escopo": esc,
            "focos_total": cnt,
            "media_anual": round(cnt / n_years, 1),
        }
        for (m, e, esc), cnt in mun_counts.most_common(15)
    ]

    # Vento real Open-Meteo (2023–2026)
    wind_raw = fetch_wind_open_meteo(session, offline)
    daily = wind_raw.get("daily", {})
    rosa_geral = build_wind_rose(daily, only_bro_bro=False)
    rosa_bro = build_wind_rose(daily, only_bro_bro=True)

    # Focos recentes para plotagem no mapa (2024–2026, todos com coordenadas reais)
    focos_mapa = [
        {
            "id": f["id"],
            "lat": f["lat"],
            "lon": f["lon"],
            "data": f["data"],
            "ano": f["ano"],
            "mes": f["mes"],
            "municipio": f["municipio"],
            "estado": f["estado"],
            "bioma": f["bioma"],
            "satelite": f["satelite"],
            "escopo": f["escopo"],
        }
        for f in all_focos
        if f["ano"] >= 2024
    ]
    focos_mapa.sort(key=lambda x: x["data"], reverse=True)

    # Exposição direcional à fumaça por zona (focos 2020–2026 × rosa dos ventos do B-R-O Bró)
    focos_2020_plus = [f for f in all_focos if f["ano"] >= 2020]
    exposicao_zonas = compute_zone_smoke_exposure(focos_2020_plus, rosa_bro)

    # Resumo editorial
    tot_the = sum(1 for f in all_focos if f["escopo"] == "teresina")
    tot_tim = sum(1 for f in all_focos if f["escopo"] == "timon")
    tot_ent = sum(1 for f in all_focos if f["escopo"] == "entorno")
    tot_bro = sum(1 for f in all_focos if f["mes"] in (9, 10, 11, 12))
    pico_ano_the = max(serie_anual, key=lambda x: x["teresina"])
    pico_ano_reg = max(serie_anual, key=lambda x: x["total_regiao"])
    pico_mes = max(serie_mensal, key=lambda x: x["total_regiao"])
    ultimo_completo = next(
        (x for x in reversed(serie_anual) if not x["parcial"]), serie_anual[-1]
    )
    ano_atual = serie_anual[-1]
    ultima_data = max((f["data"] for f in all_focos), default="")

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = {
        "source": (
            "INPE BDQueimadas (Satélite de Referência AQUA_M-T, 2016–2026) "
            "+ Open-Meteo Archive API (Vento 10m diário, 2023–2026)"
        ),
        "source_urls": [
            f"{INPE_STATE_BASE}/",
            INPE_BR_2025,
            f"{INPE_WFS}?service=WFS&version=1.0.0&request=GetCapabilities",
            OPEN_METEO_ARCHIVE,
        ],
        "status": "real",
        "updated_at": now_iso,
        "satelite_referencia": "AQUA_M-T (Satélite de Referência INPE)",
        "periodo_focos": [years[0], years[-1]],
        "ultima_data_foco": ultima_data,
        "periodo_vento": ["2023-01-01", "2026-12-20"],
        "bbox_entorno": {
            "lat_min": LAT_MIN,
            "lat_max": LAT_MAX,
            "lon_min": LON_MIN,
            "lon_max": LON_MAX,
        },
        "resumo": {
            "total_focos_serie": len(all_focos),
            "focos_teresina_serie": tot_the,
            "focos_timon_serie": tot_tim,
            "focos_entorno_serie": tot_ent,
            "pct_focos_bro_bro": round((tot_bro / max(1, len(all_focos))) * 100.0, 1),
            "pct_focos_fora_teresina": round(
                ((tot_tim + tot_ent) / max(1, len(all_focos))) * 100.0, 1
            ),
            "pico_ano_teresina": pico_ano_the,
            "pico_ano_regiao": pico_ano_reg,
            "pico_mes": pico_mes,
            "ultimo_ano_completo": ultimo_completo,
            "ano_mais_recente": ano_atual,
            "focos_plotados_mapa": len(focos_mapa),
            "vento_predominante_geral": rosa_geral["setor_predominante"],
            "vento_predominante_bro": rosa_bro["setor_predominante"],
            "vento_bro_concentracao_pct": rosa_bro["concentracao_setor_central_pct"],
            "vento_bro_vel_media_kmh": rosa_bro["vel_max_media_kmh"],
            "vento_bro_empurra_para": rosa_bro["transporte_para_nome"],
            "zona_mais_exposta_direcional": exposicao_zonas[0] if exposicao_zonas else None,
        },
        "nota_metodologica_fumaca": (
            "Estimativa direcional geométrica baseada em vento de superfície a 10m (Open-Meteo) "
            "e coordenadas dos focos de calor do INPE (2020–2026). Não substitui modelo "
            "atmosférico químico de dispersão de material particulado (PM2.5) nem estações "
            "locais de monitoramento da qualidade do ar."
        ),
        "serie_anual": serie_anual,
        "serie_mensal": serie_mensal,
        "municipios_bbox": municipios_bbox,
        "rosa_ventos": {
            "geral": rosa_geral,
            "bro_bro": rosa_bro,
        },
        "exposicao_direcional_zonas": exposicao_zonas,
        "focos_mapa": focos_mapa,
    }

    out_path = OUT_DATA / "queimadas.json"
    out_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(
        f"[4.2 Queimadas] {len(all_focos)} focos sat_ref ({years[0]}-{years[-1]}) | "
        f"THE: {tot_the}, Timon: {tot_tim}, Entorno: {tot_ent} | "
        f"B-R-O Bro: {payload['resumo']['pct_focos_bro_bro']}% | "
        f"Vento B-R-O Bro: {rosa_bro['setor_predominante']} -> {rosa_bro['transporte_para_setor']}"
    )
    return payload


if __name__ == "__main__":
    sync_queimadas()
