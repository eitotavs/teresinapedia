"""Pipeline REAL 2: InfoDengue Teresina (geocode=2211001) + Open-Meteo Clima.

Fontes oficiais utilizadas:
1. InfoDengue (Fiocruz / FGV):
   https://info.dengue.mat.br/api/alertcity?geocode=2211001&disease=dengue&format=json&ew_start=1&ey_start=2023&ew_end=52&ey_end=2026
2. Open-Meteo Archive & Forecast API (Teresina -5.0892, -42.8019):
   https://archive-api.open-meteo.com/v1/archive
   https://api.open-meteo.com/v1/forecast
"""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from common import (
    DATA_DIR,
    TERESINA_IBGE,
    TERESINA_LAT,
    TERESINA_LON,
    fetch_json,
    save_json,
    update_manifest,
    utc_now_iso,
)

NIVEL_LABELS = {
    1: "Verde (Baixo risco)",
    2: "Amarelo (Atenção)",
    3: "Laranja (Transmissão sustentada)",
    4: "Vermelho (Alta incidência)",
}


def safe_float(val: Any) -> float | None:
    if val is None or val == "":
        return None
    try:
        return round(float(val), 2)
    except (ValueError, TypeError):
        return None


def safe_int(val: Any) -> int:
    if val is None or val == "":
        return 0
    try:
        return int(round(float(val)))
    except (ValueError, TypeError):
        return 0


def ms_to_iso_date(ms: int | float) -> str:
    dt = datetime.fromtimestamp(ms / 1000.0, tz=timezone.utc)
    return dt.strftime("%Y-%m-%d")


MONTH_NAMES_PT = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez",
]


def fetch_open_meteo_climate(
    start_date: str, end_date: str
) -> tuple[dict[str, dict[str, float | None]], list[dict[str, Any]], dict[str, Any]]:
    """Baixa série diária Open-Meteo de Teresina e gera:
    1) agregação por semana epidemiológica (domingo-sábado)
    2) climatologia mensal real (B-R-O Bró vs período chuvoso)
    3) extremos térmicos e hídricos da série.
    """
    today_utc = datetime.now(timezone.utc).date()
    end_dt = min(datetime.strptime(end_date, "%Y-%m-%d").date(), today_utc - timedelta(days=2))
    start_dt = datetime.strptime(start_date, "%Y-%m-%d").date()
    if end_dt < start_dt:
        return {}, [], {}

    url = (
        f"https://archive-api.open-meteo.com/v1/archive"
        f"?latitude={TERESINA_LAT}&longitude={TERESINA_LON}"
        f"&start_date={start_dt.isoformat()}&end_date={end_dt.isoformat()}"
        f"&daily=precipitation_sum,temperature_2m_max,temperature_2m_mean,relative_humidity_2m_mean"
        f"&timezone=America%2FFortaleza"
    )
    print(f"[CLIMA] Baixando série histórica Open-Meteo ({start_dt} a {end_dt})...")
    data = fetch_json(url, timeout=45)
    daily = data.get("daily", {})
    times = daily.get("time", [])
    precips = daily.get("precipitation_sum", [])
    tmaxs = daily.get("temperature_2m_max", [])
    tmeans = daily.get("temperature_2m_mean", [])
    humids = daily.get("relative_humidity_2m_mean", [])

    by_week_start: dict[str, dict[str, list[float]]] = defaultdict(
        lambda: {"rain": [], "tmax": [], "tmean": [], "humid": []}
    )
    by_month: dict[int, dict[str, Any]] = {
        m: {"tmax": [], "tmean": [], "humid": [], "rain_by_yr": defaultdict(float), "days_36": 0, "days_38": 0, "years": set()}
        for m in range(1, 13)
    }

    hottest_day = {"date": None, "temp_max": -99.0}
    wettest_day = {"date": None, "rain_mm": -1.0}
    total_days_36 = 0
    total_days_38 = 0

    for i, d_str in enumerate(times):
        dt = datetime.strptime(d_str, "%Y-%m-%d").date()
        days_since_sunday = (dt.weekday() + 1) % 7
        week_start = (dt - timedelta(days=days_since_sunday)).isoformat()

        r_val = float(precips[i]) if i < len(precips) and precips[i] is not None else None
        tx_val = float(tmaxs[i]) if i < len(tmaxs) and tmaxs[i] is not None else None
        tm_val = float(tmeans[i]) if i < len(tmeans) and tmeans[i] is not None else None
        hu_val = float(humids[i]) if i < len(humids) and humids[i] is not None else None

        m_bucket = by_month[dt.month]
        m_bucket["years"].add(dt.year)

        if r_val is not None:
            by_week_start[week_start]["rain"].append(r_val)
            m_bucket["rain_by_yr"][dt.year] += r_val
            if r_val > wettest_day["rain_mm"]:
                wettest_day = {"date": d_str, "rain_mm": round(r_val, 1)}
        if tx_val is not None:
            by_week_start[week_start]["tmax"].append(tx_val)
            m_bucket["tmax"].append(tx_val)
            if tx_val >= 36.0:
                m_bucket["days_36"] += 1
                total_days_36 += 1
            if tx_val >= 38.0:
                m_bucket["days_38"] += 1
                total_days_38 += 1
            if tx_val > hottest_day["temp_max"]:
                hottest_day = {"date": d_str, "temp_max": round(tx_val, 1)}
        if tm_val is not None:
            by_week_start[week_start]["tmean"].append(tm_val)
            m_bucket["tmean"].append(tm_val)
        if hu_val is not None:
            by_week_start[week_start]["humid"].append(hu_val)
            m_bucket["humid"].append(hu_val)

    out_weeks: dict[str, dict[str, float | None]] = {}
    for wk, vals in by_week_start.items():
        out_weeks[wk] = {
            "chuva_mm": round(sum(vals["rain"]), 1) if vals["rain"] else None,
            "temp_max_om": round(max(vals["tmax"]), 1) if vals["tmax"] else None,
            "temp_med_om": round(sum(vals["tmean"]) / len(vals["tmean"]), 1) if vals["tmean"] else None,
            "umid_med_om": round(sum(vals["humid"]) / len(vals["humid"]), 1) if vals["humid"] else None,
        }

    monthly_climatology = []
    for m in range(1, 13):
        mb = by_month[m]
        n_yrs = max(1, len(mb["years"]))
        rain_vals = list(mb["rain_by_yr"].values())
        monthly_climatology.append(
            {
                "mes": m,
                "label": MONTH_NAMES_PT[m - 1],
                "is_bro_bro": m in (9, 10, 11, 12),
                "temp_max_media": round(sum(mb["tmax"]) / len(mb["tmax"]), 1) if mb["tmax"] else None,
                "temp_media": round(sum(mb["tmean"]) / len(mb["tmean"]), 1) if mb["tmean"] else None,
                "umid_media": round(sum(mb["humid"]) / len(mb["humid"]), 1) if mb["humid"] else None,
                "chuva_media_mm": round(sum(rain_vals) / len(rain_vals), 1) if rain_vals else None,
                "dias_acima_36_ano": round(mb["days_36"] / n_yrs, 1),
                "dias_acima_38_ano": round(mb["days_38"] / n_yrs, 1),
            }
        )

    extremes = {
        "periodo_inicio": start_dt.isoformat(),
        "periodo_fim": end_dt.isoformat(),
        "dia_mais_quente": hottest_day,
        "dia_mais_chuvoso": wettest_day,
        "total_dias_acima_36": total_days_36,
        "total_dias_acima_38": total_days_38,
    }
    return out_weeks, monthly_climatology, extremes


def fetch_current_weather() -> dict[str, Any] | None:
    try:
        url = (
            f"https://api.open-meteo.com/v1/forecast"
            f"?latitude={TERESINA_LAT}&longitude={TERESINA_LON}"
            f"&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m"
            f"&daily=temperature_2m_max,precipitation_sum"
            f"&forecast_days=3&timezone=America%2FFortaleza"
        )
        raw = fetch_json(url, timeout=20)
        cur = raw.get("current", {})
        return {
            "time": cur.get("time"),
            "temperature_c": safe_float(cur.get("temperature_2m")),
            "humidity_pct": safe_float(cur.get("relative_humidity_2m")),
            "precipitation_mm": safe_float(cur.get("precipitation")),
            "wind_speed_kmh": safe_float(cur.get("wind_speed_10m")),
            "wind_direction_deg": safe_float(cur.get("wind_direction_10m")),
        }
    except Exception as exc:
        print(f"[CLIMA] Aviso ao buscar tempo atual Open-Meteo: {exc}")
        return None


def run() -> dict[str, Any]:
    now_year = datetime.now(timezone.utc).year
    start_year = max(2023, now_year - 3)
    url = (
        f"https://info.dengue.mat.br/api/alertcity"
        f"?geocode={TERESINA_IBGE}&disease=dengue&format=json"
        f"&ew_start=1&ey_start={start_year}&ew_end=52&ey_end={now_year}"
    )
    print(f"[INFODENGUE] Baixando série real de Teresina ({start_year}-{now_year})...")
    rows = fetch_json(url, timeout=45)
    if not isinstance(rows, list) or not rows:
        raise RuntimeError("Resposta vazia do InfoDengue para Teresina (2211001).")

    # Ordenar cronologicamente por SE (crescente)
    rows.sort(key=lambda r: int(r.get("SE", 0)))

    first_date = ms_to_iso_date(rows[0]["data_iniSE"])
    last_date = ms_to_iso_date(rows[-1]["data_iniSE"])

    rain_by_week: dict[str, dict[str, float | None]] = {}
    climatologia_mensal: list[dict[str, Any]] = []
    extremos_clima: dict[str, Any] = {}
    try:
        rain_by_week, climatologia_mensal, extremos_clima = fetch_open_meteo_climate(
            first_date, last_date
        )
    except Exception as exc:
        print(f"[CLIMA] Aviso ao buscar Open-Meteo histórico: {exc}")

    current_weather = fetch_current_weather()

    weeks = []
    by_year: dict[int, dict[str, Any]] = {}
    for r in rows:
        se = int(r["SE"])
        ano = se // 100
        semana = se % 100
        data_ini = ms_to_iso_date(r["data_iniSE"])
        om = rain_by_week.get(data_ini, {})
        nivel = safe_int(r.get("nivel")) or 1
        casos = safe_int(r.get("casos"))
        casos_est = safe_float(r.get("casos_est")) or float(casos)

        week_obj = {
            "se": se,
            "ano": ano,
            "semana": semana,
            "label": f"SE {semana:02d}/{str(ano)[2:]}",
            "data_ini": data_ini,
            "casos": casos,
            "casos_est": round(casos_est, 1),
            "casos_est_min": safe_int(r.get("casos_est_min")),
            "casos_est_max": safe_int(r.get("casos_est_max")),
            "incidencia_100k": safe_float(r.get("p_inc100k")),
            "rt": safe_float(r.get("Rt")),
            "p_rt1": safe_float(r.get("p_rt1")),
            "nivel": nivel,
            "nivel_label": NIVEL_LABELS.get(nivel, "Indefinido"),
            "receptivo": safe_int(r.get("receptivo")),
            "transmissao": safe_int(r.get("transmissao")),
            "temp_med": safe_float(r.get("tempmed")) or om.get("temp_med_om"),
            "temp_max": safe_float(r.get("tempmax")) or om.get("temp_max_om"),
            "umid_med": safe_float(r.get("umidmed")) or om.get("umid_med_om"),
            "chuva_mm": om.get("chuva_mm"),
            "versao_modelo": r.get("versao_modelo"),
        }
        weeks.append(week_obj)

        yr = by_year.setdefault(
            ano,
            {
                "ano": ano,
                "semanas": 0,
                "casos_notificados": 0,
                "casos_estimados": 0.0,
                "pico_se": se,
                "pico_casos": -1,
                "semanas_alerta_alto": 0,
                "chuva_total_mm": 0.0,
            },
        )
        yr["semanas"] += 1
        yr["casos_notificados"] += casos
        yr["casos_estimados"] += casos_est
        if casos_est > yr["pico_casos"]:
            yr["pico_casos"] = round(casos_est, 1)
            yr["pico_se"] = se
        if nivel >= 3:
            yr["semanas_alerta_alto"] += 1
        if om.get("chuva_mm") is not None:
            yr["chuva_total_mm"] = round(yr["chuva_total_mm"] + om["chuva_mm"], 1)

    resumo_anual = [
        {**v, "casos_estimados": round(v["casos_estimados"])}
        for v in sorted(by_year.values(), key=lambda x: x["ano"], reverse=True)
    ]

    latest = weeks[-1]
    prev = weeks[-2] if len(weeks) >= 2 else latest
    pop_ref = safe_int(rows[-1].get("pop")) or 866300

    # Correlação simples entre chuva defasada (2 semanas) e casos estimados
    pairs_rain = []
    for i in range(2, len(weeks)):
        rain_lag = weeks[i - 2].get("chuva_mm")
        casos_cur = weeks[i].get("casos_est")
        if rain_lag is not None and casos_cur is not None:
            pairs_rain.append((rain_lag, casos_cur))

    corr_chuva_lag2 = None
    if len(pairs_rain) >= 10:
        xs = [p[0] for p in pairs_rain]
        ys = [p[1] for p in pairs_rain]
        mx = sum(xs) / len(xs)
        my = sum(ys) / len(ys)
        num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
        den_x = sum((x - mx) ** 2 for x in xs) ** 0.5
        den_y = sum((y - my) ** 2 for y in ys) ** 0.5
        if den_x > 0 and den_y > 0:
            corr_chuva_lag2 = round(num / (den_x * den_y), 3)

    payload = {
        "source": "InfoDengue (Fiocruz / FGV — geocode 2211001) + Open-Meteo Clima",
        "source_urls": [
            f"https://info.dengue.mat.br/alerta/{TERESINA_IBGE}/dengue",
            url,
            "https://open-meteo.com/",
        ],
        "status": "real",
        "updated_at": utc_now_iso(),
        "municipio": {
            "ibge": TERESINA_IBGE,
            "nome": "Teresina",
            "uf": "PI",
            "populacao_ref": pop_ref,
        },
        "latest": latest,
        "previous": prev,
        "current_weather": current_weather,
        "climatologia_mensal": climatologia_mensal,
        "extremos_clima": extremos_clima,
        "correlacao_chuva_lag2sem": corr_chuva_lag2,
        "resumo_anual": resumo_anual,
        "semanas": weeks,
    }
    save_json(DATA_DIR / "infodengue_teresina.json", payload)

    update_manifest(
        "infodengue_teresina",
        {
            "title": "Monitor InfoDengue + Clima — Teresina (2211001)",
            "source": "InfoDengue (Fiocruz/FGV) + Open-Meteo",
            "status": "real",
            "records": len(weeks),
            "files": ["public/data/infodengue_teresina.json"],
            "notes": f"Série semanal real de {weeks[0]['label']} a {latest['label']} (nível atual: {latest['nivel_label']}).",
        },
    )
    print(
        f"[INFODENGUE] Concluído! {len(weeks)} semanas ({weeks[0]['label']} -> {latest['label']}) | "
        f"Última SE: {latest['casos_est']} casos est. | Nível {latest['nivel']} ({latest['nivel_label']})"
    )
    return payload


if __name__ == "__main__":
    run()
