"use client";

import { useEffect, useState } from "react";
import { CloudRain, CloudSun, Sun, Thermometer } from "lucide-react";
import { formatDateBR } from "@/lib/format";

interface LiveWeatherResponse {
  live: boolean;
  fetched_at?: string;
  temperature_c: number | null;
  apparent_c?: number | null;
  weather_code?: number | null;
  weather_label?: string;
  condition_label?: string;
  source?: string;
}

const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

function WeatherGlyph({ code }: { code: number | null | undefined }) {
  if (code === null || code === undefined) {
    return <Thermometer className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />;
  }
  if (code === 0 || code === 1) {
    return <Sun className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />;
  }
  if (code >= 51) {
    return <CloudRain className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />;
  }
  return <CloudSun className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />;
}

export function LiveWeatherPill() {
  const [data, setData] = useState<LiveWeatherResponse | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;

    const loadWeather = async () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const res = await fetch("/api/live-weather", {
          signal: request.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Open-Meteo: HTTP ${res.status}`);
        const json = (await res.json()) as LiveWeatherResponse;
        if (active && !request.signal.aborted) {
          setData(json);
        }
      } catch {
        if (active && !request.signal.aborted) setData(null);
      } finally {
        if (active && !request.signal.aborted) {
          setLoaded(true);
        }
      }
    };

    void loadWeather();
    const timer = window.setInterval(() => {
      void loadWeather();
    }, REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      controller?.abort();
      window.clearInterval(timer);
    };
  }, []);

  const isLive = Boolean(data?.live);
  const temp = data?.temperature_c;
  const hasTemperature = typeof temp === "number" && Number.isFinite(temp);
  const tempLabel =
    hasTemperature
      ? `${Math.round(temp)}°C`
      : loaded
      ? "Clima"
      : "--°C";

  const condition = data?.condition_label || data?.weather_label || "Clima em Teresina";
  const statusLabel = isLive
    ? "Ao vivo"
    : hasTemperature
      ? data?.fetched_at ? `Registro de ${formatDateBR(data.fetched_at)}` : "Registro local"
      : loaded ? "Indisponível" : "Consultando";
  const tooltip =
    hasTemperature
      ? `Clima em Teresina · ${temp.toFixed(1).replace(".", ",")}°C · ${condition} · ${statusLabel}`
      : `Clima em Teresina · ${statusLabel}`;

  return (
    <span
      title={tooltip}
      className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)]"
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            isLive ? "bg-emerald-500" : "bg-[var(--accent)]"
          }`}
        />
      </span>

      <WeatherGlyph code={data?.weather_code} />

      <span className="font-mono-hud whitespace-nowrap text-[11.5px] font-semibold text-[var(--ink)]">
        {tempLabel}
        <span className="mx-1 text-[var(--ink-muted)]" aria-hidden="true">
          ·
        </span>
        <span className="font-medium text-[var(--ink-muted)]">{statusLabel}</span>
      </span>
    </span>
  );
}
