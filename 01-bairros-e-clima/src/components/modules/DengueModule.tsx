"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Download,
  Info,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import type {
  IbgeCensoDataset,
  InfoDengueDataset,
  TeresinaGeoDataset,
} from "@/lib/types";
import type {
  LiveWeatherPayload,
  LiveWeatherZone,
} from "@/app/api/live-weather/route";
import {
  formatDateBR,
  formatDateTimeBR,
  formatDecimal,
  formatInt,
  formatPct,
} from "@/lib/format";
import { exportElementAsPng } from "@/lib/export";
import { ModuleTabs } from "@/components/layout/ModuleTabs";
import { CornerCard } from "@/components/ui/CornerCard";
import { KpiCard } from "@/components/ui/KpiCard";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { ShareToolbar } from "@/components/ui/ShareToolbar";
import { InsightsBox } from "@/components/ui/InsightsBox";
import { MethodologyBox } from "@/components/ui/MethodologyBox";
import { ExportActions } from "@/components/ui/ExportActions";
import { DetailDrawer } from "@/components/ui/DetailDrawer";
import { LoadingState } from "@/components/ui/LoadingState";
import { MetricIcon } from "@/components/ui/MetricIcons";
import { MetricExplainTrigger } from "@/components/ui/MetricExplainModal";
import { ClimaArt } from "@/components/ui/HeroArts";
import { DengueTimeSeries } from "@/components/viz/DengueTimeSeries";
import { BroBroChart } from "@/components/viz/BroBroChart";
import { TeresinaChoropleth } from "@/components/viz/TeresinaChoropleth";

const LIVE_REFRESH_MS = 10 * 60 * 1000;

const DEFAULT_GRID_NOTE =
  "Modelo meteorológico regional (~9 km de resolução); a temperatura percebida na rua varia localmente conforme arborização e solo.";

const DEFAULT_ZONES = [
  { zona: "Centro", bairro_ref: "Centro", lat: -5.0892, lon: -42.8116 },
  { zona: "Norte", bairro_ref: "Vila São Francisco", lat: -5.0325, lon: -42.825 },
  { zona: "Sul", bairro_ref: "Areias", lat: -5.158, lon: -42.796 },
  { zona: "Leste", bairro_ref: "Horto", lat: -5.063, lon: -42.771 },
  { zona: "Sudeste", bairro_ref: "Novo Horizonte", lat: -5.113, lon: -42.742 },
] as const;

const NIVEL_STYLE: Record<
  number,
  { badge: string; dot: string; title: string; advice: string }
> = {
  1: {
    badge:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    title: "Nível 1 · Verde (Baixo risco)",
    advice:
      "Transmissão baixa na última semana analisada. Manter eliminação semanal de água parada segue essencial na transição para o período chuvoso.",
  },
  2: {
    badge:
      "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    title: "Nível 2 · Amarelo (Atenção)",
    advice:
      "Condições climáticas favoráveis ou elevação inicial de notificações. Momento decisivo para prevenção nos quintais e caixas d'água.",
  },
  3: {
    badge:
      "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300",
    dot: "bg-orange-500",
    title: "Nível 3 · Laranja (Transmissão sustentada)",
    advice:
      "Transmissão sustentada detectada pelo InfoDengue. Atenção redobrada a sintomas como febre alta, dor atrás dos olhos e manchas na pele.",
  },
  4: {
    badge:
      "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
    title: "Nível 4 · Vermelho (Alta incidência)",
    advice:
      "Incidência elevada de dengue em Teresina. Procure uma UBS em caso de febre e evite automedicação.",
  },
};

export function DengueModule() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<InfoDengueDataset | null>(null);
  const [censo, setCenso] = useState<IbgeCensoDataset | null>(null);
  const [geo, setGeo] = useState<TeresinaGeoDataset | null>(null);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherPayload | null>(
    null
  );
  const [refreshingLive, setRefreshingLive] = useState(false);
  const [showZones, setShowZones] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportingBulletin, setExportingBulletin] = useState(false);

  const anoParam = searchParams.get("ano") || "todos";
  const showRain = searchParams.get("chuva") !== "0";
  const rawAba = searchParams.get("aba") || "brobro";
  const aba = rawAba === "anual" ? "serie" : rawAba;
  const fichaSe = searchParams.get("ficha");

  const pageRef = useRef<HTMLDivElement>(null);
  const broRef = useRef<HTMLDivElement>(null);
  const thermalRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const bulletinRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const fetchLiveWeather = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshingLive(true);
    try {
      const res = await fetch("/api/live-weather", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as LiveWeatherPayload;
        setLiveWeather(json);
      }
    } catch {
      // fallback already handled by cached dataset
    } finally {
      if (showSpinner) setRefreshingLive(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/data/infodengue_teresina.json").then((r) => {
        if (!r.ok) throw new Error("infodengue_teresina.json não encontrado");
        return r.json() as Promise<InfoDengueDataset>;
      }),
      fetch("/data/ibge_censo_2022.json")
        .then((r) => (r.ok ? (r.json() as Promise<IbgeCensoDataset>) : null))
        .catch(() => null),
      fetch("/data/teresina_geo.json")
        .then((r) => (r.ok ? (r.json() as Promise<TeresinaGeoDataset>) : null))
        .catch(() => null),
      fetch("/api/live-weather")
        .then((r) => (r.ok ? (r.json() as Promise<LiveWeatherPayload>) : null))
        .catch(() => null),
    ])
      .then(([dJson, cJson, gJson, liveJson]) => {
        if (!active) return;
        setData(dJson);
        setCenso(cJson);
        setGeo(gJson);
        if (liveJson) setLiveWeather(liveJson);
      })
      .catch((e) => {
        if (active) setError(String(e));
      });

    const interval = window.setInterval(() => {
      if (active) void fetchLiveWeather(false);
    }, LIVE_REFRESH_MS);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [fetchLiveWeather]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === null || v === "" || (k === "ano" && v === "todos")) {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `/clima?${qs}` : "/clima", { scroll: false });
    },
    [router, searchParams]
  );

  const filteredWeeks = useMemo(() => {
    if (!data) return [];
    if (anoParam === "todos") return data.semanas;
    const yr = Number(anoParam);
    return data.semanas.filter((w) => w.ano === yr);
  }, [data, anoParam]);

  const activeWeekFicha = useMemo(() => {
    if (!data || !fichaSe) return null;
    return data.semanas.find((w) => String(w.se) === fichaSe) ?? null;
  }, [data, fichaSe]);

  const leastArborized = useMemo(() => {
    if (!censo) return [];
    return [...censo.bairros]
      .filter(
        (b) =>
          typeof b.arborizacao_pct === "number" && b.domicilios_entorno >= 300
      )
      .sort((a, b) => (a.arborizacao_pct ?? 100) - (b.arborizacao_pct ?? 100))
      .slice(0, 6);
  }, [censo]);

  const csvRows = useMemo(
    () =>
      filteredWeeks.map((w) => ({
        semana_epidemiologica: w.se,
        rotulo: w.label,
        data_inicio: w.data_ini,
        casos_notificados: w.casos,
        casos_estimados: w.casos_est,
        incidencia_100k: w.incidencia_100k,
        rt: w.rt,
        nivel_alerta: w.nivel,
        nivel_descricao: w.nivel_label,
        chuva_mm: w.chuva_mm,
        temp_media_c: w.temp_med,
        umidade_media_pct: w.umid_med,
      })),
    [filteredWeeks]
  );

  if (error) {
    return (
      <CornerCard className="p-6 text-sm text-rose-600 dark:text-rose-300">
        Erro ao carregar dados de Clima &amp; Dengue: {error}. Execute{" "}
        <code className="font-mono text-[var(--accent-ink)]">
          python pipelines/sync_all.py
        </code>
        .
      </CornerCard>
    );
  }

  if (!data) {
    return (
      <LoadingState message="Carregando clima ao vivo, climatologia do B-R-O Bró e série epidemiológica do InfoDengue…" />
    );
  }

  const latest = data.latest;
  const nivelInfo = NIVEL_STYLE[latest.nivel] ?? NIVEL_STYLE[1];
  const yearsAvailable = [...data.resumo_anual]
    .map((r) => String(r.ano))
    .sort((a, b) => Number(b) - Number(a));
  const extremes = data.extremos_clima;
  const months = data.climatologia_mensal ?? [];

  const liveTemp =
    liveWeather?.temperature_c ??
    data.current_weather?.temperature_c ??
    latest.temp_med;
  const liveApparent = liveWeather?.apparent_c ?? liveTemp;
  const liveHumidity =
    liveWeather?.humidity_pct ??
    data.current_weather?.humidity_pct ??
    latest.umid_med;
  const liveWind =
    liveWeather?.wind_speed_kmh ?? data.current_weather?.wind_speed_kmh ?? null;
  const livePrecip =
    liveWeather?.precipitation_mm ??
    data.current_weather?.precipitation_mm ??
    0;
  const isLive = Boolean(liveWeather?.live);
  const liveUpdatedAt =
    liveWeather?.fetched_at ?? data.current_weather?.time ?? data.updated_at;
  const liveCondition =
    liveWeather?.condition_label ?? liveWeather?.weather_label ?? "Teresina-PI";
  const gridNote = liveWeather?.grid_note ?? DEFAULT_GRID_NOTE;
  const zoneReadings: LiveWeatherZone[] =
    liveWeather?.zones && liveWeather.zones.length > 0
      ? liveWeather.zones
      : DEFAULT_ZONES.map((z) => ({
          zona: z.zona,
          bairro_ref: z.bairro_ref,
          lat: z.lat,
          lon: z.lon,
          temperature_c: liveTemp,
          apparent_c: liveApparent,
          humidity_pct: liveHumidity,
          wind_speed_kmh: liveWind,
          condition_label: isLive ? liveCondition : "Snapshot municipal",
        }));
  const maxZoneTemp = zoneReadings.reduce<number | null>((acc, z) => {
    if (z.temperature_c === null) return acc;
    return acc === null || z.temperature_c > acc ? z.temperature_c : acc;
  }, null);
  const minZoneTemp = zoneReadings.reduce<number | null>((acc, z) => {
    if (z.temperature_c === null) return acc;
    return acc === null || z.temperature_c < acc ? z.temperature_c : acc;
  }, null);
  const hasZoneSpread =
    maxZoneTemp !== null &&
    minZoneTemp !== null &&
    maxZoneTemp - minZoneTemp >= 0.2;

  // Concise 3-bullet summary
  const insightsBullets: React.ReactNode[] = [
    extremes?.dia_mais_quente?.date ? (
      <>
        No recorte histórico Open-Meteo (2023–2026), o dia mais quente em
        Teresina atingiu{" "}
        <span className="hl-mark">
          {formatDecimal(extremes.dia_mais_quente.temp_max, 1)}°C
        </span>{" "}
        em {formatDateBR(extremes.dia_mais_quente.date)}, somando{" "}
        <span className="hl-mark">
          {formatInt(extremes.total_dias_acima_36)} dias ≥ 36°C
        </span>{" "}
        com pico no B-R-O Bró (setembro a dezembro).
      </>
    ) : (
      <>
        Durante o <strong>B-R-O Bró</strong> (setembro a dezembro), setembro e
        outubro superam <span className="hl-mark">38°C de máxima média</span>,
        ampliando o desconforto nos bairros com baixa cobertura arbórea.
      </>
    ),
    <>
      Na semana epidemiológica <strong>{latest.label}</strong>, Teresina está em{" "}
      <span className="hl-mark">{latest.nivel_label}</span> para dengue, com{" "}
      <span className="hl-mark">
        {formatInt(latest.casos_est)} casos estimados
      </span>{" "}
      e <span className="hl-mark">Rt = {formatDecimal(latest.rt, 2)}</span>.
    </>,
    data.correlacao_chuva_lag2sem !== null ? (
      <>
        A correlação entre chuva acumulada (defasada em 2 semanas) e casos de
        dengue é{" "}
        <span className="hl-mark">
          r = {formatDecimal(data.correlacao_chuva_lag2sem, 2)}
        </span>
        , refletindo como o período chuvoso (Jan–Abr) impulsiona o ciclo do
        mosquito.
      </>
    ) : (
      <>
        As chuvas concentram-se entre janeiro e abril, criando janela de
        atenção epidemiológica que antecede o semestre seco.
      </>
    ),
  ];

  return (
    <div ref={pageRef} className="space-y-5">
      {/* Cabeçalho editorial com arte SVG temática à direita */}
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 flex-1 space-y-2">
          <SourceBadge
            source="Open-Meteo Tempo Real (5 Zonas) & Histórico · InfoDengue (2211001)"
            updatedAt={data.updated_at}
            status={data.status}
          />
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            Clima, B-R-O Bró e Dengue em Teresina
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
            Leitura ao vivo nas 5 zonas, climatologia do calor extremo e
            vigilância semanal de dengue cruzados com a arborização dos bairros.
          </p>
          <div className="pt-1">
            <ShareToolbar
              captureRef={pageRef}
              filename={`teresinapedia-clima-dengue-${anoParam}.png`}
              watermarkSource="Open-Meteo + InfoDengue (2211001)"
            />
          </div>
        </div>

        <ClimaArt className="hidden h-auto w-[34%] max-w-[400px] shrink-0 md:block" />
      </div>

      {/* Barra compacta de Telemetria ao Vivo + 5 Zonas de Teresina */}
      <CornerCard className="p-4 sm:px-5 sm:py-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Teresina agora */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                <MetricIcon name="clima" className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-semibold text-[var(--ink)]">
                    Teresina agora
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-ink)]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isLive ? "bg-emerald-500" : "bg-[var(--ink-muted)]"
                      }`}
                    />
                    {liveCondition}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {isLive ? "Ao vivo · Open-Meteo" : "Snapshot local · Open-Meteo"} ·{" "}
                  {formatDateTimeBR(liveUpdatedAt)}
                </div>
              </div>
            </div>

            <div className="flex items-baseline gap-2 border-l border-[var(--border)] pl-4">
              <span className="font-display tabular-nums text-3xl font-bold tracking-tight text-[var(--ink)]">
                {formatDecimal(liveTemp, 1)}°C
              </span>
              <span className="text-xs text-[var(--ink-secondary)]">
                Sens.{" "}
                <strong className="tabular-nums font-semibold text-[var(--ink)]">
                  {formatDecimal(liveApparent, 1)}°C
                </strong>
              </span>
            </div>
          </div>

          {/* Métricas compactas + ações */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[var(--ink-secondary)]">
                Umid.{" "}
                <strong className="tabular-nums font-semibold text-[var(--ink)]">
                  {liveHumidity !== null ? `${formatInt(liveHumidity)}%` : "—"}
                </strong>
              </span>
              <span className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[var(--ink-secondary)]">
                Vento{" "}
                <strong className="tabular-nums font-semibold text-[var(--ink)]">
                  {liveWind !== null
                    ? `${formatDecimal(liveWind, 0)} km/h`
                    : "—"}
                </strong>
              </span>
              <span className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[var(--ink-secondary)]">
                Chuva{" "}
                <strong className="tabular-nums font-semibold text-[var(--ink)]">
                  {formatDecimal(livePrecip, 1)} mm
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowZones((prev) => !prev)}
                aria-expanded={showZones}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              >
                <span>5 Zonas</span>
                {showZones ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void fetchLiveWeather(true)}
                disabled={refreshingLive}
                aria-label="Atualizar telemetria climática"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${refreshingLive ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">Atualizar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Chips das 5 Zonas de Teresina */}
        {showZones && (
          <div className="mt-3 border-t border-[var(--border)] pt-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {zoneReadings.map((z) => {
                const isWarmest =
                  hasZoneSpread &&
                  z.temperature_c !== null &&
                  maxZoneTemp !== null &&
                  z.temperature_c === maxZoneTemp;
                return (
                  <div
                    key={z.zona}
                    className={`rounded-xl border px-3 py-2 transition-colors ${
                      isWarmest
                        ? "border-orange-500/35 bg-orange-500/[0.04]"
                        : "border-[var(--border)] bg-[var(--surface-elevated)]"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1.5">
                      <span className="truncate text-xs font-semibold text-[var(--ink)]">
                        {z.zona}
                      </span>
                      <span
                        className={`font-display tabular-nums text-sm font-bold ${
                          isWarmest
                            ? "text-orange-600 dark:text-orange-400"
                            : "text-[var(--ink)]"
                        }`}
                      >
                        {z.temperature_c !== null
                          ? `${formatDecimal(z.temperature_c, 1)}°C`
                          : "—"}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px] text-[var(--ink-muted)]">
                      <span className="truncate">{z.bairro_ref}</span>
                      <span className="shrink-0 tabular-nums">
                        {z.humidity_pct !== null
                          ? `${formatInt(z.humidity_pct)}%`
                          : "—"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] text-[var(--ink-muted)]">
              <p className="flex items-start gap-1.5 leading-snug">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />
                <span>{gridNote}</span>
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/bairros?metrica=arborizacao_5plus_pct"
                  className="inline-flex items-center gap-1 font-medium text-[var(--accent-ink)] hover:underline"
                >
                  <span>Ver arborização por bairro (IBGE)</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
                <MetricExplainTrigger
                  metricId="tempo_real"
                  label="Como é medido?"
                  compact
                />
              </div>
            </div>
          </div>
        )}
      </CornerCard>

      {/* 5 Abas simplificadas — imediatamente acima da dobra */}
      <ModuleTabs
        activeTab={aba}
        onChange={(nextAba) => updateParams({ aba: nextAba })}
        tabs={[
          { id: "brobro", label: "Clima & B-R-O Bró" },
          { id: "termico", label: "Mapa Térmico (Landsat)" },
          { id: "serie", label: "Monitor da Dengue" },
          { id: "boletim", label: "Boletim Semanal" },
          { id: "tabela", label: "Tabela Completa", count: filteredWeeks.length },
        ]}
      />

      {/* ABA 2: MAPA TÉRMICO REAL POR SATÉLITE LANDSAT 9 (122 BAIRROS) */}
      {aba === "termico" && censo && geo && (
        <div className="grid gap-5 lg:grid-cols-12">
          <CornerCard largeCorner className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-8">
            <div ref={thermalRef}>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                    <MetricIcon name="calor" className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[var(--ink)]">
                      Mapa Térmico Real por Satélite — B-R-O Bró
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Temperatura de superfície (solo/asfalto/telhado) · Landsat 9 (10/09/2025, 0% nuvem, ~10h15 local)
                    </p>
                  </div>
                </div>
                <ExportActions
                  targetRef={thermalRef}
                  pngFilename="mapa-termico-landsat9-teresina.png"
                  csvFilename="calor-superficie-landsat9-teresina.csv"
                  csvRows={censo.bairros
                    .filter((b) => b.temp_superficie_c != null)
                    .sort(
                      (a, b) =>
                        (b.temp_superficie_c ?? 0) - (a.temp_superficie_c ?? 0)
                    )
                    .map((b) => ({
                      bairro: b.nome,
                      zona: b.zona,
                      temp_superficie_mediana_c: b.temp_superficie_c,
                      temp_superficie_p90_c: b.temp_superficie_p90_c ?? "",
                      delta_vs_mediana_teresina_c: b.delta_ilha_calor_c ?? "",
                      arborizacao_pct: b.arborizacao_pct,
                    }))}
                  watermarkSource="NASA/USGS Landsat 9 C2L2 (10/09/2025)"
                />
              </div>

              <TeresinaChoropleth
                geo={geo}
                bairros={censo.bairros}
                metricKey="temp_superficie_c"
                metricLabel="Calor de superfície (Landsat 9)"
                selectedZona="Todas"
                selectedBairroId={null}
                onSelectBairro={(b) =>
                  router.push(`/bairros?ficha=${b.id}&metrica=temp_superficie_c`)
                }
              />
            </div>

            <MetricExplainTrigger
              metricId="temp_superficie_c"
              label="Como essa métrica de satélite é feita?"
            />
          </CornerCard>

          <CornerCard className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                  Bairros mais quentes no chão
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Mediana de Teresina: {formatDecimal(censo.municipio.temp_superficie_c, 1)}°C
                </p>
                <div className="mt-3 space-y-2">
                  {[...censo.bairros]
                    .filter((b) => b.temp_superficie_c != null)
                    .sort(
                      (a, b) =>
                        (b.temp_superficie_c ?? 0) - (a.temp_superficie_c ?? 0)
                    )
                    .slice(0, 5)
                    .map((b) => (
                      <Link
                        key={b.id}
                        href={`/bairros?ficha=${b.id}&metrica=temp_superficie_c`}
                        className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs transition-colors hover:border-[var(--accent)]"
                      >
                        <span className="truncate font-medium text-[var(--ink)]">
                          {b.nome}{" "}
                          <span className="text-[var(--ink-muted)]">({b.zona})</span>
                        </span>
                        <strong className="tabular-nums font-mono text-rose-500">
                          {formatDecimal(b.temp_superficie_c, 1)}°C
                        </strong>
                      </Link>
                    ))}
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-4">
                <h4 className="font-display text-sm font-semibold text-[var(--ink)]">
                  Bairros mais amenos (áreas verdes / rios)
                </h4>
                <div className="mt-2.5 space-y-2">
                  {[...censo.bairros]
                    .filter((b) => b.temp_superficie_c != null)
                    .sort(
                      (a, b) =>
                        (a.temp_superficie_c ?? 99) - (b.temp_superficie_c ?? 99)
                    )
                    .slice(0, 5)
                    .map((b) => (
                      <Link
                        key={b.id}
                        href={`/bairros?ficha=${b.id}&metrica=temp_superficie_c`}
                        className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs transition-colors hover:border-[var(--accent)]"
                      >
                        <span className="truncate font-medium text-[var(--ink)]">
                          {b.nome}{" "}
                          <span className="text-[var(--ink-muted)]">({b.zona})</span>
                        </span>
                        <strong className="tabular-nums font-mono text-[var(--accent-ink)]">
                          {formatDecimal(b.temp_superficie_c, 1)}°C
                        </strong>
                      </Link>
                    ))}
                </div>
              </div>
            </div>

            <Link
              href="/bairros?metrica=temp_superficie_c&aba=mapa"
              className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <span>Abrir no Raio-X dos Bairros</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CornerCard>
        </div>
      )}

      {/* ABA 1: CLIMA & B-R-O BRÓ + DÉFICIT DE SOMBRA */}
      {aba === "brobro" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <CornerCard largeCorner className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-8">
            <div ref={broRef}>
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                    <MetricIcon name="calor" className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[var(--ink)]">
                      O ano climático de Teresina: Chuvas vs. B-R-O Bró
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Climatologia mensal real Open-Meteo (2023–2026)
                    </p>
                  </div>
                </div>
                <ExportActions
                  targetRef={broRef}
                  pngFilename="teresina-climatologia-brobro.png"
                  csvFilename="teresina-climatologia-mensal.csv"
                  csvRows={months.map((m) => ({
                    mes: m.label,
                    periodo_bro_bro: m.is_bro_bro ? "Sim" : "Não",
                    temp_max_media_c: m.temp_max_media,
                    temp_media_c: m.temp_media,
                    dias_acima_36_ano: m.dias_acima_36_ano,
                    dias_acima_38_ano: m.dias_acima_38_ano,
                    chuva_media_mm: m.chuva_media_mm,
                    umidade_media_pct: m.umid_media,
                  }))}
                  watermarkSource="Open-Meteo (Teresina-PI)"
                />
              </div>

              <BroBroChart months={months} />

              <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                  Máxima média (°C) — destaque Set–Dez (B-R-O Bró)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent)]" />
                  Chuva média mensal (mm)
                </span>
              </div>
            </div>

            <MetricExplainTrigger
              metricId="bro_bro"
              label="Como essa métrica é feita?"
            />
          </CornerCard>

          <CornerCard className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
            <div>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                  <MetricIcon name="sombra" className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                    Onde falta mais sombra no B-R-O Bró
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    Censo 2022 · Bairros com 300+ domicílios
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Média de arborização de quadra em Teresina:{" "}
                <strong className="font-semibold text-[var(--ink)]">
                  {formatPct(censo?.municipio.arborizacao_pct, 1)}
                </strong>
                . Estes bairros ficam bem abaixo:
              </p>

              <div className="mt-4 space-y-2">
                {leastArborized.map((b) => (
                  <Link
                    key={b.id}
                    href={`/bairros?ficha=${b.id}&metrica=arborizacao_pct`}
                    className="group flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2.5 transition-colors hover:border-[var(--accent)]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[var(--ink)] group-hover:text-[var(--accent-ink)]">
                        {b.nome}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        Zona {b.zona} · {formatInt(b.populacao)} hab.
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="tabular-nums font-mono text-sm font-semibold text-orange-600 dark:text-orange-400">
                        {formatPct(b.arborizacao_pct, 1)}
                      </div>
                      <div className="text-[10px] text-[var(--ink-muted)]">
                        com árvores
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              <Link
                href="/bairros?aba=analises"
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                <span>Ver análise de déficit de sombra</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <MetricExplainTrigger
              metricId="deficit_sombra"
              label="Como essa métrica é feita?"
            />
          </CornerCard>
        </div>
      )}

      {/* ABA 2: MONITOR DA DENGUE (com pills minimalistas + comparativo anual integrado) */}
      {aba === "serie" && (
        <div className="space-y-5">
          {/* Alerta atual enxuto */}
          <CornerCard className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${nivelInfo.badge}`}
              >
                <span className={`h-2 w-2 rounded-full ${nivelInfo.dot}`} />
                <span>{nivelInfo.title}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs text-[var(--ink-muted)]">
                  Última semana disponível: {latest.label} · início em{" "}
                  <time dateTime={latest.data_ini}>{formatDateBR(latest.data_ini)}</time>
                </span>
                <MetricExplainTrigger
                  metricId="dengue_rt"
                  label="Como o Rt é calculado?"
                  compact
                />
              </div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {nivelInfo.advice}
            </p>
          </CornerCard>

          {/* Gráfico principal em estilo minimalista (linha azul cirúrgica + pills de período) */}
          <CornerCard className="p-5 sm:p-6">
            <div ref={chartRef}>
              <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                    <MetricIcon name="dengue" className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[var(--ink)]">
                      Casos estimados de dengue em Teresina
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {filteredWeeks.length} semanas epidemiológicas · clique em
                      um ponto para abrir a ficha
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Pills de período limpos (Todos | 2026 | 2025 | 2024 | 2023) */}
                  <div
                    role="group"
                    aria-label="Filtrar período"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => updateParams({ ano: "todos" })}
                      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        anoParam === "todos"
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                      }`}
                    >
                      Todos
                    </button>
                    {yearsAvailable.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => updateParams({ ano: yr })}
                        className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                          anoParam === yr
                            ? "bg-[var(--accent)] text-white"
                            : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>

                  {/* Toggle chuva */}
                  <button
                    type="button"
                    onClick={() => updateParams({ chuva: showRain ? "0" : "1" })}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      showRain
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                        : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <MetricIcon name="chuva" className="h-3.5 w-3.5" />
                    <span>{showRain ? "Chuva visível" : "Mostrar chuva"}</span>
                  </button>

                  <ExportActions
                    targetRef={chartRef}
                    pngFilename={`serie-dengue-teresina-${anoParam}.png`}
                    csvFilename={`infodengue-teresina-${anoParam}.csv`}
                    csvRows={csvRows}
                    watermarkSource="InfoDengue + Open-Meteo"
                  />
                </div>
              </div>

              <DengueTimeSeries
                weeks={filteredWeeks}
                showRain={showRain}
                onSelectWeek={(w) => updateParams({ ficha: String(w.se) })}
              />
            </div>

            <MetricExplainTrigger
              metricId="dengue_nowcast"
              label="Como essa métrica é feita?"
            />
          </CornerCard>

          {/* Comparativo Anual integrado de forma calma */}
          <CornerCard className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                Comparativo anual (2023–2026)
              </h3>
              <span className="text-xs text-[var(--ink-muted)]">
                Clique em um ano para filtrar a curva acima
              </span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {data.resumo_anual.map((yr) => {
                const isSelected = anoParam === String(yr.ano);
                return (
                  <button
                    key={yr.ano}
                    type="button"
                    onClick={() =>
                      updateParams({
                        ano: isSelected ? "todos" : String(yr.ano),
                      })
                    }
                    className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-bold text-[var(--ink)]">
                        {yr.ano}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {yr.semanas} sem.
                      </span>
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--ink-secondary)]">
                          Estimados
                        </span>
                        <strong className="tabular-nums font-semibold text-[var(--accent-ink)]">
                          {formatInt(yr.casos_estimados)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--ink-secondary)]">
                          Pico semanal
                        </span>
                        <span className="tabular-nums text-[var(--ink)]">
                          {formatInt(yr.pico_casos)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--ink-secondary)]">
                          Alerta alto
                        </span>
                        <span className="tabular-nums text-[var(--ink)]">
                          {yr.semanas_alerta_alto} sem.
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--ink-secondary)]">
                          Chuva total
                        </span>
                        <span className="tabular-nums text-[var(--ink)]">
                          {formatInt(yr.chuva_total_mm)} mm
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </CornerCard>
        </div>
      )}

      {/* ABA 3: BOLETIM SEMANAL */}
      {aba === "boletim" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex justify-center lg:col-span-7">
            <div
              ref={bulletinRef}
              className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--accent-ink)]">
                  Boletim Semanal · Clima &amp; Dengue em Teresina
                </span>
                <ShieldAlert className="h-4 w-4 text-[var(--accent)]" />
              </div>

              <h3 className="font-display mt-3 text-2xl font-bold text-[var(--ink)]">
                Semana {latest.label}
              </h3>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Início em {formatDateBR(latest.data_ini)} · InfoDengue 2211001
              </p>

              <div className="mt-4">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${nivelInfo.badge}`}
                >
                  <span className={`h-2 w-2 rounded-full ${nivelInfo.dot}`} />
                  {nivelInfo.title}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Estimados
                  </div>
                  <div className="font-display tabular-nums mt-1 text-xl font-bold text-[var(--accent-ink)]">
                    {formatInt(latest.casos_est)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Rt Atual
                  </div>
                  <div className="font-display tabular-nums mt-1 text-xl font-bold text-[var(--ink)]">
                    {formatDecimal(latest.rt, 2)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Incid./100k
                  </div>
                  <div className="font-display tabular-nums mt-1 text-xl font-bold text-[var(--ink)]">
                    {formatDecimal(latest.incidencia_100k, 1)}
                  </div>
                </div>
              </div>

              <p className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {nivelInfo.advice}
              </p>
            </div>
          </div>

          <CornerCard className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
            <div className="space-y-2.5">
              <h4 className="font-display text-lg font-semibold text-[var(--ink)]">
                Boletim pronto para compartilhar
              </h4>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                Exporte o cartão semanal oficial do InfoDengue em alta resolução
                no tema atual (claro ou escuro), com fonte e data à vista para
                WhatsApp e Instagram.
              </p>
            </div>

            <button
              type="button"
              disabled={exportingBulletin}
              onClick={async () => {
                setExportingBulletin(true);
                await exportElementAsPng(
                  bulletinRef.current,
                  `boletim-dengue-teresina-${latest.se}.png`,
                  "InfoDengue (Fiocruz/FGV)"
                );
                setExportingBulletin(false);
              }}
              className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>
                {exportingBulletin ? "Gerando PNG…" : "Baixar Boletim em PNG"}
              </span>
            </button>
          </CornerCard>
        </div>
      )}

      {/* ABA 4: TABELA COMPLETA */}
      {aba === "tabela" && (
        <CornerCard className="p-5 sm:p-6">
          <div ref={tableRef}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                  Histórico semanal InfoDengue + Open-Meteo
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {filteredWeeks.length} semanas epidemiológicas · clique em uma
                  linha para abrir os detalhes
                </p>
              </div>
              <ExportActions
                targetRef={tableRef}
                pngFilename={`tabela-dengue-teresina-${anoParam}.png`}
                csvFilename={`tabela-dengue-teresina-${anoParam}.csv`}
                csvRows={csvRows}
                watermarkSource="InfoDengue + Open-Meteo"
              />
            </div>

            <div className="max-h-[480px] overflow-auto rounded-xl border border-[var(--border)]">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-[var(--surface-elevated)]">
                  <tr className="border-b border-[var(--border)] text-[11px] font-medium text-[var(--ink-muted)]">
                    <th className="px-3.5 py-2.5">Semana</th>
                    <th className="px-3.5 py-2.5">Início</th>
                    <th className="px-3.5 py-2.5 text-right">Estimados</th>
                    <th className="px-3.5 py-2.5 text-right">Notificados</th>
                    <th className="px-3.5 py-2.5 text-right">Incid./100k</th>
                    <th className="px-3.5 py-2.5 text-right">Rt</th>
                    <th className="px-3.5 py-2.5 text-right">Chuva</th>
                    <th className="px-3.5 py-2.5 text-right">Temp. méd.</th>
                    <th className="px-3.5 py-2.5">Alerta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] tabular-nums">
                  {[...filteredWeeks].reverse().map((w) => (
                    <tr
                      key={w.se}
                      onClick={() => updateParams({ ficha: String(w.se) })}
                      className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                    >
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-[var(--ink)]">
                        {w.label}
                      </td>
                      <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">
                        {formatDateBR(w.data_ini)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-[var(--accent-ink)]">
                        {formatInt(w.casos_est)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[var(--ink)]">
                        {formatInt(w.casos)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[var(--ink)]">
                        {formatDecimal(w.incidencia_100k, 1)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[var(--ink)]">
                        {formatDecimal(w.rt, 2)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[var(--ink-secondary)]">
                        {w.chuva_mm !== null
                          ? `${formatDecimal(w.chuva_mm, 1)} mm`
                          : "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-orange-600 dark:text-orange-400">
                        {w.temp_med !== null
                          ? `${formatDecimal(w.temp_med, 1)}°C`
                          : "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">
                        {w.nivel_label}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CornerCard>
      )}

      {/* Faixa limpa de 3 KPIs — abaixo da visualização principal */}
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="Pico de calor (2023–2026)"
          value={
            extremes?.dia_mais_quente
              ? `${formatDecimal(extremes.dia_mais_quente.temp_max, 1)}°C`
              : "—"
          }
          sublabel={
            extremes?.total_dias_acima_36
              ? `${formatInt(extremes.total_dias_acima_36)} dias ≥ 36°C · ${formatInt(extremes.total_dias_acima_38)} dias ≥ 38°C`
              : undefined
          }
          accent="amber"
          iconName="calor"
          metricDocId="bro_bro"
        />
        <KpiCard
          label={`Dengue · última semana disponível (${latest.label})`}
          value={formatInt(latest.casos_est)}
          sublabel={`Casos estimados · ${latest.nivel_label}`}
          accent={latest.nivel >= 3 ? "red" : "cobalt"}
          iconName="dengue"
          metricDocId="dengue_nowcast"
        />
        <KpiCard
          label={`Transmissão (Rt) e incidência · ${latest.label}`}
          value={formatDecimal(latest.rt, 2)}
          sublabel={`${formatDecimal(latest.incidencia_100k, 1)} casos / 100 mil hab.`}
          accent={latest.rt && latest.rt > 1 ? "amber" : "neutral"}
          iconName="dengue"
          metricDocId="dengue_rt"
        />
      </div>

      {/* Resumo objetivo (3 bullets) */}
      <InsightsBox
        bullets={insightsBullets}
        subtitle="Leitura integrada de clima, B-R-O Bró e vigilância epidemiológica"
        exportFilename="teresinapedia-resumo-clima-dengue.png"
        watermarkSource="Open-Meteo + InfoDengue (2211001)"
      />

      <MethodologyBox
        points={[
          "A telemetria em tempo real consulta a Open-Meteo Forecast API em lote único para as 5 zonas de Teresina (Centro, Norte, Sul, Leste e Sudeste), com revalidação automática a cada 10 minutos e fallback para o snapshot salvo.",
          "A climatologia mensal (temperatura máxima, dias ≥ 36°C, dias ≥ 38°C e chuvas) deriva da série diária real do Open-Meteo Archive (2023–2026).",
          "Os alertas e estimativas de dengue vêm da API aberta do InfoDengue (Fiocruz / FGV EMAp) para o código IBGE 2211001, cruzados com a arborização oficial do Censo 2022 (Tabela 10171).",
        ]}
        limitations="Os dados epidemiológicos do InfoDengue representam a escala municipal de Teresina. As leituras por zona do Open-Meteo utilizam modelo meteorológico regional (~9 km de resolução); microclimas de rua variam conforme arborização, pavimentação e densidade construtiva."
        sourceLinks={[
          {
            label: "InfoDengue — Teresina (2211001)",
            url: "https://info.dengue.mat.br/alerta/2211001/dengue",
          },
          {
            label: "Open-Meteo Weather API",
            url: "https://open-meteo.com/",
          },
        ]}
      />

      {/* Ficha da Semana */}
      <DetailDrawer
        open={Boolean(activeWeekFicha)}
        onClose={() => updateParams({ ficha: null })}
        eyebrow={
          activeWeekFicha
            ? `Semana Epidemiológica · SE ${activeWeekFicha.se}`
            : ""
        }
        title={activeWeekFicha ? `Teresina · ${activeWeekFicha.label}` : ""}
        subtitle={
          activeWeekFicha
            ? `Início em ${formatDateBR(activeWeekFicha.data_ini)} · ${activeWeekFicha.nivel_label}`
            : undefined
        }
        exportFilename={
          activeWeekFicha
            ? `ficha-dengue-${activeWeekFicha.se}.png`
            : "ficha-dengue.png"
        }
        watermarkSource="InfoDengue (2211001) + Open-Meteo"
      >
        {activeWeekFicha && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <KpiCard
                compact
                label="Casos estimados"
                value={formatInt(activeWeekFicha.casos_est)}
                sublabel={`Faixa ${formatInt(activeWeekFicha.casos_est_min)}–${formatInt(activeWeekFicha.casos_est_max)}`}
                accent="cobalt"
              />
              <KpiCard
                compact
                label="Notificados"
                value={formatInt(activeWeekFicha.casos)}
                sublabel={`Incidência: ${formatDecimal(activeWeekFicha.incidencia_100k, 1)}/100k`}
              />
            </div>

            <CornerCard className="space-y-3 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                  <MetricIcon name="dengue" className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                  Número reprodutivo (Rt)
                </span>
                <strong className="tabular-nums font-semibold text-[var(--ink)]">
                  {formatDecimal(activeWeekFicha.rt, 2)}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                  <MetricIcon name="chuva" className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                  Chuva acumulada na semana
                </span>
                <strong className="tabular-nums font-semibold text-[var(--ink)]">
                  {activeWeekFicha.chuva_mm !== null
                    ? `${formatDecimal(activeWeekFicha.chuva_mm, 1)} mm`
                    : "—"}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                  <MetricIcon name="calor" className="h-3.5 w-3.5 text-orange-500" />
                  Temperatura média / máxima
                </span>
                <strong className="tabular-nums font-semibold text-orange-600 dark:text-orange-400">
                  {formatDecimal(activeWeekFicha.temp_med, 1)}°C /{" "}
                  {formatDecimal(activeWeekFicha.temp_max, 1)}°C
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-secondary)]">
                  Umidade relativa média
                </span>
                <strong className="tabular-nums font-semibold text-[var(--ink)]">
                  {formatDecimal(activeWeekFicha.umid_med, 1)}%
                </strong>
              </div>
            </CornerCard>
          </>
        )}
      </DetailDrawer>
    </div>
  );
}
