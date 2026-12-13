"use client";

import React, { useEffect, useMemo, useState } from "react";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { Compass, Minus, Plus, RotateCcw } from "lucide-react";
import type { BairroRecord, TeresinaGeoDataset } from "@/lib/types";
import type { BairroMetricKey } from "@/components/viz/TeresinaChoropleth";
import { formatDecimal, formatInt, formatPct } from "@/lib/format";
import { useTheme } from "@/components/theme/ThemeProvider";

interface BairroZoomMapProps {
  geo: TeresinaGeoDataset;
  bairros: BairroRecord[];
  selectedBairro: BairroRecord;
  metricKey: BairroMetricKey;
  metricLabel: string;
  onSelectBairro: (bairro: BairroRecord) => void;
  compact?: boolean;
}

function interpolateZoomColor(
  t: number,
  isDark: boolean,
  isThermal = false
): string {
  const clamped = Math.max(0, Math.min(1, t));
  const stops: [number, [number, number, number]][] = isThermal
    ? isDark
      ? [
          [0.0, [30, 64, 175]],
          [0.35, [59, 130, 246]],
          [0.68, [245, 158, 11]],
          [1.0, [239, 68, 68]],
        ]
      : [
          [0.0, [59, 130, 246]],
          [0.38, [147, 197, 253]],
          [0.7, [245, 158, 11]],
          [1.0, [220, 38, 38]],
        ]
    : isDark
    ? [
        [0.0, [30, 41, 59]],
        [0.4, [30, 58, 138]],
        [0.75, [37, 99, 235]],
        [1.0, [96, 165, 250]],
      ]
    : [
        [0.0, [203, 213, 225]],
        [0.4, [147, 197, 253]],
        [0.75, [59, 130, 246]],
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
  return isThermal ? "#EF4444" : isDark ? "#60A5FA" : "#1D4ED8";
}

export function BairroZoomMap({
  geo,
  bairros,
  selectedBairro,
  metricKey,
  metricLabel,
  onSelectBairro,
  compact = false,
}: BairroZoomMapProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Reseta zoom e pan suavemente sempre que o bairro selecionado mudar
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setHoveredId(null);
  }, [selectedBairro.id]);

  const width = 760;
  const height = compact ? 300 : 620;

  const bairroById = useMemo(() => {
    const m = new Map<string, BairroRecord>();
    for (const b of bairros) m.set(b.id, b);
    return m;
  }, [bairros]);

  const { minVal, maxVal } = useMemo(() => {
    const vals: number[] = [];
    for (const b of bairros) {
      const v = b[metricKey];
      if (typeof v === "number" && !Number.isNaN(v)) vals.push(v);
    }
    if (!vals.length) return { minVal: 0, maxVal: 100 };
    return { minVal: Math.min(...vals), maxVal: Math.max(...vals) };
  }, [bairros, metricKey]);

  const formatVal = (v: number | null | undefined, ineligible?: boolean) => {
    if (metricKey === "indice_urbano" && ineligible) return "Amostra insuf.";
    if (v === null || v === undefined) return "Sem dado";
    if (metricKey === "populacao") return `${formatInt(v)} hab.`;
    if (metricKey === "indice_urbano") return `${formatDecimal(v, 1)} / 100`;
    if (metricKey === "temp_superficie_c") return `${formatDecimal(v, 1)}°C`;
    return formatPct(v, 1);
  };

  // Projeção focada no bairro selecionado (ocupando ~48% do quadro central para exibir vizinhos ao redor)
  const { items, selectedCenter, neighborLabels } = useMemo(() => {
    const selectedFeat = geo.bairros.features.find(
      (f) => f.properties.id === selectedBairro.id
    );
    const fitTarget = (selectedFeat ?? geo.bairros) as unknown as GeoPermissibleObjects;

    const padX = compact ? width * 0.28 : width * 0.26;
    const padY = compact ? height * 0.22 : height * 0.25;

    const projection = geoMercator().fitExtent(
      [
        [padX, padY],
        [width - padX, height - padY],
      ],
      fitTarget
    );
    const pathGen = geoPath().projection(projection);

    let selCenter: [number, number] = [width / 2, height / 2];

    const computed = geo.bairros.features.map((feat) => {
      const gFeat = feat as unknown as GeoJSON.Feature;
      const d = pathGen(gFeat) ?? "";
      const c = pathGen.centroid(gFeat);
      const isSelected = feat.properties.id === selectedBairro.id;
      if (isSelected && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
        selCenter = [c[0], c[1]];
      }
      return {
        id: feat.properties.id,
        nome: feat.properties.nome,
        zona: feat.properties.zona,
        d,
        cx: Number.isFinite(c[0]) ? c[0] : -9999,
        cy: Number.isFinite(c[1]) ? c[1] : -9999,
        isSelected,
      };
    });

    // Vizinhos visíveis dentro da janela, mais próximos do centro do bairro selecionado
    const visibleNeighbors = computed
      .filter(
        (it) =>
          !it.isSelected &&
          it.cx > 48 &&
          it.cx < width - 48 &&
          it.cy > 48 &&
          it.cy < height - 48
      )
      .map((it) => ({
        ...it,
        dist: Math.hypot(it.cx - selCenter[0], it.cy - selCenter[1]),
      }))
      .sort((a, b) => a.dist - b.dist);

    // Evita sobreposição de rótulos entre vizinhos próximos
    const placed: typeof visibleNeighbors = [];
    const minLabelDist = compact ? 90 : 78;
    for (const cand of visibleNeighbors) {
      if (placed.length >= (compact ? 4 : 9)) break;
      if (cand.dist < (compact ? 58 : 72)) continue;
      const tooClose = placed.some(
        (p) => Math.hypot(p.cx - cand.cx, p.cy - cand.cy) < minLabelDist
      );
      if (!tooClose) placed.push(cand);
    }

    return {
      items: computed,
      selectedCenter: selCenter,
      neighborLabels: placed,
    };
  }, [geo, selectedBairro.id, width, height, compact]);

  // Mini-mapa localizador (Teresina inteira no canto inferior direito)
  const miniMap = useMemo(() => {
    if (compact) return null;
    const mw = 116;
    const mh = 116;
    const fc = geo.bairros as unknown as GeoJSON.FeatureCollection;
    const proj = geoMercator().fitExtent(
      [
        [8, 8],
        [mw - 8, mh - 8],
      ],
      fc
    );
    const pg = geoPath().projection(proj);
    let selPt: [number, number] = [mw / 2, mh / 2];
    const paths = geo.bairros.features.map((feat) => {
      const gFeat = feat as unknown as GeoJSON.Feature;
      const isSelected = feat.properties.id === selectedBairro.id;
      if (isSelected) {
        const c = pg.centroid(gFeat);
        if (Number.isFinite(c[0]) && Number.isFinite(c[1])) {
          selPt = [c[0], c[1]];
        }
      }
      return {
        id: feat.properties.id,
        d: pg(gFeat) ?? "",
        isSelected,
        inZona: feat.properties.zona === selectedBairro.zona,
      };
    });
    return { mw, mh, paths, selPt };
  }, [geo, selectedBairro.id, selectedBairro.zona, compact]);

  const hoveredBairro = hoveredId ? bairroById.get(hoveredId) ?? null : null;
  const isThermal = metricKey === "temp_superficie_c";

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    setDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    setPan({
      x: Math.max(-360, Math.min(360, e.clientX - dragStart.x)),
      y: Math.max(-320, Math.min(320, e.clientY - dragStart.y)),
    });
  };

  const onPointerUp = () => setDragging(false);

  const selectedFill = (() => {
    const v = selectedBairro[metricKey];
    if (typeof v !== "number" || Number.isNaN(v)) {
      return isDark ? "#3B82F6" : "#2563EB";
    }
    const norm = maxVal > minVal ? (v - minVal) / (maxVal - minVal) : 0.7;
    return interpolateZoomColor(Math.max(0.45, norm), isDark, isThermal);
  })();

  return (
    <div
      className={`relative flex flex-col overflow-hidden border border-[var(--border-strong)] bg-[var(--bg)] shadow-2xl ${
        compact ? "rounded-2xl" : "h-full w-full rounded-2xl"
      }`}
    >
      {/* Barra superior do mapa em zoom */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
            <Compass className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="truncate font-mono text-[10px] font-semibold tracking-[0.1em] text-[var(--accent-ink)] uppercase">
              Zoom territorial · Zona {selectedBairro.zona}
            </div>
            <div className="truncate text-xs text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink)]">{selectedBairro.nome}</strong>
              {selectedBairro.area_km2
                ? ` · ${formatDecimal(selectedBairro.area_km2, 2)} km²`
                : ""}
              {!compact ? " · Clique em um vizinho para trocar" : ""}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.0, +(z + 0.35).toFixed(2)))}
            aria-label="Aproximar bairro"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.55, +(z - 0.35).toFixed(2)))
            }
            aria-label="Afastar bairro"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Centralizar no bairro"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Área do SVG ampliado */}
      <div className="relative flex-1 overflow-hidden">
        {/* HUD flutuante do vizinho sob o mouse */}
        {!compact && hoveredBairro && hoveredBairro.id !== selectedBairro.id && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[240px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]/95 px-3 py-2 shadow-lg backdrop-blur-sm">
            <div className="font-mono text-[10px] font-medium text-[var(--ink-muted)] uppercase">
              Vizinho · Zona {hoveredBairro.zona}
            </div>
            <div className="font-display mt-0.5 truncate text-sm font-bold text-[var(--ink)]">
              {hoveredBairro.nome}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-3 text-xs">
              <span className="text-[var(--ink-secondary)]">{metricLabel}</span>
              <span className="tabular-nums font-mono font-semibold text-[var(--accent-ink)]">
                {formatVal(
                  hoveredBairro[metricKey],
                  hoveredBairro.iqv_elegivel === false
                )}
              </span>
            </div>
            <div className="mt-0.5 text-[10px] text-[var(--accent-ink)]">
              Clique para abrir esta ficha →
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Mapa ampliado do bairro ${selectedBairro.nome} e seus vizinhos em Teresina`}
          className={`w-full select-none ${
            compact ? "h-[215px]" : "h-full min-h-[380px]"
          } cursor-grab active:cursor-grabbing`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => {
            setDragging(false);
            setHoveredId(null);
          }}
        >
          <defs>
            <filter
              id="bairro-spotlight-glow"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="5"
                floodColor={isThermal ? "#F59E0B" : "#3B82F6"}
                floodOpacity={isDark ? "0.55" : "0.35"}
              />
            </filter>
          </defs>

          <g
            transform={`translate(${width / 2 + pan.x}, ${
              height / 2 + pan.y
            }) scale(${zoom}) translate(${-width / 2}, ${-height / 2})`}
          >
            {/* Primeiro desenha todos os bairros vizinhos em plano de fundo */}
            {items
              .filter((it) => !it.isSelected)
              .sort((a, b) => (hoveredId === a.id ? 1 : 0) - (hoveredId === b.id ? 1 : 0))
              .map((it) => {
                const rec = bairroById.get(it.id);
                const rawVal = rec ? rec[metricKey] : null;
                const norm =
                  typeof rawVal === "number" && maxVal > minVal
                    ? (rawVal - minVal) / (maxVal - minVal)
                    : 0.3;
                const isHovered = hoveredId === it.id;
                const baseFill =
                  rawVal === null || rawVal === undefined
                    ? isDark
                      ? "#18181B"
                      : "#E2E8F0"
                    : interpolateZoomColor(norm, isDark, isThermal);
                const fill = isHovered
                  ? isThermal
                    ? "#22D3EE"
                    : "#F59E0B"
                  : baseFill;

                return (
                  <path
                    key={it.id}
                    d={it.d}
                    fill={fill}
                    fillOpacity={isHovered ? 0.95 : isDark ? 0.34 : 0.42}
                    stroke={
                      isHovered
                        ? isDark
                          ? "#FFFFFF"
                          : "#09090B"
                        : isDark
                        ? "rgba(9, 9, 11, 0.8)"
                        : "rgba(255, 255, 255, 0.9)"
                    }
                    strokeWidth={(isHovered ? 2.0 : 1.1) / zoom}
                    strokeLinejoin="round"
                    className="cursor-pointer transition-[fill,fill-opacity,stroke] duration-150"
                    onMouseEnter={() => setHoveredId(it.id)}
                    onClick={() => {
                      if (rec) onSelectBairro(rec);
                    }}
                  />
                );
              })}

            {/* Depois desenha o bairro selecionado por cima com destaque total */}
            {items
              .filter((it) => it.isSelected)
              .map((it) => (
                <path
                  key={it.id}
                  d={it.d}
                  fill={selectedFill}
                  fillOpacity={0.96}
                  stroke={isDark ? "#FFFFFF" : "#09090B"}
                  strokeWidth={2.4 / zoom}
                  filter="url(#bairro-spotlight-glow)"
                />
              ))}

            {/* Rótulos suaves dos bairros vizinhos imediatos */}
            {neighborLabels.map((nb) => (
              <text
                key={`lbl-${nb.id}`}
                x={nb.cx}
                y={nb.cy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={10.5 / Math.sqrt(zoom)}
                fontWeight={500}
                fill={
                  hoveredId === nb.id
                    ? isDark
                      ? "#FAFAFA"
                      : "#09090B"
                    : isDark
                    ? "rgba(250,250,250,0.52)"
                    : "rgba(15,23,42,0.55)"
                }
                className="pointer-events-none select-none"
              >
                {nb.nome}
              </text>
            ))}

            {/* Etiqueta central do bairro selecionado */}
            <g
              transform={`translate(${selectedCenter[0]}, ${selectedCenter[1]})`}
              className="pointer-events-none"
            >
              <rect
                x={-82 / Math.sqrt(zoom)}
                y={-22 / Math.sqrt(zoom)}
                width={164 / Math.sqrt(zoom)}
                height={42 / Math.sqrt(zoom)}
                rx={10 / Math.sqrt(zoom)}
                fill={
                  isDark ? "rgba(9, 9, 11, 0.90)" : "rgba(255, 255, 255, 0.94)"
                }
                stroke={isThermal ? "#F59E0B" : "#3B82F6"}
                strokeWidth={1.3 / Math.sqrt(zoom)}
              />
              <text
                textAnchor="middle"
                y={-4 / Math.sqrt(zoom)}
                fill={isDark ? "#FAFAFA" : "#09090B"}
                fontSize={12 / Math.sqrt(zoom)}
                fontWeight={700}
                className="font-display"
              >
                {selectedBairro.nome.length > 20
                  ? `${selectedBairro.nome.slice(0, 19)}…`
                  : selectedBairro.nome}
              </text>
              <text
                textAnchor="middle"
                y={12 / Math.sqrt(zoom)}
                fill={isThermal ? "#F59E0B" : isDark ? "#60A5FA" : "#1D4ED8"}
                fontSize={10.5 / Math.sqrt(zoom)}
                fontWeight={600}
                className="font-mono tabular-nums"
              >
                {formatVal(
                  selectedBairro[metricKey],
                  selectedBairro.iqv_elegivel === false
                )}
              </text>
            </g>
          </g>
        </svg>

        {/* Mini-mapa localizador (onde fica em Teresina) */}
        {miniMap && (
          <div className="pointer-events-none absolute right-3 bottom-3 z-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]/92 p-2 shadow-md backdrop-blur-sm">
            <div className="mb-1 text-center font-mono text-[9px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
              Em Teresina
            </div>
            <svg
              width={miniMap.mw}
              height={miniMap.mh}
              viewBox={`0 0 ${miniMap.mw} ${miniMap.mh}`}
              aria-hidden="true"
            >
              {miniMap.paths.map((p) => (
                <path
                  key={p.id}
                  d={p.d}
                  fill={
                    p.isSelected
                      ? "#3B82F6"
                      : p.inZona
                      ? isDark
                        ? "rgba(59,130,246,0.28)"
                        : "rgba(37,99,235,0.22)"
                      : isDark
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(15,23,42,0.10)"
                  }
                  stroke={
                    p.isSelected
                      ? isDark
                        ? "#FFFFFF"
                        : "#09090B"
                      : "none"
                  }
                  strokeWidth={p.isSelected ? 1.1 : 0}
                />
              ))}
              <circle
                cx={miniMap.selPt[0]}
                cy={miniMap.selPt[1]}
                r={5.5}
                fill="none"
                stroke="#3B82F6"
                strokeWidth={1.5}
                opacity={0.9}
              />
            </svg>
          </div>
        )}
      </div>

      {/* Rodapé informativo */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2 font-mono text-[10px] text-[var(--ink-muted)]">
          <span>
            Indicador ativo:{" "}
            <strong className="text-[var(--ink-secondary)]">
              {metricLabel}
            </strong>
          </span>
          <span>
            {zoom.toFixed(1)}× · Arraste para mover · Esc para fechar
          </span>
        </div>
      )}
    </div>
  );
}
