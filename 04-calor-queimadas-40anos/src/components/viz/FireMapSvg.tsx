"use client";

import React, { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import {
  Compass,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Wind,
  X,
} from "lucide-react";
import type {
  FocoMapa,
  TeresinaGeoDataset,
  WindRoseSummary,
} from "@/lib/types";
import {
  formatDateBR,
  formatSetorPT,
  plural,
  resolveWindOriginPT,
} from "@/lib/format";
import { useTheme } from "@/components/theme/ThemeProvider";

type FireViewPreset = "cinturao" | "metropole";

function r2(v: number): number {
  return Number(v.toFixed(2));
}

// 14 partículas em 7 faixas paralelas para o loop contínuo de vento (composite-only)
const WIND_STREAMS = [
  { lane: -210, dur: 5.0, delay: -0.4 },
  { lane: -210, dur: 5.0, delay: -2.9 },
  { lane: -140, dur: 4.6, delay: -1.6 },
  { lane: -140, dur: 4.6, delay: -3.9 },
  { lane: -70, dur: 4.3, delay: -0.9 },
  { lane: -70, dur: 4.3, delay: -3.05 },
  { lane: 0, dur: 4.5, delay: -2.1 },
  { lane: 0, dur: 4.5, delay: -4.35 },
  { lane: 70, dur: 4.4, delay: -0.3 },
  { lane: 70, dur: 4.4, delay: -2.5 },
  { lane: 140, dur: 4.8, delay: -1.4 },
  { lane: 140, dur: 4.8, delay: -3.8 },
  { lane: 210, dur: 5.1, delay: -0.8 },
  { lane: 210, dur: 5.1, delay: -3.35 },
] as const;

export function FireMapSvg({
  geo,
  focos,
  bbox,
  wind,
  onSelectFoco,
  onSelectZona,
}: {
  geo: TeresinaGeoDataset;
  focos: FocoMapa[];
  bbox: { lat_min: number; lat_max: number; lon_min: number; lon_max: number };
  wind: WindRoseSummary;
  onSelectFoco?: (f: FocoMapa) => void;
  onSelectZona?: (zona: string) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [hovered, setHovered] = useState<FocoMapa | null>(null);
  const [selectedFoco, setSelectedFoco] = useState<FocoMapa | null>(null);
  const [hoveredZona, setHoveredZona] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const [windFlowActive, setWindFlowActive] = useState(true);
  const [showCorridor, setShowCorridor] = useState(true);

  const width = 620;
  const height = 460;

  const {
    bairroPaths,
    projectPoint,
    teresinaPos,
    timonPos,
    metroFocusPan,
    windArrow,
    ring15Px,
    ring30Px,
    upwindConePath,
    upwindLabelPos,
    windFlowRotDeg,
  } = useMemo(() => {
    const boundsFc: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {},
          geometry: {
            type: "MultiPoint",
            coordinates: [
              [bbox.lon_min, bbox.lat_min],
              [bbox.lon_max, bbox.lat_max],
            ],
          },
        },
      ],
    };

    const projection = geoMercator().fitExtent(
      [
        [20, 20],
        [width - 20, height - 20],
      ],
      boundsFc,
    );
    const pathGen = geoPath().projection(projection);

    const bPaths = geo.bairros.features.map((feat) => ({
      id: feat.properties.id,
      nome: feat.properties.nome,
      zona: feat.properties.zona,
      d: pathGen(feat as unknown as GeoJSON.Feature) ?? "",
    }));

    const proj = (lon: number, lat: number): [number, number] => {
      const pt = projection([lon, lat]);
      return pt ? [r2(pt[0]), r2(pt[1])] : [0, 0];
    };

    const theCenter = proj(-42.8019, -5.0892);
    const theLabel = proj(-42.79, -5.08);
    const timLabel = proj(-42.96, -5.12);

    // Escala real em pixels por km na latitude de Teresina
    const km15LonDelta = 15 / (111.32 * Math.cos((-5.0892 * Math.PI) / 180));
    const east15 = proj(-42.8019 + km15LonDelta, -5.0892);
    const r15 = r2(Math.abs(east15[0] - theCenter[0]));
    const r30 = r2(r15 * 2);

    // Pan ideal para centralizar Teresina + Timon no preset "Teresina + Timon" (zoom 2.2)
    const metroMid = proj(-42.85, -5.095);
    const presetZoom = 2.2;
    const mPan = {
      x: r2((width / 2 - metroMid[0]) * presetZoom),
      y: r2((height / 2 - metroMid[1]) * presetZoom),
    };

    // Cone translúcido de origem do vento (setor de onde o vento sopra até Teresina)
    const originDeg = wind.direcao_media_origem_deg;
    const halfSpread = 28;
    const coneRadius = r2(r30 * 1.45);
    const polar = (deg: number, dist: number): [number, number] => {
      const rad = ((deg - 90) * Math.PI) / 180;
      return [
        r2(theCenter[0] + Math.cos(rad) * dist),
        r2(theCenter[1] + Math.sin(rad) * dist),
      ];
    };
    const [c1x, c1y] = polar(originDeg - halfSpread, coneRadius);
    const [c2x, c2y] = polar(originDeg + halfSpread, coneRadius);
    const coneD = `M ${theCenter[0]} ${theCenter[1]} L ${c1x} ${c1y} A ${coneRadius} ${coneRadius} 0 0 1 ${c2x} ${c2y} Z`;
    const [ulx, uly] = polar(originDeg, r2(r30 * 1.12));

    // Vetor predominante no canto superior direito (bússola)
    const transportRad = (wind.direcao_transporte_deg * Math.PI) / 180;
    const cx = width - 78;
    const cy = 78;
    const len = 34;
    const dx = Math.sin(transportRad) * len;
    const dy = -Math.cos(transportRad) * len;

    return {
      bairroPaths: bPaths,
      projectPoint: proj,
      teresinaPos: theLabel,
      timonPos: timLabel,
      metroFocusPan: mPan,
      ring15Px: r15,
      ring30Px: r30,
      upwindConePath: coneD,
      upwindLabelPos: [ulx, uly] as [number, number],
      windFlowRotDeg: r2(wind.direcao_transporte_deg - 180),
      windArrow: {
        cx,
        cy,
        x1: r2(cx - dx * 0.65),
        y1: r2(cy - dy * 0.65),
        x2: r2(cx + dx * 0.75),
        y2: r2(cy + dy * 0.75),
      },
    };
  }, [
    geo,
    bbox,
    wind.direcao_media_origem_deg,
    wind.direcao_transporte_deg,
  ]);

  const points = useMemo(
    () =>
      focos.map((f) => {
        const [x, y] = projectPoint(f.lon, f.lat);
        return { ...f, x, y };
      }),
    [focos, projectPoint],
  );

  const activePreset: FireViewPreset = zoom >= 1.8 ? "metropole" : "cinturao";

  function applyPreset(preset: FireViewPreset) {
    if (preset === "cinturao") {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else {
      setZoom(2.2);
      setPan(metroFocusPan);
    }
  }

  const colorByScope = (escopo: FocoMapa["escopo"]) => {
    if (escopo === "teresina") return isDark ? "#F87171" : "#DC2626";
    if (escopo === "timon") return isDark ? "#FBBF24" : "#D97706";
    return isDark ? "#60A5FA" : "#2563EB";
  };

  const inspectedFoco = hovered ?? selectedFoco;
  const originPT = resolveWindOriginPT(
    wind.setor_predominante,
    wind.direcao_media_origem_deg,
  );
  const destPT = formatSetorPT(wind.transporte_para_setor);
  const invScale = r2(1 / Math.sqrt(zoom));

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]">
      {/* Barra de controles do mapa: enquadramento, fluxo de vento, camadas e zoom */}
      <div
        data-skip="true"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2"
      >
        <div
          role="group"
          aria-label="Enquadramento do mapa de queimadas"
          className="inline-flex rounded-full border border-[var(--border)] bg-[var(--glass-inner)] p-0.5 text-xs"
        >
          <button
            type="button"
            onClick={() => applyPreset("cinturao")}
            aria-pressed={activePreset === "cinturao"}
            className={`btn-press min-h-8 cursor-pointer rounded-full px-2.5 font-semibold ${
              activePreset === "cinturao"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Cinturão
          </button>
          <button
            type="button"
            onClick={() => applyPreset("metropole")}
            aria-pressed={activePreset === "metropole"}
            className={`btn-press min-h-8 cursor-pointer rounded-full px-2.5 font-semibold ${
              activePreset === "metropole"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Teresina + Timon
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="fire-map-wind-toggle"
            onClick={() => setWindFlowActive((v) => !v)}
            aria-pressed={windFlowActive}
            title={
              windFlowActive
                ? "Pausar animação do vento no mapa"
                : "Ativar animação do vento no mapa"
            }
            className={`btn-press inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-semibold ${
              windFlowActive
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                : "border-[var(--border)] bg-[var(--glass-inner)] text-[var(--ink-secondary)]"
            }`}
          >
            {windFlowActive ? (
              <Pause className="size-3 shrink-0" aria-hidden="true" />
            ) : (
              <Play className="size-3 shrink-0" aria-hidden="true" />
            )}
            <Wind className="size-3 shrink-0" aria-hidden="true" />
            <span>Vento</span>
          </button>

          <button
            type="button"
            data-testid="fire-map-corridor-toggle"
            onClick={() => setShowCorridor((v) => !v)}
            aria-pressed={showCorridor}
            title="Mostrar ou ocultar raios de 15/30 km e rota do vento"
            className={`btn-press inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-semibold ${
              showCorridor
                ? "border-amber-500/45 bg-[var(--sem-amber-soft)] text-[var(--sem-amber)]"
                : "border-[var(--border)] bg-[var(--glass-inner)] text-[var(--ink-secondary)]"
            }`}
          >
            <Compass className="size-3 shrink-0" aria-hidden="true" />
            <span>Rota</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="fire-map-zoom-in"
              onClick={() => setZoom((z) => Math.min(3.5, r2(z + 0.5)))}
              aria-label="Aproximar mapa de queimadas"
              className="btn-press hover-surface flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--glass-inner)] text-[var(--ink-secondary)]"
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="fire-map-zoom-out"
              onClick={() =>
                setZoom((z) => {
                  const n = Math.max(1, r2(z - 0.5));
                  if (n === 1) setPan({ x: 0, y: 0 });
                  return n;
                })
              }
              aria-label="Afastar mapa de queimadas"
              className="btn-press hover-surface flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--glass-inner)] text-[var(--ink-secondary)]"
            >
              <Minus className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="fire-map-zoom-reset"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
                setSelectedFoco(null);
              }}
              aria-label="Resetar zoom do mapa de queimadas"
              className="btn-press hover-surface flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--glass-inner)] text-[var(--ink-secondary)]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative">
        {/* HUD superior esquerdo — suporta hover no desktop e toque fixado no mobile */}
        <div
          className={`absolute top-3 left-3 z-10 max-w-[245px] rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/95 px-3 py-2 text-xs shadow-sm backdrop-blur-md ${
            selectedFoco ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          {inspectedFoco ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="font-display font-bold text-[var(--ink)]">
                  {inspectedFoco.municipio} ({inspectedFoco.estado})
                </div>
                {selectedFoco && (
                  <button
                    type="button"
                    onClick={() => setSelectedFoco(null)}
                    aria-label="Fechar detalhes do foco"
                    className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="mt-0.5 font-mono-num text-[11px] text-[var(--ink-secondary)]">
                {formatDateBR(inspectedFoco.data)} · {inspectedFoco.satelite}
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-[var(--ink-muted)]">
                {inspectedFoco.lat.toFixed(3)}, {inspectedFoco.lon.toFixed(3)} ·{" "}
                {inspectedFoco.bioma}
              </div>
              {selectedFoco && onSelectFoco && (
                <button
                  type="button"
                  onClick={() => onSelectFoco(selectedFoco)}
                  className="mt-1.5 cursor-pointer font-semibold text-[var(--accent-ink)] hover:underline"
                >
                  Abrir balanço do mês →
                </button>
              )}
            </>
          ) : hoveredZona ? (
            <>
              <div className="font-display font-bold text-[var(--ink)]">
                Teresina · Zona {hoveredZona}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                Clique para abrir a exposição direcional desta zona.
              </p>
            </>
          ) : (
            <>
              <div className="font-semibold text-[var(--ink)]">
                {plural(focos.length, "queimada no mapa", "queimadas no mapa")}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                Vento leva fumaça de {originPT} para {destPT}. Toque num ponto ou
                dê zoom.
              </p>
            </>
          )}
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Mapa com ${focos.length} focos de calor do INPE em Teresina, Timon e entorno, com fluxo do vento de ${originPT} para ${destPT}`}
          className={`h-[340px] w-full select-none sm:h-[430px] ${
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
              x: r2(Math.max(-320, Math.min(320, e.clientX - dragOrigin.x))),
              y: r2(Math.max(-260, Math.min(260, e.clientY - dragOrigin.y))),
            });
          }}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => {
            setDragging(false);
            setHovered(null);
            setHoveredZona(null);
          }}
        >
          <defs>
            <clipPath id="fire-map-clip">
              <rect x="0" y="0" width={width} height={height} />
            </clipPath>
            <marker
              id="wind-head"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
            </marker>
          </defs>

          {/* Grade cartográfica discreta */}
          {[0.25, 0.5, 0.75].map((f) => (
            <g key={f}>
              <line
                x1={r2(width * f)}
                y1={16}
                x2={r2(width * f)}
                y2={height - 16}
                stroke="var(--chart-grid)"
                strokeDasharray="3 4"
              />
              <line
                x1={16}
                y1={r2(height * f)}
                x2={width - 16}
                y2={r2(height * f)}
                stroke="var(--chart-grid)"
                strokeDasharray="3 4"
              />
            </g>
          ))}

          {/* Grupo com zoom + pan */}
          <g
            clipPath="url(#fire-map-clip)"
            transform={`translate(${r2(width / 2 + pan.x)}, ${r2(height / 2 + pan.y)}) scale(${zoom}) translate(${-width / 2}, ${-height / 2})`}
          >
            {/* Cone da rota de origem do vento + anéis reais de 15 km e 30 km */}
            {showCorridor && (
              <g className="pointer-events-none">
                <path
                  d={upwindConePath}
                  fill={
                    isDark
                      ? "rgba(245, 158, 11, 0.11)"
                      : "rgba(217, 119, 6, 0.12)"
                  }
                  stroke={
                    isDark
                      ? "rgba(251, 191, 36, 0.34)"
                      : "rgba(217, 119, 6, 0.36)"
                  }
                  strokeWidth={r2(1.1 / zoom)}
                  strokeDasharray={`${r2(5 / zoom)} ${r2(4 / zoom)}`}
                />

                {[
                  { r: ring15Px, label: "15 km" },
                  { r: ring30Px, label: "30 km" },
                ].map((ring) => (
                  <g key={ring.label}>
                    <circle
                      cx={teresinaPos[0]}
                      cy={teresinaPos[1]}
                      r={ring.r}
                      fill="none"
                      stroke={
                        isDark
                          ? "rgba(255, 255, 255, 0.22)"
                          : "rgba(17, 24, 39, 0.2)"
                      }
                      strokeWidth={r2(0.95 / zoom)}
                      strokeDasharray={`${r2(4 / zoom)} ${r2(4 / zoom)}`}
                    />
                    <text
                      x={teresinaPos[0]}
                      y={r2(teresinaPos[1] - ring.r - 3 / zoom)}
                      textAnchor="middle"
                      fontSize={r2(8.5 * invScale)}
                      fontWeight="600"
                      fill="var(--ink-muted)"
                      className="font-mono-num"
                    >
                      {ring.label}
                    </text>
                  </g>
                ))}

                <text
                  x={upwindLabelPos[0]}
                  y={upwindLabelPos[1]}
                  textAnchor="middle"
                  fontSize={r2(8.5 * invScale)}
                  fontWeight="700"
                  fill="var(--sem-amber)"
                  className="font-mono-num"
                >
                  ORIGEM ({originPT})
                </text>
              </g>
            )}

            {/* Malha urbana real dos 123 bairros de Teresina (clicável por zona) */}
            <g>
              {bairroPaths.map((bp) => {
                const isZoneHover = hoveredZona === bp.zona;
                return (
                  <path
                    key={bp.id}
                    d={bp.d}
                    fill={
                      isZoneHover
                        ? isDark
                          ? "#27272A"
                          : "#CBD5E1"
                        : isDark
                          ? "#18181B"
                          : "#E2E8F0"
                    }
                    fillOpacity={0.88}
                    stroke={
                      isZoneHover
                        ? "var(--accent)"
                        : isDark
                          ? "#32323A"
                          : "#94A3B8"
                    }
                    strokeWidth={r2((isZoneHover ? 1.1 : 0.7) / zoom)}
                    className={onSelectZona ? "cursor-pointer" : undefined}
                    onMouseEnter={() => setHoveredZona(bp.zona)}
                    onMouseLeave={() =>
                      setHoveredZona((cur) => (cur === bp.zona ? null : cur))
                    }
                    onClick={() => onSelectZona?.(bp.zona)}
                  />
                );
              })}
            </g>

            {/* Pontos reais dos focos de queimadas */}
            <g>
              {points.map((pt, idx) => {
                const isSel = selectedFoco?.id === pt.id;
                const baseR = pt.escopo === "teresina" ? 3.4 : 2.7;
                return (
                  <circle
                    key={`${pt.id}-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={r2((isSel ? baseR + 1.8 : baseR) * invScale)}
                    fill={colorByScope(pt.escopo)}
                    fillOpacity={
                      isSel ? 1 : pt.escopo === "teresina" ? 0.85 : 0.64
                    }
                    stroke={
                      isSel
                        ? "var(--ink)"
                        : isDark
                          ? "#09090B"
                          : "#FFFFFF"
                    }
                    strokeWidth={r2((isSel ? 1.6 : 0.4) / zoom)}
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered(pt)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFoco((cur) =>
                        cur?.id === pt.id ? null : pt,
                      );
                    }}
                  />
                );
              })}
            </g>

            {/* Rótulos Teresina / Timon */}
            <g className="pointer-events-none">
              <rect
                x={r2(teresinaPos[0] - 42 * invScale)}
                y={r2(teresinaPos[1] - 11 * invScale)}
                width={r2(84 * invScale)}
                height={r2(20 * invScale)}
                rx={r2(6 * invScale)}
                fill={
                  isDark ? "rgba(9,9,11,0.88)" : "rgba(255,255,255,0.94)"
                }
                stroke="var(--border-strong)"
                strokeWidth={r2(1 / zoom)}
              />
              <text
                x={teresinaPos[0]}
                y={r2(teresinaPos[1] + 3 * invScale)}
                textAnchor="middle"
                fontSize={r2(10 * invScale)}
                fontWeight="700"
                fill="var(--ink)"
                className="font-display"
              >
                Teresina (PI)
              </text>

              <rect
                x={r2(timonPos[0] - 38 * invScale)}
                y={r2(timonPos[1] - 11 * invScale)}
                width={r2(76 * invScale)}
                height={r2(20 * invScale)}
                rx={r2(6 * invScale)}
                fill={
                  isDark ? "rgba(9,9,11,0.84)" : "rgba(255,255,255,0.92)"
                }
                stroke="var(--border)"
                strokeWidth={r2(1 / zoom)}
              />
              <text
                x={timonPos[0]}
                y={r2(timonPos[1] + 3 * invScale)}
                textAnchor="middle"
                fontSize={r2(10 * invScale)}
                fontWeight="600"
                fill="var(--ink-secondary)"
                className="font-display"
              >
                Timon (MA)
              </text>
            </g>
          </g>

          {/* Camada animada de correntes de vento (composite-only transform + opacity) */}
          <g
            clipPath="url(#fire-map-clip)"
            className={`pointer-events-none ${
              windFlowActive ? "" : "tp-wind-paused"
            }`}
          >
            <g
              transform={`translate(${width / 2}, ${height / 2}) rotate(${windFlowRotDeg})`}
            >
              {WIND_STREAMS.map((stream, idx) => (
                <g
                  key={idx}
                  transform={`translate(${stream.lane}, 0)`}
                >
                  <g
                    className="tp-wind-particle"
                    style={{
                      animationDuration: `${stream.dur}s`,
                      animationDelay: `${stream.delay}s`,
                    }}
                  >
                    <line
                      x1={0}
                      y1={-22}
                      x2={0}
                      y2={20}
                      stroke={isDark ? "#93C5FD" : "#1D4ED8"}
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeOpacity={isDark ? 0.58 : 0.45}
                    />
                    <path
                      d="M -4 14 L 0 21 L 4 14"
                      fill="none"
                      stroke={isDark ? "#93C5FD" : "#1D4ED8"}
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeOpacity={isDark ? 0.7 : 0.55}
                    />
                  </g>
                </g>
              ))}
            </g>
          </g>

          {/* Vetor predominante do vento (bússola fixa no canto superior direito) */}
          <g className="pointer-events-none">
            <circle
              cx={windArrow.cx}
              cy={windArrow.cy}
              r={46}
              fill={
                isDark ? "rgba(17,17,19,0.92)" : "rgba(248,250,252,0.95)"
              }
              stroke="var(--border-strong)"
            />
            <text
              x={windArrow.cx}
              y={windArrow.cy - 28}
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill="var(--ink-muted)"
              className="font-mono-num"
            >
              VENTO ({originPT})
            </text>
            <line
              x1={windArrow.x1}
              y1={windArrow.y1}
              x2={windArrow.x2}
              y2={windArrow.y2}
              stroke="var(--accent)"
              strokeWidth={2.6}
              markerEnd="url(#wind-head)"
            />
            <text
              x={windArrow.cx}
              y={windArrow.cy + 34}
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="600"
              fill="var(--accent-ink)"
              className="font-mono-num"
            >
              → {destPT}
            </text>
          </g>
        </svg>
      </div>

      {/* Legenda */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[11px] text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <i
              className="inline-block size-2.5 rounded-full"
              style={{ backgroundColor: colorByScope("teresina") }}
              aria-hidden="true"
            />
            Teresina (PI)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i
              className="inline-block size-2.5 rounded-full"
              style={{ backgroundColor: colorByScope("timon") }}
              aria-hidden="true"
            />
            Timon (MA)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i
              className="inline-block size-2.5 rounded-full"
              style={{ backgroundColor: colorByScope("entorno") }}
              aria-hidden="true"
            />
            Entorno imediato
          </span>
        </div>
        <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
          {zoom.toFixed(1)}×{zoom > 1 ? " · Arraste" : ""} · Satélite INPE
          2024–2026
        </span>
      </div>
    </div>
  );
}
