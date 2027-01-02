"use client";

import React, { useId, useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { BairroCalor, TeresinaGeoDataset } from "@/lib/types";
import type { CalorMetricKey } from "@/lib/model";
import { formatDec, formatInt, formatPct, formatTemp } from "@/lib/format";
import { useTheme } from "@/components/theme/ThemeProvider";

export type MapViewMode = "bairros" | "zonas";

interface HeatChoroplethProps {
  geo: TeresinaGeoDataset;
  bairros: BairroCalor[];
  metricKey: CalorMetricKey;
  metricLabel: string;
  selectedZona: string;
  selectedBairroId: string | null;
  onSelectBairro: (bairro: BairroCalor) => void;
  onSelectZona: (zona: string) => void;
}

function interpolateThermal(t: number, isDark: boolean): string {
  const c = Math.max(0, Math.min(1, t));
  const stops: [number, [number, number, number]][] = isDark
    ? [
        [0.0, [30, 64, 175]],
        [0.35, [59, 130, 246]],
        [0.68, [245, 158, 11]],
        [1.0, [239, 68, 68]],
      ]
    : [
        [0.0, [37, 99, 235]],
        [0.36, [147, 197, 253]],
        [0.68, [245, 158, 11]],
        [1.0, [220, 38, 38]],
      ];

  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (c >= t0 && c <= t1) {
      const f = (c - t0) / (t1 - t0 || 1);
      const r = Math.round(c0[0] + (c1[0] - c0[0]) * f);
      const g = Math.round(c0[1] + (c1[1] - c0[1]) * f);
      const b = Math.round(c0[2] + (c1[2] - c0[2]) * f);
      return `rgb(${r}, ${g}, ${b})`;
    }
  }
  return isDark ? "#EF4444" : "#DC2626";
}

function formatMetricValue(key: CalorMetricKey, v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "Sem medição";
  if (key === "temp_superficie_c" || key === "temp_superficie_p90_c") {
    return formatTemp(v);
  }
  if (key === "deficit_sombra") return formatPct(v, 1);
  return `${formatDec(v, 1)} / 100`;
}

function formatShortMetric(key: CalorMetricKey, v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  if (key === "temp_superficie_c" || key === "temp_superficie_p90_c") {
    return `${formatDec(v, 1)}°C`;
  }
  if (key === "deficit_sombra") return `${formatDec(v, 0)}%`;
  return formatDec(v, 1);
}

export function HeatChoropleth({
  geo,
  bairros,
  metricKey,
  metricLabel,
  selectedZona,
  selectedBairroId,
  onSelectBairro,
  onSelectZona,
}: HeatChoroplethProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const helpId = useId();

  const [viewMode, setViewMode] = useState<MapViewMode>("bairros");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredZona, setHoveredZona] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [tabStopId, setTabStopId] = useState<string | null>(null);

  const width = 660;
  const height = 500;

  const bairroById = useMemo(() => {
    const map = new Map<string, BairroCalor>();
    for (const b of bairros) map.set(b.id, b);
    return map;
  }, [bairros]);

  const zoneAgg = useMemo(() => {
    const grouped = new Map<string, BairroCalor[]>();
    for (const b of bairros) {
      const list = grouped.get(b.zona) ?? [];
      list.push(b);
      grouped.set(b.zona, list);
    }
    const out = new Map<
      string,
      { zona: string; count: number; pop: number; value: number | null }
    >();
    for (const [zona, list] of grouped.entries()) {
      const valid = list.filter(
        (x) => x.elegivel && typeof x[metricKey] === "number",
      );
      let val: number | null = null;
      if (valid.length) {
        const wSum = valid.reduce(
          (acc, x) => acc + Number(x[metricKey]) * Math.max(1, x.populacao),
          0,
        );
        const wTot = valid.reduce((acc, x) => acc + Math.max(1, x.populacao), 0);
        val = Math.round((wSum / wTot) * 10) / 10;
      }
      out.set(zona, {
        zona,
        count: list.length,
        pop: list.reduce((acc, x) => acc + x.populacao, 0),
        value: val,
      });
    }
    return out;
  }, [bairros, metricKey]);

  const { minVal, maxVal } = useMemo(() => {
    const vals: number[] = [];
    if (viewMode === "zonas") {
      for (const agg of zoneAgg.values()) {
        if (typeof agg.value === "number") vals.push(agg.value);
      }
    } else {
      for (const b of bairros) {
        const v = b[metricKey];
        if (typeof v === "number" && !Number.isNaN(v)) vals.push(v);
      }
    }
    if (!vals.length) return { minVal: 0, maxVal: 100 };
    return { minVal: Math.min(...vals), maxVal: Math.max(...vals) };
  }, [viewMode, bairros, metricKey, zoneAgg]);

  const { paths, zoneCentroids } = useMemo(() => {
    const fc = geo.bairros as unknown as GeoJSON.FeatureCollection;
    const projection = geoMercator().fitExtent(
      [
        [22, 22],
        [width - 22, height - 22],
      ],
      fc,
    );
    const pathGen = geoPath().projection(projection);
    const acc = new Map<string, { sx: number; sy: number; sw: number }>();

    const computed = geo.bairros.features.map((feat) => {
      const g = feat as unknown as GeoJSON.Feature;
      const d = pathGen(g) ?? "";
      const c = pathGen.centroid(g);
      const area = pathGen.area(g);
      if (Number.isFinite(c[0]) && Number.isFinite(c[1]) && area > 0) {
        const z = feat.properties.zona;
        const cur = acc.get(z) ?? { sx: 0, sy: 0, sw: 0 };
        cur.sx += c[0] * area;
        cur.sy += c[1] * area;
        cur.sw += area;
        acc.set(z, cur);
      }
      return {
        id: feat.properties.id,
        nome: feat.properties.nome,
        zona: feat.properties.zona,
        d,
      };
    });

    const centroids: Array<{ zona: string; x: number; y: number }> = [];
    for (const [zona, cur] of acc.entries()) {
      if (cur.sw > 0) {
        centroids.push({
          zona,
          x: Math.round(cur.sx / cur.sw),
          y: Math.round(cur.sy / cur.sw),
        });
      }
    }
    return { paths: computed, zoneCentroids: centroids };
  }, [geo]);

  const keyboardPaths = useMemo(() => {
    const collator = new Intl.Collator("pt-BR");
    const avail = paths
      .filter((p) => p.d && bairroById.has(p.id))
      .sort((a, b) => collator.compare(a.nome, b.nome));
    if (viewMode !== "zonas") return avail;
    const byZone = new Map(avail.map((p) => [p.zona, p]));
    return [...byZone.values()].sort((a, b) => collator.compare(a.zona, b.zona));
  }, [paths, bairroById, viewMode]);

  const activeTabStop = keyboardPaths.some((p) => p.id === tabStopId)
    ? tabStopId
    : keyboardPaths[0]?.id;

  const focusedPath = paths.find((p) => p.id === focusedId);
  const previewId = hoveredId ?? focusedPath?.id ?? null;
  const previewZona = hoveredZona ?? focusedPath?.zona ?? null;
  const hoveredBairro = previewId ? bairroById.get(previewId) ?? null : null;
  const hoveredZoneData = previewZona ? zoneAgg.get(previewZona) ?? null : null;

  const legendGradient = isDark
    ? "linear-gradient(90deg, #1E40AF 0%, #3B82F6 35%, #F59E0B 68%, #EF4444 100%)"
    : "linear-gradient(90deg, #2563EB 0%, #93C5FD 36%, #F59E0B 68%, #DC2626 100%)";

  const missingFill = isDark ? "#242429" : "#E2E8F0";
  const baseStroke = isDark ? "rgba(9, 9, 11, 0.85)" : "rgba(255, 255, 255, 0.92)";
  const fadedStroke = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(9, 9, 11, 0.08)";
  const activeStroke = isDark ? "#FAFAFA" : "#09090B";

  function handleKey(
    e: React.KeyboardEvent<SVGPathElement>,
    idx: number,
    onActivate: () => void,
  ) {
    let next = idx;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onActivate();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      next = (idx + 1) % keyboardPaths.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      next = (idx + keyboardPaths.length - 1) % keyboardPaths.length;
    } else if (e.key === "Home") {
      next = 0;
    } else if (e.key === "End") {
      next = keyboardPaths.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    const targetId = keyboardPaths[next].id;
    e.currentTarget.ownerSVGElement
      ?.querySelector<SVGPathElement>(`[data-map-area="${targetId}"]`)
      ?.focus();
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]">
      <div
        data-skip="true"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2"
      >
        <div
          role="group"
          aria-label="Modo de visualização do mapa"
          className="inline-flex rounded-full border border-[var(--border)] bg-[var(--glass-inner)] p-0.5 text-xs"
        >
          <button
            type="button"
            onClick={() => setViewMode("bairros")}
            aria-pressed={viewMode === "bairros"}
            className={`btn-press min-h-8 cursor-pointer rounded-full px-3 font-semibold ${
              viewMode === "bairros"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Bairros ({geo.bairros.features.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode("zonas")}
            aria-pressed={viewMode === "zonas"}
            className={`btn-press min-h-8 cursor-pointer rounded-full px-3 font-semibold ${
              viewMode === "zonas"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Zonas (5)
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.2, +(z + 0.4).toFixed(1)))}
            aria-label="Aproximar mapa"
            className="btn-press hover-surface flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--glass-inner)] text-[var(--ink-secondary)]"
          >
            <Plus className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => {
                const n = Math.max(1, +(z - 0.4).toFixed(1));
                if (n === 1) setPan({ x: 0, y: 0 });
                return n;
              })
            }
            aria-label="Afastar mapa"
            className="btn-press hover-surface flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--glass-inner)] text-[var(--ink-secondary)]"
          >
            <Minus className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Resetar zoom do mapa"
            className="btn-press hover-surface flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--glass-inner)] text-[var(--ink-secondary)]"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative">
        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[240px] rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/95 px-3 py-2.5 shadow-sm backdrop-blur-md">
          {viewMode === "bairros" && hoveredBairro ? (
            <>
              <div className="text-[11px] font-semibold text-[var(--accent-ink)]">
                Zona {hoveredBairro.zona} ·{" "}
                {hoveredBairro.elegivel
                  ? `#${hoveredBairro.rank_forno ?? "—"} no Forno`
                  : "Fora do ranking"}
              </div>
              <div className="mt-0.5 truncate font-display text-sm font-bold text-[var(--ink)]">
                {hoveredBairro.nome}
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs">
                <span className="text-[var(--ink-secondary)]">{metricLabel}</span>
                <span className="font-mono-num font-semibold text-[var(--ink)]">
                  {formatMetricValue(metricKey, hoveredBairro[metricKey])}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                <span>Superfície</span>
                <span className="font-mono-num text-[var(--ink-secondary)]">
                  {formatTemp(hoveredBairro.temp_superficie_c)}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                <span>Arborização</span>
                <span className="font-mono-num text-[var(--ink-secondary)]">
                  {formatPct(hoveredBairro.arborizacao_pct)}
                </span>
              </div>
            </>
          ) : viewMode === "zonas" && hoveredZoneData ? (
            <>
              <div className="text-[11px] font-semibold text-[var(--accent-ink)]">
                {hoveredZoneData.count} bairros oficiais
              </div>
              <div className="mt-0.5 font-display text-sm font-bold text-[var(--ink)]">
                Zona {hoveredZoneData.zona}
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs">
                <span className="text-[var(--ink-secondary)]">{metricLabel}</span>
                <span className="font-mono-num font-semibold text-[var(--ink)]">
                  {formatMetricValue(metricKey, hoveredZoneData.value)}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                <span>Moradores</span>
                <span className="font-mono-num text-[var(--ink-secondary)]">
                  {formatInt(hoveredZoneData.pop)} hab.
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="text-[11px] font-semibold text-[var(--ink)]">
                Malha IBGE · 123 bairros
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                {viewMode === "zonas"
                  ? "Clique em uma zona para filtrar."
                  : "Clique em qualquer bairro para abrir a ficha."}
              </p>
            </>
          )}
        </div>

        <span id={helpId} className="sr-only">
          Use as setas do teclado para percorrer os bairros e Enter para abrir a ficha.
        </span>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="group"
          aria-describedby={helpId}
          aria-label={`Mapa térmico de Teresina: ${metricLabel}`}
          className={`h-[340px] w-full select-none sm:h-[460px] ${
            zoom > 1
              ? "cursor-grab touch-none active:cursor-grabbing"
              : "cursor-default touch-pan-y"
          }`}
          onPointerDown={(e) => {
            if (zoom <= 1) return;
            setDragging(true);
            setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            setPan({
              x: Math.max(-260, Math.min(260, e.clientX - dragOrigin.x)),
              y: Math.max(-220, Math.min(220, e.clientY - dragOrigin.y)),
            });
          }}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => {
            setDragging(false);
            setHoveredId(null);
            setHoveredZona(null);
          }}
        >
          <g
            transform={`translate(${width / 2 + pan.x}, ${height / 2 + pan.y}) scale(${zoom}) translate(${-width / 2}, ${-height / 2})`}
          >
            {[...paths]
              .sort((a, b) => {
                const aTop =
                  (viewMode === "zonas"
                    ? hoveredZona === a.zona
                    : hoveredId === a.id || selectedBairroId === a.id)
                    ? 1
                    : 0;
                const bTop =
                  (viewMode === "zonas"
                    ? hoveredZona === b.zona
                    : hoveredId === b.id || selectedBairroId === b.id)
                    ? 1
                    : 0;
                return aTop - bTop;
              })
              .map((item) => {
                const rec = bairroById.get(item.id);
                const zAgg = zoneAgg.get(item.zona);
                const rawVal =
                  viewMode === "zonas"
                    ? (zAgg?.value ?? null)
                    : (rec?.[metricKey] ?? null);
                const norm =
                  typeof rawVal === "number" && maxVal > minVal
                    ? (rawVal - minVal) / (maxVal - minVal)
                    : 0.5;

                const inZona =
                  selectedZona === "Todas" || item.zona === selectedZona;
                const isSelected =
                  viewMode === "bairros"
                    ? selectedBairroId === item.id
                    : selectedZona !== "Todas" && item.zona === selectedZona;
                const isHovered =
                  viewMode === "zonas"
                    ? previewZona === item.zona
                    : previewId === item.id;

                const kbIdx = keyboardPaths.findIndex((p) => p.id === item.id);
                const isKb = kbIdx >= 0;
                const activate = () => {
                  if (viewMode === "zonas") {
                    onSelectZona(selectedZona === item.zona ? "Todas" : item.zona);
                  } else if (rec) {
                    onSelectBairro(rec);
                  }
                };

                const hasPreview =
                  viewMode === "zonas"
                    ? Boolean(previewZona)
                    : Boolean(previewId);

                return (
                  <path
                    key={item.id}
                    data-map-area={isKb ? item.id : undefined}
                    role={isKb ? "button" : undefined}
                    tabIndex={isKb ? (item.id === activeTabStop ? 0 : -1) : undefined}
                    aria-label={
                      isKb
                        ? `${viewMode === "zonas" ? `Zona ${item.zona}` : item.nome}: ${formatMetricValue(metricKey, rawVal)}`
                        : undefined
                    }
                    d={item.d}
                    fill={
                      rawVal === null
                        ? missingFill
                        : interpolateThermal(norm, isDark)
                    }
                    fillOpacity={
                      isHovered
                        ? 1
                        : !inZona
                          ? 0.16
                          : hasPreview
                            ? 0.6
                            : 0.92
                    }
                    stroke={
                      isHovered || isSelected
                        ? activeStroke
                        : inZona
                          ? baseStroke
                          : fadedStroke
                    }
                    strokeWidth={
                      isHovered
                        ? 2.1 / zoom
                        : isSelected
                          ? 1.9 / zoom
                          : 1.05 / zoom
                    }
                    strokeLinejoin="round"
                    className="cursor-pointer transition-[fill,fill-opacity,stroke] duration-150 focus-visible:outline-none"
                    onFocus={
                      isKb
                        ? () => {
                            setTabStopId(item.id);
                            setFocusedId(item.id);
                          }
                        : undefined
                    }
                    onBlur={isKb ? () => setFocusedId(null) : undefined}
                    onKeyDown={
                      isKb ? (e) => handleKey(e, kbIdx, activate) : undefined
                    }
                    onMouseEnter={() => {
                      if (viewMode === "zonas") setHoveredZona(item.zona);
                      else setHoveredId(item.id);
                    }}
                    onClick={activate}
                  />
                );
              })}

            {viewMode === "zonas" &&
              zoneCentroids.map((zc) => {
                const agg = zoneAgg.get(zc.zona);
                return (
                  <g
                    key={zc.zona}
                    aria-hidden="true"
                    transform={`translate(${zc.x}, ${zc.y})`}
                    className="pointer-events-none"
                  >
                    <rect
                      x={-44 / Math.sqrt(zoom)}
                      y={-18 / Math.sqrt(zoom)}
                      width={88 / Math.sqrt(zoom)}
                      height={34 / Math.sqrt(zoom)}
                      rx={8 / Math.sqrt(zoom)}
                      fill={
                        isDark
                          ? "rgba(9, 9, 11, 0.9)"
                          : "rgba(255, 255, 255, 0.94)"
                      }
                      stroke={
                        selectedZona === zc.zona
                          ? "var(--accent)"
                          : "var(--border-strong)"
                      }
                      strokeWidth={1 / Math.sqrt(zoom)}
                    />
                    <text
                      textAnchor="middle"
                      y={-3 / Math.sqrt(zoom)}
                      fill={isDark ? "#FAFAFA" : "#09090B"}
                      fontSize={11 / Math.sqrt(zoom)}
                      fontWeight={700}
                      className="font-display"
                    >
                      {zc.zona}
                    </text>
                    <text
                      textAnchor="middle"
                      y={10 / Math.sqrt(zoom)}
                      fill={isDark ? "#60A5FA" : "#1D4ED8"}
                      fontSize={10 / Math.sqrt(zoom)}
                      fontWeight={600}
                      className="font-mono-num"
                    >
                      {formatShortMetric(metricKey, agg?.value)}
                    </text>
                  </g>
                );
              })}
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[var(--ink-muted)]">{metricLabel}</span>
          <span className="font-mono-num text-[var(--ink-secondary)]">
            {formatShortMetric(metricKey, minVal)}
          </span>
          <div
            className="h-2 w-24 rounded-full border border-[var(--border)] sm:w-32"
            style={{ background: legendGradient }}
          />
          <span className="font-mono-num font-semibold text-[var(--ink)]">
            {formatShortMetric(metricKey, maxVal)}
          </span>
          <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
            <span
              className="inline-block size-2.5 rounded-sm border border-[var(--border-strong)]"
              style={{ background: missingFill }}
              aria-hidden="true"
            />
            Sem pixel
          </span>
        </div>
        <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
          {zoom.toFixed(1)}×{zoom > 1 ? " · Arraste" : ""}
        </span>
      </div>
    </div>
  );
}
