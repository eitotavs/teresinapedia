"use client";

import React, { useId, useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { BairroRecord, TeresinaGeoDataset } from "@/lib/types";
import { formatDecimal, formatInt, formatPct } from "@/lib/format";
import { useTheme } from "@/components/theme/ThemeProvider";

export type BairroMetricKey =
  | "indice_urbano"
  | "esgoto_rede_pct"
  | "agua_rede_pct"
  | "lixo_coletado_pct"
  | "alfabetizacao_pct"
  | "calcada_livre_pct"
  | "temp_superficie_c"
  | "arborizacao_pct"
  | "arborizacao_5plus_pct"
  | "iluminacao_pct"
  | "asfalto_pct"
  | "calcada_pct"
  | "obstaculo_calcada_pct"
  | "rampa_pct"
  | "bueiro_pct"
  | "ponto_onibus_pct"
  | "ciclovia_pct"
  | "populacao";

export type MapViewMode = "bairros" | "zonas";

interface TeresinaChoroplethProps {
  geo: TeresinaGeoDataset;
  bairros: BairroRecord[];
  metricKey: BairroMetricKey;
  metricLabel: string;
  selectedZona: string;
  selectedBairroId: string | null;
  onSelectBairro: (bairro: BairroRecord) => void;
  onSelectZona?: (zona: string) => void;
  viewMode?: MapViewMode;
  onViewModeChange?: (mode: MapViewMode) => void;
  compact?: boolean;
}

const ABS_FIELD_BY_METRIC: Partial<Record<BairroMetricKey, keyof BairroRecord>> = {
  arborizacao_pct: "arborizacao_abs",
  arborizacao_5plus_pct: "arborizacao_5plus_abs",
  iluminacao_pct: "iluminacao_abs",
  asfalto_pct: "asfalto_abs",
  calcada_pct: "calcada_abs",
  obstaculo_calcada_pct: "obstaculo_calcada_abs",
  rampa_pct: "rampa_abs",
  bueiro_pct: "bueiro_abs",
  ponto_onibus_pct: "ponto_onibus_abs",
  ciclovia_pct: "ciclovia_abs",
};

interface ZoneAggregate {
  zona: string;
  bairrosCount: number;
  populacao: number;
  value: number | null;
}

/**
 * Escala cartográfica cirúrgica em azul sobre base neutra:
 * - Dark:  #18181B -> #1E3A8A -> #2563EB -> #60A5FA
 * - Light: #E2E8F0 -> #93C5FD -> #3B82F6 -> #1D4ED8
 */
function interpolateScaleColor(
  t: number,
  isDark: boolean,
  isThermal = false
): string {
  const clamped = Math.max(0, Math.min(1, t));
  const stops: [number, [number, number, number]][] = isThermal
    ? isDark
      ? [
          [0.0, [30, 64, 175]],    // #1E40AF (mais ameno)
          [0.35, [59, 130, 246]],  // #3B82F6
          [0.68, [245, 158, 11]],  // #F59E0B
          [1.0, [239, 68, 68]],    // #EF4444 (mais quente)
        ]
      : [
          [0.0, [59, 130, 246]],   // #3B82F6 (mais ameno)
          [0.38, [147, 197, 253]], // #93C5FD
          [0.7, [245, 158, 11]],   // #F59E0B
          [1.0, [220, 38, 38]],    // #DC2626 (mais quente)
        ]
    : isDark
    ? [
        [0.0, [24, 24, 27]],     // #18181B
        [0.35, [30, 58, 138]],   // #1E3A8A
        [0.7, [37, 99, 235]],    // #2563EB
        [1.0, [96, 165, 250]],   // #60A5FA
      ]
    : [
        [0.0, [226, 232, 240]],  // #E2E8F0
        [0.35, [147, 197, 253]], // #93C5FD
        [0.7, [59, 130, 246]],   // #3B82F6
        [1.0, [29, 78, 216]],    // #1D4ED8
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
  return isThermal ? "#EF4444" : isDark ? "#60A5FA" : "#1D4ED8";
}

function computeZoneValue(items: BairroRecord[], metricKey: BairroMetricKey): number | null {
  if (!items.length) return null;
  if (metricKey === "populacao") {
    return items.reduce((acc, b) => acc + b.populacao, 0);
  }

  const totalEntorno = items.reduce((acc, b) => acc + b.domicilios_entorno, 0);
  if (totalEntorno <= 0) return null;

  if (metricKey === "indice_urbano") {
    const weighted = items.filter(
      (b) => b.iqv_elegivel !== false && typeof b.indice_urbano === "number"
    );
    if (!weighted.length) return null;
    const wSum = weighted.reduce(
      (acc, b) => acc + Number(b.indice_urbano) * Math.max(1, b.populacao),
      0
    );
    const wTot = weighted.reduce((acc, b) => acc + Math.max(1, b.populacao), 0);
    return Number((wSum / wTot).toFixed(1));
  }

  const absField = ABS_FIELD_BY_METRIC[metricKey];
  if (absField) {
    const total = items.reduce((s, b) => s + Number(b[absField] ?? 0), 0);
    return Number(((total / totalEntorno) * 100).toFixed(2));
  }

  const vals = items
    .map((b) => b[metricKey])
    .filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function TeresinaChoropleth({
  geo,
  bairros,
  metricKey,
  metricLabel,
  selectedZona,
  selectedBairroId,
  onSelectBairro,
  onSelectZona,
  viewMode,
  onViewModeChange,
  compact = false,
}: TeresinaChoroplethProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const instructionsId = useId();
  const [tabStopId, setTabStopId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const [internalMode, setInternalMode] = useState<MapViewMode>("bairros");
  const activeMode = viewMode ?? internalMode;

  const setMode = (next: MapViewMode) => {
    if (onViewModeChange) onViewModeChange(next);
    else setInternalMode(next);
    setHoveredId(null);
    setHoveredZona(null);
    setFocusedId(null);
  };

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredZona, setHoveredZona] = useState<string | null>(null);

  const width = 680;
  const height = 520;

  const bairroById = useMemo(() => {
    const map = new Map<string, BairroRecord>();
    for (const b of bairros) map.set(b.id, b);
    return map;
  }, [bairros]);

  const zoneAggregates = useMemo(() => {
    const grouped = new Map<string, BairroRecord[]>();
    for (const b of bairros) {
      const list = grouped.get(b.zona) ?? [];
      list.push(b);
      grouped.set(b.zona, list);
    }
    const result = new Map<string, ZoneAggregate>();
    for (const [zonaName, list] of grouped.entries()) {
      result.set(zonaName, {
        zona: zonaName,
        bairrosCount: list.length,
        populacao: list.reduce((acc, b) => acc + b.populacao, 0),
        value: computeZoneValue(list, metricKey),
      });
    }
    return result;
  }, [bairros, metricKey]);

  const { minVal, maxVal } = useMemo(() => {
    const vals: number[] = [];
    if (activeMode === "zonas") {
      for (const agg of zoneAggregates.values()) {
        if (typeof agg.value === "number" && !Number.isNaN(agg.value)) {
          vals.push(agg.value);
        }
      }
    } else {
      for (const b of bairros) {
        const v = b[metricKey];
        if (typeof v === "number" && !Number.isNaN(v)) vals.push(v);
      }
    }
    if (!vals.length) return { minVal: 0, maxVal: 100 };
    return { minVal: Math.min(...vals), maxVal: Math.max(...vals) };
  }, [activeMode, bairros, metricKey, zoneAggregates]);

  const { paths, zoneCentroids } = useMemo(() => {
    const fc = geo.bairros as unknown as GeoJSON.FeatureCollection;
    const projection = geoMercator().fitExtent(
      [
        [24, 24],
        [width - 24, height - 24],
      ],
      fc
    );
    const pathGen = geoPath().projection(projection);

    const accCentroids = new Map<
      string,
      { sumX: number; sumY: number; sumWeight: number }
    >();

    const computedPaths = geo.bairros.features.map((feat) => {
      const gFeat = feat as unknown as GeoJSON.Feature;
      const d = pathGen(gFeat) ?? "";
      const c = pathGen.centroid(gFeat);
      const area = pathGen.area(gFeat);

      if (
        Number.isFinite(c[0]) &&
        Number.isFinite(c[1]) &&
        Number.isFinite(area) &&
        area > 0
      ) {
        const z = feat.properties.zona;
        const curr = accCentroids.get(z) ?? { sumX: 0, sumY: 0, sumWeight: 0 };
        curr.sumX += c[0] * area;
        curr.sumY += c[1] * area;
        curr.sumWeight += area;
        accCentroids.set(z, curr);
      }

      return {
        id: feat.properties.id,
        nome: feat.properties.nome,
        zona: feat.properties.zona,
        d,
      };
    });

    const centroids: { zona: string; x: number; y: number }[] = [];
    for (const [z, acc] of accCentroids.entries()) {
      if (acc.sumWeight > 0) {
        centroids.push({
          zona: z,
          x: Math.round(acc.sumX / acc.sumWeight),
          y: Math.round(acc.sumY / acc.sumWeight),
        });
      }
    }

    return { paths: computedPaths, zoneCentroids: centroids };
  }, [geo]);

  const keyboardPaths = useMemo(() => {
    const collator = new Intl.Collator("pt-BR");
    const available = paths
      .filter((item) => item.d && bairroById.has(item.id))
      .sort((a, b) => collator.compare(a.nome, b.nome));
    if (activeMode !== "zonas" || !onSelectZona) return available;

    const byZone = new Map(available.map((item) => [item.zona, item]));
    return [...byZone.values()].sort((a, b) => collator.compare(a.zona, b.zona));
  }, [activeMode, bairroById, onSelectZona, paths]);

  const currentTabStop = keyboardPaths.some((item) => item.id === tabStopId)
    ? tabStopId
    : keyboardPaths[0]?.id;
  const focusedPath = paths.find((item) => item.id === focusedId);
  const previewBairroId = hoveredId ?? focusedPath?.id;
  const previewZone = hoveredZona ?? focusedPath?.zona;

  const eligibleCount = useMemo(
    () => bairros.filter((b) => b.iqv_elegivel !== false).length,
    [bairros]
  );

  const hoveredBairro = previewBairroId ? bairroById.get(previewBairroId) ?? null : null;
  const hoveredZoneAgg = previewZone ? zoneAggregates.get(previewZone) ?? null : null;

  const formatMetric = (v: number | null | undefined) => {
    if (v === null || v === undefined) return "Sem dado";
    if (metricKey === "populacao") return `${formatInt(v)} hab.`;
    if (metricKey === "indice_urbano") return `${formatDecimal(v, 1)} / 100`;
    if (metricKey === "temp_superficie_c") return `${formatDecimal(v, 1)}°C`;
    return formatPct(v, 1);
  };

  const formatShortValue = (v: number | null | undefined) => {
    if (v === null || v === undefined) return "—";
    if (metricKey === "populacao") return `${Math.round(v / 1000)}k`;
    if (metricKey === "indice_urbano") return formatDecimal(v, 1);
    if (metricKey === "temp_superficie_c") return `${formatDecimal(v, 1)}°C`;
    return `${formatDecimal(v, 0)}%`;
  };

  const formatLegendEnd = (v: number) => {
    if (metricKey === "populacao") return formatInt(v);
    if (metricKey === "indice_urbano") return formatDecimal(v, 1);
    if (metricKey === "temp_superficie_c") return `${formatDecimal(v, 1)}°C`;
    return `${formatDecimal(v, 0)}%`;
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    setDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    setPan({
      x: Math.max(-280, Math.min(280, e.clientX - dragStart.x)),
      y: Math.max(-240, Math.min(240, e.clientY - dragStart.y)),
    });
  };

  const onPointerUp = () => setDragging(false);

  const isThermal = metricKey === "temp_superficie_c";
  const legendGradient = isThermal
    ? isDark
      ? "linear-gradient(90deg, #1E40AF 0%, #3B82F6 35%, #F59E0B 68%, #EF4444 100%)"
      : "linear-gradient(90deg, #3B82F6 0%, #93C5FD 38%, #F59E0B 70%, #DC2626 100%)"
    : isDark
    ? "linear-gradient(90deg, #18181B 0%, #1E3A8A 35%, #2563EB 70%, #60A5FA 100%)"
    : "linear-gradient(90deg, #E2E8F0 0%, #93C5FD 35%, #3B82F6 70%, #1D4ED8 100%)";

  const missingFill = isDark ? "#18181B" : "#E5DFD3";
  const baseStroke = isDark ? "rgba(9, 9, 11, 0.82)" : "rgba(250, 247, 241, 0.94)";
  const fadedStroke = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)";
  const zoneInnerStroke = isDark ? "rgba(9, 9, 11, 0.45)" : "rgba(255, 255, 255, 0.55)";
  const hoverStroke = isDark ? "#FFFFFF" : "#09090B";

  const handleAreaKey = (
    event: React.KeyboardEvent<SVGPathElement>,
    areaIndex: number,
    select: () => void,
  ) => {
    let nextIndex: number;
    switch (event.key) {
      case "Enter":
      case " ":
        event.preventDefault();
        select();
        return;
      case "ArrowDown":
      case "ArrowRight":
        nextIndex = (areaIndex + 1) % keyboardPaths.length;
        break;
      case "ArrowUp":
      case "ArrowLeft":
        nextIndex = (areaIndex + keyboardPaths.length - 1) % keyboardPaths.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = keyboardPaths.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextId = keyboardPaths[nextIndex].id;
    event.currentTarget.ownerSVGElement
      ?.querySelector<SVGPathElement>(`[data-map-area="${nextId}"]`)
      ?.focus();
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]">
      {/* Barra superior interna: Toggle Bairros / Zonas + Zoom */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2">
        <div
          role="group"
          aria-label="Modo de visualização do mapa"
          className="inline-flex rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[11px]"
        >
          <button
            type="button"
            onClick={() => setMode("bairros")}
            aria-pressed={activeMode === "bairros"}
            className={`cursor-pointer rounded-full px-3 py-1 font-medium transition-colors ${
              activeMode === "bairros"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            Bairros ({bairros.length})
          </button>
          <button
            type="button"
            onClick={() => setMode("zonas")}
            aria-pressed={activeMode === "zonas"}
            className={`cursor-pointer rounded-full px-3 py-1 font-medium transition-colors ${
              activeMode === "zonas"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            Zonas (5)
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.4, +(z + 0.4).toFixed(1)))}
            aria-label="Aproximar mapa"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => {
                const next = Math.max(1, +(z - 0.4).toFixed(1));
                if (next === 1) setPan({ x: 0, y: 0 });
                return next;
              })
            }
            aria-label="Afastar mapa"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Resetar enquadramento"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Área do mapa + HUD flutuante */}
      <div className="relative">
        {/* Selo editorial MAPA TERESINA no topo direito */}
        <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 py-1.5 shadow-sm backdrop-blur-md">
          <span
            className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
            aria-hidden="true"
          />
          <span className="font-display text-[11px] font-semibold tracking-tight text-[var(--ink)]">
            Mapa de Teresina
          </span>
        </div>

        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[248px] rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 py-2.5 shadow-sm backdrop-blur-md">
          {activeMode === "bairros" && hoveredBairro ? (
            <>
              <div className="text-[11px] font-medium text-[var(--accent-ink)]">
                Zona {hoveredBairro.zona} ·{" "}
                {hoveredBairro.iqv_elegivel === false
                  ? "Fora do ranking"
                  : `#${hoveredBairro.rank_indice_geral ?? "—"} de ${eligibleCount}`}
              </div>
              <div className="font-display mt-0.5 truncate text-sm font-bold text-[var(--ink)]">
                {hoveredBairro.nome}
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-3 text-xs">
                <span className="text-[var(--ink-secondary)]">{metricLabel}</span>
                <span className="tabular-nums font-mono font-semibold text-[var(--accent-ink)]">
                  {metricKey === "indice_urbano" &&
                  hoveredBairro.iqv_elegivel === false
                    ? "Amostra insuf."
                    : formatMetric(hoveredBairro[metricKey])}
                </span>
              </div>
              {hoveredBairro.iqv_cobertura_parcial && (
                <div className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">
                  Clima parcial (sem pixel Landsat)
                </div>
              )}
              <div className="mt-0.5 flex items-baseline justify-between gap-3 text-[11px] text-[var(--ink-muted)]">
                <span>População</span>
                <span className="tabular-nums font-mono text-[var(--ink-secondary)]">
                  {formatInt(hoveredBairro.populacao)} hab.
                </span>
              </div>
            </>
          ) : activeMode === "zonas" && hoveredZoneAgg ? (
            <>
              <div className="text-[11px] font-medium text-[var(--accent-ink)]">
                {hoveredZoneAgg.bairrosCount} bairros oficiais
              </div>
              <div className="font-display mt-0.5 text-sm font-bold text-[var(--ink)]">
                Zona {hoveredZoneAgg.zona}
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-3 text-xs">
                <span className="text-[var(--ink-secondary)]">{metricLabel}</span>
                <span className="tabular-nums font-mono font-semibold text-[var(--accent-ink)]">
                  {formatMetric(hoveredZoneAgg.value)}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-3 text-[11px] text-[var(--ink-muted)]">
                <span>Moradores</span>
                <span className="tabular-nums font-mono text-[var(--ink-secondary)]">
                  {formatInt(hoveredZoneAgg.populacao)} hab.
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="text-[11px] font-medium text-[var(--ink)]">
                {activeMode === "zonas"
                  ? "5 Zonas de Teresina"
                  : `Malha IBGE · ${bairros.length} bairros`}
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                {activeMode === "zonas"
                  ? "Selecione uma zona para filtrar."
                  : "Selecione um bairro para abrir a ficha."}
              </p>
            </>
          )}
        </div>

        <span id={instructionsId} className="sr-only">
          Use as setas para percorrer o mapa e Enter para selecionar.
        </span>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="group"
          aria-describedby={instructionsId}
          aria-label={`Mapa de Teresina mostrando ${metricLabel} por ${
            activeMode === "zonas" ? "zona" : "bairro"
          }`}
          className={`w-full select-none ${
            compact ? "h-[330px] sm:h-[395px]" : "h-[390px] sm:h-[480px]"
          } ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-default"}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => {
            setDragging(false);
            setHoveredId(null);
            setHoveredZona(null);
          }}
        >
          <g
            transform={`translate(${width / 2 + pan.x}, ${
              height / 2 + pan.y
            }) scale(${zoom}) translate(${-width / 2}, ${-height / 2})`}
          >
            {[...paths]
              .sort((a, b) => {
                const aTop =
                  (activeMode === "zonas"
                    ? hoveredZona === a.zona
                    : hoveredId === a.id) ||
                  (activeMode === "bairros" && selectedBairroId === a.id)
                    ? 1
                    : 0;
                const bTop =
                  (activeMode === "zonas"
                    ? hoveredZona === b.zona
                    : hoveredId === b.id) ||
                  (activeMode === "bairros" && selectedBairroId === b.id)
                    ? 1
                    : 0;
                return aTop - bTop;
              })
              .map((item) => {
              const rec = bairroById.get(item.id);
              const zoneAgg = zoneAggregates.get(item.zona);
              const rawVal =
                activeMode === "zonas"
                  ? zoneAgg?.value ?? null
                  : rec
                  ? rec[metricKey]
                  : null;

              const norm =
                typeof rawVal === "number" && maxVal > minVal
                  ? (rawVal - minVal) / (maxVal - minVal)
                  : 0.5;

              const inZona =
                selectedZona === "Todas" || item.zona === selectedZona;
              const isSelected =
                activeMode === "bairros"
                  ? selectedBairroId === item.id
                  : selectedZona !== "Todas" && item.zona === selectedZona;
              const isHovered =
                activeMode === "zonas"
                  ? previewZone === item.zona
                  : previewBairroId === item.id;
              const areaIndex = keyboardPaths.findIndex((area) => area.id === item.id);
              const keyboardArea = areaIndex >= 0;
              const zoneControl = activeMode === "zonas" && Boolean(onSelectZona);
              const label = zoneControl ? `Zona ${item.zona}` : item.nome;
              const selectArea = () => {
                if (activeMode === "zonas" && onSelectZona) {
                  onSelectZona(selectedZona === item.zona ? "Todas" : item.zona);
                } else if (rec) {
                  onSelectBairro(rec);
                }
              };

              const baseFill =
                rawVal === null || rawVal === undefined
                  ? missingFill
                  : interpolateScaleColor(norm, isDark, isThermal);

              const fill = baseFill;
              const hasActivePreview =
                activeMode === "zonas"
                  ? Boolean(previewZone)
                  : Boolean(previewBairroId);

              const stroke = isSelected
                ? hoverStroke
                : isHovered
                ? hoverStroke
                : activeMode === "zonas"
                ? zoneInnerStroke
                : inZona
                ? baseStroke
                : fadedStroke;

              const strokeWidth = isHovered
                ? 2.2 / zoom
                : isSelected
                ? 2.0 / zoom
                : activeMode === "zonas"
                ? 0.7 / zoom
                : 1.15 / zoom;

              return (
                <path
                  key={item.id}
                  data-map-area={keyboardArea ? item.id : undefined}
                  role={keyboardArea ? "button" : undefined}
                  aria-hidden={keyboardArea ? undefined : true}
                  aria-pressed={keyboardArea && zoneControl ? isSelected : undefined}
                  aria-label={keyboardArea ? `${label}, ${metricLabel}: ${formatMetric(rawVal)}` : undefined}
                  tabIndex={keyboardArea ? (item.id === currentTabStop ? 0 : -1) : undefined}
                  d={item.d}
                  fill={fill}
                  fillOpacity={
                    isHovered
                      ? 1
                      : !inZona
                      ? 0.16
                      : hasActivePreview
                      ? 0.58
                      : 0.94
                  }
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-[fill,fill-opacity,stroke] duration-150 focus-visible:stroke-[var(--ink)] focus-visible:outline-none focus-visible:[stroke-width:2.5px]"
                  onFocus={keyboardArea ? () => {
                    setTabStopId(item.id);
                    setFocusedId(item.id);
                  } : undefined}
                  onBlur={keyboardArea ? () => setFocusedId(null) : undefined}
                  onKeyDown={keyboardArea ? (event) => handleAreaKey(event, areaIndex, selectArea) : undefined}
                  onMouseEnter={() => {
                    if (activeMode === "zonas") setHoveredZona(item.zona);
                    else setHoveredId(item.id);
                  }}
                  onClick={selectArea}
                />
              );
            })}

            {/* Rótulos limpos das 5 zonas no centroide visual */}
            {activeMode === "zonas" &&
              zoneCentroids.map((zc) => {
                const agg = zoneAggregates.get(zc.zona);
                const isZoneHovered = hoveredZona === zc.zona;
                const isZoneSelected = selectedZona === zc.zona;
                const labelVal = formatShortValue(agg?.value);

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
                      fill={isDark ? "rgba(9, 9, 11, 0.88)" : "rgba(255, 255, 255, 0.92)"}
                      stroke={
                        isZoneSelected || isZoneHovered
                          ? "var(--accent)"
                          : isDark
                          ? "rgba(255, 255, 255, 0.16)"
                          : "rgba(15, 23, 42, 0.14)"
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
                      className="font-mono tabular-nums"
                    >
                      {labelVal}
                    </text>
                  </g>
                );
              })}
          </g>
        </svg>
      </div>

      {/* Legenda de escala limpa */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="text-[var(--ink-muted)]">{metricLabel}</span>
          <span className="tabular-nums font-mono text-[var(--ink-secondary)]">
            {formatLegendEnd(minVal)}
          </span>
          <div
            className="h-2 w-24 rounded-full border border-[var(--border)] sm:w-32"
            style={{ background: legendGradient }}
          />
          <span className="tabular-nums font-mono font-semibold text-[var(--accent-ink)]">
            {formatLegendEnd(maxVal)}
          </span>
        </div>

        <span className="tabular-nums font-mono text-[10px] text-[var(--ink-muted)]">
          {zoom.toFixed(1)}×{zoom > 1 ? " · Arraste" : ""}
        </span>
      </div>
    </div>
  );
}
