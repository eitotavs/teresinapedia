import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import type { InfoDengueDataset } from "@/lib/types";

export const dynamic = "force-dynamic";

const LIVE_WEATHER_GRID_NOTE =
  "Modelo meteorológico regional (~9 km de resolução); a temperatura percebida na rua varia localmente conforme arborização e solo.";

const TERESINA_WEATHER_ZONES = [
  { zona: "Centro", bairro_ref: "Centro", lat: -5.0892, lon: -42.8116 },
  { zona: "Norte", bairro_ref: "Vila São Francisco", lat: -5.0325, lon: -42.825 },
  { zona: "Sul", bairro_ref: "Areias", lat: -5.158, lon: -42.796 },
  { zona: "Leste", bairro_ref: "Horto", lat: -5.063, lon: -42.771 },
  { zona: "Sudeste", bairro_ref: "Novo Horizonte", lat: -5.113, lon: -42.742 },
] as const;

const LAT_BATCH = TERESINA_WEATHER_ZONES.map((z) => z.lat).join(",");
const LON_BATCH = TERESINA_WEATHER_ZONES.map((z) => z.lon).join(",");

const TERESINA_OPEN_METEO_URL = `https://api.open-meteo.com/v1/forecast?latitude=${LAT_BATCH}&longitude=${LON_BATCH}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&timezone=America%2FFortaleza`;

export interface LiveWeatherZone {
  zona: string;
  bairro_ref: string;
  lat: number;
  lon: number;
  temperature_c: number | null;
  apparent_c: number | null;
  humidity_pct: number | null;
  wind_speed_kmh: number | null;
  condition_label: string;
}

export interface LiveWeatherPayload {
  live: boolean;
  fetched_at: string;
  temperature_c: number | null;
  apparent_c: number | null;
  humidity_pct: number | null;
  precipitation_mm: number | null;
  wind_speed_kmh: number | null;
  weather_code: number | null;
  weather_label: string;
  condition_label: string;
  source: string;
  grid_note: string;
  zones: LiveWeatherZone[];
}

function describeWeatherCode(code: number | null | undefined): string {
  if (code === null || code === undefined) return "Condição estável";
  if (code === 0) return "Céu limpo";
  if (code === 1) return "Predomínio de sol";
  if (code === 2) return "Parcialmente nublado";
  if (code === 3) return "Nublado";
  if (code === 45 || code === 48) return "Névoa";
  if (code >= 51 && code <= 57) return "Garoa";
  if (code >= 61 && code <= 65) return "Chuva";
  if (code === 66 || code === 67) return "Chuva intensa";
  if (code >= 80 && code <= 82) return "Pancadas de chuva";
  if (code >= 95 && code <= 99) return "Trovoada";
  return "Tempo variável";
}

function buildFallbackZones(
  temp: number | null,
  apparent: number | null,
  humidity: number | null,
  wind: number | null,
  conditionLabel: string
): LiveWeatherZone[] {
  return TERESINA_WEATHER_ZONES.map((z) => ({
    zona: z.zona,
    bairro_ref: z.bairro_ref,
    lat: z.lat,
    lon: z.lon,
    temperature_c: temp,
    apparent_c: apparent,
    humidity_pct: humidity,
    wind_speed_kmh: wind,
    condition_label: conditionLabel,
  }));
}

function readCachedFallback(): LiveWeatherPayload {
  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "data",
      "infodengue_teresina.json"
    );
    const dataset = JSON.parse(
      fs.readFileSync(filePath, "utf-8")
    ) as InfoDengueDataset;
    const cw = dataset.current_weather;

    const temperature = cw?.temperature_c ?? dataset.latest?.temp_med ?? null;
    const apparent = cw?.temperature_c ?? dataset.latest?.temp_med ?? null;
    const humidity = cw?.humidity_pct ?? dataset.latest?.umid_med ?? null;
    const precipitation = cw?.precipitation_mm ?? 0;
    const wind = cw?.wind_speed_kmh ?? null;
    const conditionLabel =
      (cw?.precipitation_mm ?? 0) > 0 ? "Chuva registrada" : "Snapshot local";

    return {
      live: false,
      fetched_at: cw?.time || dataset.updated_at || new Date().toISOString(),
      temperature_c: temperature,
      apparent_c: apparent,
      humidity_pct: humidity,
      precipitation_mm: precipitation,
      wind_speed_kmh: wind,
      weather_code: null,
      weather_label: conditionLabel,
      condition_label: conditionLabel,
      source: "Open-Meteo (snapshot local salvo)",
      grid_note: LIVE_WEATHER_GRID_NOTE,
      zones: buildFallbackZones(
        temperature,
        apparent,
        humidity,
        wind,
        "Snapshot municipal"
      ),
    };
  } catch {
    return {
      live: false,
      fetched_at: new Date().toISOString(),
      temperature_c: null,
      apparent_c: null,
      humidity_pct: null,
      precipitation_mm: null,
      wind_speed_kmh: null,
      weather_code: null,
      weather_label: "Indisponível offline",
      condition_label: "Indisponível offline",
      source: "Open-Meteo (offline)",
      grid_note: LIVE_WEATHER_GRID_NOTE,
      zones: buildFallbackZones(null, null, null, null, "Indisponível offline"),
    };
  }
}

interface OpenMeteoCurrentBlock {
  time?: string;
  temperature_2m?: number;
  apparent_temperature?: number;
  relative_humidity_2m?: number;
  precipitation?: number;
  wind_speed_10m?: number;
  weather_code?: number;
}

interface OpenMeteoCurrentResponse {
  current?: OpenMeteoCurrentBlock;
}

export async function GET() {
  try {
    const response = await fetch(TERESINA_OPEN_METEO_URL, {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(5500),
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const raw = (await response.json()) as
      | OpenMeteoCurrentResponse
      | OpenMeteoCurrentResponse[];
    const items: OpenMeteoCurrentResponse[] = Array.isArray(raw) ? raw : [raw];
    const primary = items[0]?.current;

    if (!primary || typeof primary.temperature_2m !== "number") {
      throw new Error("Open-Meteo current payload incomplete");
    }

    const weatherCode =
      typeof primary.weather_code === "number" ? primary.weather_code : null;
    const primaryCondition = describeWeatherCode(weatherCode);

    const zones: LiveWeatherZone[] = TERESINA_WEATHER_ZONES.map((zoneMeta, i) => {
      const current = items[i]?.current ?? (items.length === 1 ? primary : undefined);
      const zTemp =
        typeof current?.temperature_2m === "number"
          ? current.temperature_2m
          : null;
      const zApparent =
        typeof current?.apparent_temperature === "number"
          ? current.apparent_temperature
          : zTemp;
      const zHumidity =
        typeof current?.relative_humidity_2m === "number"
          ? current.relative_humidity_2m
          : null;
      const zWind =
        typeof current?.wind_speed_10m === "number"
          ? current.wind_speed_10m
          : null;
      const zCode =
        typeof current?.weather_code === "number" ? current.weather_code : null;

      return {
        zona: zoneMeta.zona,
        bairro_ref: zoneMeta.bairro_ref,
        lat: zoneMeta.lat,
        lon: zoneMeta.lon,
        temperature_c: zTemp,
        apparent_c: zApparent,
        humidity_pct: zHumidity,
        wind_speed_kmh: zWind,
        condition_label: describeWeatherCode(zCode),
      };
    });

    const payload: LiveWeatherPayload = {
      live: true,
      fetched_at: primary.time || new Date().toISOString(),
      temperature_c: primary.temperature_2m,
      apparent_c:
        typeof primary.apparent_temperature === "number"
          ? primary.apparent_temperature
          : primary.temperature_2m,
      humidity_pct:
        typeof primary.relative_humidity_2m === "number"
          ? primary.relative_humidity_2m
          : null,
      precipitation_mm:
        typeof primary.precipitation === "number" ? primary.precipitation : 0,
      wind_speed_kmh:
        typeof primary.wind_speed_10m === "number"
          ? primary.wind_speed_10m
          : null,
      weather_code: weatherCode,
      weather_label: primaryCondition,
      condition_label: primaryCondition,
      source: "Open-Meteo (Teresina-PI · 5 zonas · tempo real)",
      grid_note: LIVE_WEATHER_GRID_NOTE,
      zones,
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300",
      },
    });
  } catch {
    const fallback = readCachedFallback();
    return NextResponse.json(fallback, {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
  }
}
