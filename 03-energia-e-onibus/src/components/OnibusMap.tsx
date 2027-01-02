"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { ExternalLink, Minus, Plus, RotateCcw } from "lucide-react";
import type {
  BairroOnibus,
  ParadaOsm,
  TeresinaGeoDataset,
} from "@/lib/types";
import type { OnibusMapMetric } from "@/lib/model";
import {
  dedupeNamedTerminals,
  fmtNum,
  fmtPct,
  osmFeatureUrl,
  pluralize,
} from "@/lib/model";
import { useTheme } from "@/components/theme/ThemeProvider";

type ScenarioMode = "sol" | "caminhada";

const METRIC_META: Record<
  OnibusMapMetric,
  {
    mode: ScenarioMode;
    label: string;
    short: string;
    isThermal: boolean;
    lowerIsWorse: boolean;
    fmt: (v: number | null) => string;
  }
> = {
  indice_espera_sol: {
    mode: "sol",
    label: "Exposição Solar na Espera (0–100)",
    short: "Esperar no Sol",
    isThermal: true,
    lowerIsWorse: false,
    fmt: (v) => (v !== null ? `${fmtNum(v, 1)} / 100` : "Sem dado"),
  },
  temp_superficie_c: {
    mode: "sol",
    label: "Calor de Superfície Landsat 9 (°C)",
    short: "Calor solo (°C)",
    isThermal: true,
    lowerIsWorse: false,
    fmt: (v) => (v !== null ? `${fmtNum(v, 1)} °C` : "Sem dado"),
  },
  ponto_onibus_pct: {
    mode: "sol",
    label: "Ponto de Ônibus na Quadra (IBGE %)",
    short: "Ponto IBGE (%)",
    isThermal: false,
    lowerIsWorse: true,
    fmt: (v) => fmtPct(v, 1),
  },
  densidade_paradas_km2: {
    mode: "sol",
    label: "Paradas OSM por km²",
    short: "Paradas OSM/km²",
    isThermal: false,
    lowerIsWorse: true,
    fmt: (v) => (v !== null ? `${fmtNum(v, 1)} /km²` : "—"),
  },
  calcada_livre_pct: {
    mode: "caminhada",
    label: "Calçada Livre de Obstáculos (IBGE %)",
    short: "Calçada livre (%)",
    isThermal: false,
    lowerIsWorse: true,
    fmt: (v) => fmtPct(v, 1),
  },
  rampa_pct: {
    mode: "caminhada",
    label: "Rampas de Acessibilidade PCD (IBGE %)",
    short: "Rampas PCD (%)",
    isThermal: false,
    lowerIsWorse: true,
    fmt: (v) => fmtPct(v, 1),
  },
};

const MODE_METRICS: Record<ScenarioMode, OnibusMapMetric[]> = {
  sol: [
    "indice_espera_sol",
    "temp_superficie_c",
    "ponto_onibus_pct",
    "densidade_paradas_km2",
  ],
  caminhada: ["calcada_livre_pct", "rampa_pct"],
};

function interpolateColor(
  t: number,
  isDark: boolean,
  isThermal: boolean,
): string {
  const clamped = Math.max(0, Math.min(1, t));
  const stops: [number, [number, number, number]][] = isThermal
    ? isDark
      ? [
          [0.0, [30, 64, 175]],
          [0.38, [59, 130, 246]],
          [0.7, [245, 158, 11]],
          [1.0, [244, 63, 94]],
        ]
      : [
          [0.0, [59, 130, 246]],
          [0.38, [147, 197, 253]],
          [0.7, [245, 158, 11]],
          [1.0, [225, 29, 72]],
        ]
    : isDark
      ? [
          [0.0, [55, 65, 81]],
          [0.35, [30, 58, 138]],
          [0.7, [37, 99, 235]],
          [1.0, [96, 165, 250]],
        ]
      : [
          [0.0, [203, 213, 225]],
          [0.35, [147, 197, 253]],
          [0.7, [59, 130, 246]],
          [1.0, [29, 78, 216]],
        ];

  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (clamped >= t0 && clamped <= t1) {
      const f = (clamped - t0) / (t1 - t0 || 1);
      const r = Math.round(c0[0] + (c1[0] - c0[0]) * f);
      const g = Math.round(c0[1] + (c1[1] - c0[1]) * f);
      const b = Math.round(c0[2] + (c1[2] - c0[2]) * f);
      return `rgb(${r}, ${g}, ${b})`;
    }
  }
  return isThermal ? "#F43F5E" : isDark ? "#60A5FA" : "#1D4ED8";
}

function abrigoStatusLabel(abrigo: ParadaOsm["abrigo"]): string {
  if (abrigo === "sim") return "Com abrigo confirmado no OSM";
  if (abrigo === "nao") return "Sem abrigo marcado no OSM";
  return "Abrigo não informado no OSM";
}

interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FULL_W = 680;
const FULL_H = 520;
const FULL_VB: ViewBox = { x: 0, y: 0, w: FULL_W, h: FULL_H };

export function OnibusMap({
  geo,
  bairros,
  paradas,
  terminais,
  metric,
  selectedZona,
  selectedBairroId,
  onMetricChange,
  onSelectBairro,
}: {
  geo: TeresinaGeoDataset;
  bairros: BairroOnibus[];
  paradas: ParadaOsm[];
  terminais: ParadaOsm[];
  metric: OnibusMapMetric;
  selectedZona: string;
  selectedBairroId: string | null;
  onMetricChange: (next: OnibusMapMetric) => void;
  onSelectBairro: (id: string) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [showStops, setShowStops] = useState(true);
  const [showTerminals, setShowTerminals] = useState(true);
  const [manualZoom, setManualZoom] = useState(1);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeStop, setActiveStop] = useState<ParadaOsm | null>(null);
  const [vb, setVb] = useState<ViewBox>(FULL_VB);
  const vbRef = useRef<ViewBox>(FULL_VB);

  const meta = METRIC_META[metric];
  const scenarioMode = meta.mode;

  const bairroById = useMemo(
    () => new Map(bairros.map((b) => [b.id, b])),
    [bairros],
  );

  const namedTerminals = useMemo(
    () => dedupeNamedTerminals(terminais),
    [terminais],
  );

  const { minVal, maxVal } = useMemo(() => {
    const vals: number[] = [];
    for (const b of bairros) {
      const v = b[metric];
      if (typeof v === "number" && Number.isFinite(v)) vals.push(v);
    }
    if (!vals.length) return { minVal: 0, maxVal: 100 };
    return { minVal: Math.min(...vals), maxVal: Math.max(...vals) };
  }, [bairros, metric]);

  const { paths, projectedStops, projectedTerminals, boundsByBairro, boundsByZona } =
    useMemo(() => {
      const fc = geo.bairros as unknown as GeoJSON.FeatureCollection;
      const projection = geoMercator().fitExtent(
        [
          [20, 20],
          [FULL_W - 20, FULL_H - 20],
        ],
        fc,
      );
      const pathGen = geoPath().projection(projection);

      const bBairro = new Map<string, [[number, number], [number, number]]>();
      const bZona = new Map<string, [[number, number], [number, number]]>();

      const computedPaths = geo.bairros.features.map((feat) => {
        const gf = feat as unknown as GeoJSON.Feature;
        const bnds = pathGen.bounds(gf);
        const id = feat.properties.id;
        const zona = feat.properties.zona;
        bBairro.set(id, bnds);
        const prevZ = bZona.get(zona);
        if (!prevZ) {
          bZona.set(zona, [
            [bnds[0][0], bnds[0][1]],
            [bnds[1][0], bnds[1][1]],
          ]);
        } else {
          bZona.set(zona, [
            [Math.min(prevZ[0][0], bnds[0][0]), Math.min(prevZ[0][1], bnds[0][1])],
            [Math.max(prevZ[1][0], bnds[1][0]), Math.max(prevZ[1][1], bnds[1][1])],
          ]);
        }
        return {
          id,
          nome: feat.properties.nome,
          zona,
          d: pathGen(gf) ?? "",
        };
      });

      const pts = paradas
        .map((st) => {
          const xy = projection([st.lon, st.lat]);
          if (!xy || !Number.isFinite(xy[0]) || !Number.isFinite(xy[1]))
            return null;
          return {
            raw: st,
            x: Number(xy[0].toFixed(1)),
            y: Number(xy[1].toFixed(1)),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const tPts = namedTerminals
        .map((tm) => {
          const xy = projection([tm.lon, tm.lat]);
          if (!xy || !Number.isFinite(xy[0]) || !Number.isFinite(xy[1]))
            return null;
          return {
            raw: tm,
            x: Number(xy[0].toFixed(1)),
            y: Number(xy[1].toFixed(1)),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      return {
        paths: computedPaths,
        projectedStops: pts,
        projectedTerminals: tPts,
        boundsByBairro: bBairro,
        boundsByZona: bZona,
      };
    }, [geo, paradas, namedTerminals]);

  // Calcular viewBox alvo com camera focus (fitBounds) ao focar bairro ou zona
  const targetVb = useMemo<ViewBox>(() => {
    let rawBounds: [[number, number], [number, number]] | null = null;
    let pad = 0;

    if (selectedBairroId && boundsByBairro.has(selectedBairroId)) {
      rawBounds = boundsByBairro.get(selectedBairroId) ?? null;
      pad = 58;
    } else if (selectedZona && boundsByZona.has(selectedZona)) {
      rawBounds = boundsByZona.get(selectedZona) ?? null;
      pad = 28;
    }

    let base: ViewBox = FULL_VB;
    if (rawBounds) {
      const [[x0, y0], [x1, y1]] = rawBounds;
      const bw = Math.max(90, x1 - x0 + pad * 2);
      const bh = Math.max(70, y1 - y0 + pad * 2);
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const aspect = FULL_W / FULL_H;
      let w = bw;
      let h = bh;
      if (w / h > aspect) {
        h = w / aspect;
      } else {
        w = h * aspect;
      }
      w = Math.min(FULL_W, w);
      h = Math.min(FULL_H, h);
      base = {
        x: Math.max(0, Math.min(FULL_W - w, cx - w / 2)),
        y: Math.max(0, Math.min(FULL_H - h, cy - h / 2)),
        w,
        h,
      };
    }

    if (manualZoom > 1) {
      const w = base.w / manualZoom;
      const h = base.h / manualZoom;
      return {
        x: base.x + (base.w - w) / 2,
        y: base.y + (base.h - h) / 2,
        w,
        h,
      };
    }
    return base;
  }, [selectedBairroId, selectedZona, boundsByBairro, boundsByZona, manualZoom]);

  // Animar viewBox suavemente (respeitando prefers-reduced-motion)
  useEffect(() => {
    const start = vbRef.current;
    const end = targetVb;
    const same =
      Math.abs(start.x - end.x) < 0.5 &&
      Math.abs(start.y - end.y) < 0.5 &&
      Math.abs(start.w - end.w) < 0.5 &&
      Math.abs(start.h - end.h) < 0.5;
    if (same) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      const raf = requestAnimationFrame(() => {
        vbRef.current = end;
        setVb(end);
      });
      return () => cancelAnimationFrame(raf);
    }

    const duration = 280;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const ease = 1 - (1 - p) ** 3;
      const cur: ViewBox = {
        x: start.x + (end.x - start.x) * ease,
        y: start.y + (end.y - start.y) * ease,
        w: start.w + (end.w - start.w) * ease,
        h: start.h + (end.h - start.h) * ease,
      };
      vbRef.current = cur;
      setVb(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetVb]);

  const visibleStop =
    activeStop &&
    (activeStop.tipo === "terminal" ||
      !selectedBairroId ||
      activeStop.bairro_id === selectedBairroId)
      ? activeStop
      : null;

  const previewBairro =
    (hoveredId ? bairroById.get(hoveredId) : null) ??
    (selectedBairroId ? bairroById.get(selectedBairroId) : null) ??
    null;

  const isFocused = vb.w < FULL_W - 2 || manualZoom > 1;
  const zoomScale = FULL_W / Math.max(80, vb.w);

  const scaleGradient = meta.isThermal
    ? isDark
      ? "linear-gradient(90deg, #1E40AF 0%, #3B82F6 38%, #F59E0B 70%, #F43F5E 100%)"
      : "linear-gradient(90deg, #3B82F6 0%, #93C5FD 38%, #F59E0B 70%, #E11D48 100%)"
    : isDark
      ? "linear-gradient(90deg, #374151 0%, #1E3A8A 35%, #2563EB 70%, #60A5FA 100%)"
      : "linear-gradient(90deg, #CBD5E1 0%, #93C5FD 35%, #3B82F6 70%, #1D4ED8 100%)";

  const noDataFill = isDark ? "#3F3F46" : "#CBD5E1";
  const noDataStroke = isDark ? "#18181B" : "#FFFFFF";

  // Paradas interativas SOMENTE do bairro selecionado (performance & mobile 390px)
  const selectedStops = selectedBairroId
    ? projectedStops.filter((p) => p.raw.bairro_id === selectedBairroId)
    : [];
  const passiveStops = selectedBairroId
    ? projectedStops.filter((p) => p.raw.bairro_id !== selectedBairroId)
    : projectedStops;

  return (
    <div className="space-y-3">
      {/* Seletor de Cenário: Sol do Dia vs Caminhada até o Ponto */}
      <div className="flex flex-wrap items-center justify-between gap-2.5" data-skip="1">
        <div
          className="inline-flex w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-1 sm:w-auto"
          role="group"
          aria-label="Modo de leitura do mapa"
        >
          <button
            type="button"
            aria-pressed={scenarioMode === "sol"}
            onClick={() => {
              if (scenarioMode !== "sol") onMetricChange("indice_espera_sol");
            }}
            className={`min-h-[44px] flex-1 rounded-lg px-3 text-xs font-bold transition-colors sm:min-h-[34px] sm:flex-none ${
              scenarioMode === "sol"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Sol do Dia
          </button>
          <button
            type="button"
            aria-pressed={scenarioMode === "caminhada"}
            onClick={() => {
              if (scenarioMode !== "caminhada")
                onMetricChange("calcada_livre_pct");
            }}
            className={`min-h-[44px] flex-1 rounded-lg px-3 text-xs font-bold transition-colors sm:min-h-[34px] sm:flex-none ${
              scenarioMode === "caminhada"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Caminhada até o Ponto
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showStops}
            onClick={() => setShowStops((v) => !v)}
            className={`btn-ghost min-h-[44px] text-xs sm:min-h-[34px] ${
              showStops
                ? "border-[var(--accent)] text-[var(--accent-ink)]"
                : ""
            }`}
          >
            {showStops ? "Ocultar paradas" : "Mostrar paradas"}
          </button>

          <button
            type="button"
            aria-pressed={showTerminals}
            onClick={() => setShowTerminals((v) => !v)}
            className={`btn-ghost min-h-[44px] text-xs sm:min-h-[34px] ${
              showTerminals
                ? "border-[var(--accent)] text-[var(--accent-ink)]"
                : ""
            }`}
          >
            Terminais ({namedTerminals.length})
          </button>

          <button
            type="button"
            className="btn-ghost min-h-[44px] min-w-[44px] px-2 sm:min-h-[34px] sm:min-w-[34px]"
            aria-label="Aumentar zoom do mapa"
            onClick={() =>
              setManualZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))))
            }
          >
            <Plus className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn-ghost min-h-[44px] min-w-[44px] px-2 sm:min-h-[34px] sm:min-w-[34px]"
            aria-label="Reduzir zoom do mapa"
            onClick={() =>
              setManualZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))
            }
          >
            <Minus className="size-3.5" aria-hidden="true" />
          </button>
          {isFocused && (
            <button
              type="button"
              className="btn-ghost min-h-[44px] px-2.5 text-xs sm:min-h-[34px]"
              onClick={() => {
                setManualZoom(1);
                if (selectedBairroId) onSelectBairro("");
              }}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Ver cidade inteira</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-camadas do cenário ativo */}
      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label="Camada do mapa dos 123 bairros"
        data-skip="1"
      >
        {MODE_METRICS[scenarioMode].map((k) => {
          const active = metric === k;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={active}
              onClick={() => onMetricChange(k)}
              className={`min-h-[44px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[34px] ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)]"
              }`}
            >
              {METRIC_META[k].short}
            </button>
          );
        })}
      </div>

      {/* Mapa SVG + Painel de inspeção lateral */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_285px]">
        <div className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]">
          <svg
            viewBox={`${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`}
            className="block h-auto max-h-[520px] w-full"
            role="img"
            aria-label={`Mapa coroplético dos 123 bairros de Teresina exibindo ${meta.label}`}
          >
            <g>
              {paths.map((p) => {
                const b = bairroById.get(p.id);
                const val = b ? b[metric] : null;
                const dimmed = Boolean(selectedZona && p.zona !== selectedZona);
                const isSelected = selectedBairroId === p.id;
                const isHovered = hoveredId === p.id;

                let fill = noDataFill;
                if (typeof val === "number" && Number.isFinite(val)) {
                  const t =
                    maxVal > minVal ? (val - minVal) / (maxVal - minVal) : 0.5;
                  fill = interpolateColor(t, isDark, meta.isThermal);
                }

                return (
                  <path
                    key={p.id}
                    d={p.d}
                    fill={fill}
                    fillOpacity={dimmed ? 0.22 : 0.94}
                    stroke={
                      isSelected
                        ? isDark
                          ? "#FFFFFF"
                          : "#09090B"
                        : isHovered
                          ? "#3B82F6"
                          : typeof val === "number" && Number.isFinite(val)
                            ? isDark
                              ? "#09090B"
                              : "#FFFFFF"
                            : noDataStroke
                    }
                    strokeWidth={
                      isSelected
                        ? 2.2 / Math.sqrt(zoomScale)
                        : isHovered
                          ? 1.4 / Math.sqrt(zoomScale)
                          : 0.65 / Math.sqrt(zoomScale)
                    }
                    className="cursor-pointer"
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.nome} (${p.zona}): ${meta.fmt(val)}`}
                    onMouseEnter={() => setHoveredId(p.id)}
                    onMouseLeave={() =>
                      setHoveredId((cur) => (cur === p.id ? null : cur))
                    }
                    onFocus={() => setHoveredId(p.id)}
                    onClick={() => onSelectBairro(p.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectBairro(p.id);
                      }
                    }}
                  />
                );
              })}
            </g>

            {/* Paradas passivas de contexto (não clicáveis para manter LCP e mobile limpo) */}
            {showStops && (
              <g pointerEvents="none">
                {passiveStops.map((pt) => {
                  const dimmed = Boolean(
                    selectedZona && pt.raw.zona !== selectedZona,
                  );
                  if (dimmed) return null;
                  const hasShelter = pt.raw.abrigo === "sim";
                  return (
                    <circle
                      key={pt.raw.id}
                      cx={pt.x}
                      cy={pt.y}
                      r={
                        (hasShelter ? 2.4 : 1.7) / Math.sqrt(zoomScale)
                      }
                      fill={
                        hasShelter
                          ? "#10B981"
                          : isDark
                            ? "#FAFAFA"
                            : "#09090B"
                      }
                      fillOpacity={
                        selectedBairroId ? 0.25 : hasShelter ? 0.95 : 0.68
                      }
                      stroke={isDark ? "#09090B" : "#FFFFFF"}
                      strokeWidth={0.4 / Math.sqrt(zoomScale)}
                    />
                  );
                })}
              </g>
            )}

            {/* Paradas clicáveis APENAS do bairro selecionado */}
            {showStops && selectedStops.length > 0 && (
              <g>
                {selectedStops.map((pt) => {
                  const hasShelter = pt.raw.abrigo === "sim";
                  const isAct = activeStop?.id === pt.raw.id;
                  return (
                    <circle
                      key={pt.raw.id}
                      cx={pt.x}
                      cy={pt.y}
                      r={(isAct ? 6.2 : 4.6) / Math.sqrt(zoomScale)}
                      fill={
                        hasShelter
                          ? "#10B981"
                          : pt.raw.abrigo === "nao"
                            ? "#f43f5e"
                            : "#fbbf24"
                      }
                      stroke={isAct ? "#ffffff" : "#09090B"}
                      strokeWidth={(isAct ? 2.2 : 1.2) / Math.sqrt(zoomScale)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Parada ${pt.raw.nome ?? "sem nome"}: ${abrigoStatusLabel(pt.raw.abrigo)}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveStop(pt.raw);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveStop(pt.raw);
                        }
                      }}
                    />
                  );
                })}
              </g>
            )}

            {/* Terminais nomeados (losango cobalto) */}
            {showTerminals && (
              <g>
                {projectedTerminals.map((tm) => {
                  const dimmed = Boolean(
                    selectedZona && tm.raw.zona !== selectedZona,
                  );
                  if (dimmed) return null;
                  const s = 4.6 / Math.sqrt(zoomScale);
                  const pts = `${tm.x},${tm.y - s} ${tm.x + s},${tm.y} ${tm.x},${tm.y + s} ${tm.x - s},${tm.y}`;
                  const isAct = activeStop?.id === tm.raw.id;
                  return (
                    <polygon
                      key={tm.raw.id}
                      points={pts}
                      fill={isAct ? "#f59e0b" : "#2563eb"}
                      stroke="#ffffff"
                      strokeWidth={(isAct ? 1.8 : 1.1) / Math.sqrt(zoomScale)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Terminal ${tm.raw.nome}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveStop(tm.raw);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveStop(tm.raw);
                        }
                      }}
                    />
                  );
                })}
              </g>
            )}
          </svg>
        </div>

        {/* Legenda, inspetor de bairro e mini-inspetor da parada clicada */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Camada ativa
              </div>
              <div className="mt-1 font-display text-sm font-bold text-[var(--ink)]">
                {meta.label}
              </div>
              <div
                className="mt-2 h-2.5 w-full rounded-full"
                style={{ background: scaleGradient }}
              />
              <div className="mt-1 flex justify-between font-mono-num text-[11px] text-[var(--ink-muted)]">
                <span>{meta.fmt(minVal)}</span>
                <span>{meta.fmt(maxVal)}</span>
              </div>
              {meta.lowerIsWorse && (
                <div className="mt-0.5 text-[10.5px] text-[var(--ink-muted)]">
                  Valores mais baixos indicam menor cobertura/acessibilidade.
                </div>
              )}
              <div className="mt-2 flex items-center gap-2 text-[11px] text-[var(--ink-secondary)]">
                <span
                  className="inline-block size-3 rounded-xs border border-[var(--border-strong)]"
                  style={{ backgroundColor: noDataFill }}
                />
                <span>Sem dado / &lt;500 hab</span>
              </div>
            </div>

            {(showStops || showTerminals) && (
              <div className="space-y-1.5 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">
                <div className="font-semibold text-[var(--ink)]">
                  Pontos do OpenStreetMap
                </div>
                {showStops && (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="inline-block size-2.5 rounded-full bg-emerald-500" />
                      <span>Com abrigo confirmado no OSM</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block size-2 rounded-full"
                        style={{ backgroundColor: "var(--ink)" }}
                      />
                      <span>Demais paradas (sem registro ou sem abrigo)</span>
                    </div>
                  </>
                )}
                {showTerminals && (
                  <div className="flex items-center gap-2">
                    <span className="inline-block size-2.5 rotate-45 border border-white bg-[#2563eb]" />
                    <span>Terminal / estação nomeada (clicável)</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mini-inspetor de parada/terminal clicado */}
          {visibleStop && (
            <div className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] p-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-display font-bold text-[var(--ink)]">
                    {visibleStop.nome ??
                      (visibleStop.tipo === "terminal"
                        ? "Terminal sem nome"
                        : "Parada sem nome")}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {visibleStop.bairro} · {visibleStop.zona}
                  </div>
                </div>
                <span className="badge text-[10px]">
                  {visibleStop.tipo === "terminal" ? "Terminal" : "Parada"}
                </span>
              </div>
              <div className="mt-2 space-y-0.5 text-[11px] text-[var(--ink-secondary)]">
                <div>{abrigoStatusLabel(visibleStop.abrigo)}</div>
                <div>
                  Banco:{" "}
                  {visibleStop.banco === "sim"
                    ? "confirmado"
                    : visibleStop.banco === "nao"
                      ? "não"
                      : "não informado"}{" "}
                  · Iluminação:{" "}
                  {visibleStop.iluminacao === "sim"
                    ? "confirmada"
                    : visibleStop.iluminacao === "nao"
                      ? "não"
                      : "não informada"}
                </div>
              </div>
              <a
                href={osmFeatureUrl(visibleStop.id)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[var(--accent-ink)] underline underline-offset-2 sm:min-h-0"
              >
                <span>Ver parada / abrir Nota no OSM</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </div>
          )}

          {/* Inspetor do bairro */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
            {previewBairro ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate font-display text-sm font-bold text-[var(--ink)]">
                    {previewBairro.nome}
                  </span>
                  <span className="badge">{previewBairro.zona}</span>
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {meta.short}:{" "}
                  <strong className="text-[var(--ink)]">
                    {meta.fmt(previewBairro[metric])}
                  </strong>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 font-mono-num text-[11px] text-[var(--ink-muted)]">
                  <div>
                    OSM: {pluralize(previewBairro.paradas_osm, "parada", "paradas")}
                  </div>
                  <div>
                    Solo:{" "}
                    {previewBairro.temp_superficie_c !== null
                      ? `${fmtNum(previewBairro.temp_superficie_c, 1)} °C`
                      : "—"}
                  </div>
                  <div>Arbor.: {fmtPct(previewBairro.arborizacao_pct, 1)}</div>
                  <div>
                    Calç. livre: {fmtPct(previewBairro.calcada_livre_pct, 1)}
                  </div>
                </div>
                <div className="pt-1 text-[11px] font-semibold text-[var(--accent-ink)]">
                  Clique no bairro para abrir a ficha →
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                Passe o cursor ou toque em qualquer um dos 123 bairros para dar
                zoom e inspecionar as paradas locais clicáveis.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
