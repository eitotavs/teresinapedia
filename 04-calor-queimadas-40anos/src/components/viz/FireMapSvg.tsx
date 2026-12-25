"use client";

import React, { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import type {
  FocoMapa,
  TeresinaGeoDataset,
  WindRoseSummary,
} from "@/lib/types";
import { formatDateBR, plural } from "@/lib/format";
import { useTheme } from "@/components/theme/ThemeProvider";

export function FireMapSvg({
  geo,
  focos,
  bbox,
  wind,
  onSelectFoco,
}: {
  geo: TeresinaGeoDataset;
  focos: FocoMapa[];
  bbox: { lat_min: number; lat_max: number; lon_min: number; lon_max: number };
  wind: WindRoseSummary;
  onSelectFoco?: (f: FocoMapa) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [hovered, setHovered] = useState<FocoMapa | null>(null);

  const width = 620;
  const height = 460;

  const { bairroPaths, projectPoint, timonPos, teresinaPos, windArrow } =
    useMemo(() => {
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
        d: pathGen(feat as unknown as GeoJSON.Feature) ?? "",
      }));

      const proj = (lon: number, lat: number): [number, number] => {
        const pt = projection([lon, lat]);
        return pt ? [pt[0], pt[1]] : [0, 0];
      };

      // Vetor de transporte do vento (em graus meteorológicos: 0=N, 90=E)
      const transportRad = (wind.direcao_transporte_deg * Math.PI) / 180;
      const cx = width - 78;
      const cy = 78;
      const len = 34;
      const dx = Math.sin(transportRad) * len;
      const dy = -Math.cos(transportRad) * len;

      return {
        bairroPaths: bPaths,
        projectPoint: proj,
        teresinaPos: proj(-42.79, -5.08),
        timonPos: proj(-42.96, -5.12),
        windArrow: {
          cx,
          cy,
          x1: cx - dx * 0.65,
          y1: cy - dy * 0.65,
          x2: cx + dx * 0.75,
          y2: cy + dy * 0.75,
        },
      };
    }, [geo, bbox, wind.direcao_transporte_deg]);

  const points = useMemo(
    () =>
      focos.map((f) => {
        const [x, y] = projectPoint(f.lon, f.lat);
        return { ...f, x, y };
      }),
    [focos, projectPoint],
  );

  const colorByScope = (escopo: FocoMapa["escopo"]) => {
    if (escopo === "teresina") return isDark ? "#F87171" : "#DC2626";
    if (escopo === "timon") return isDark ? "#FBBF24" : "#D97706";
    return isDark ? "#60A5FA" : "#2563EB";
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]">
      <div className="relative">
        {/* HUD superior esquerdo */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[235px] rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/95 px-3 py-2 text-xs shadow-sm backdrop-blur-md">
          {hovered ? (
            <>
              <div className="font-display font-bold text-[var(--ink)]">
                {hovered.municipio} ({hovered.estado})
              </div>
              <div className="mt-0.5 font-mono-num text-[11px] text-[var(--ink-secondary)]">
                {formatDateBR(hovered.data)} · {hovered.satelite}
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-[var(--ink-muted)]">
                {hovered.lat.toFixed(3)}, {hovered.lon.toFixed(3)} ·{" "}
                {hovered.bioma}
              </div>
            </>
          ) : (
            <>
              <div className="font-semibold text-[var(--ink)]">
                {plural(focos.length, "foco plotado", "focos plotados")}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                Malha de Teresina + cinturão de ~90 km (satélite de referência).
              </p>
            </>
          )}
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Mapa com ${focos.length} focos de calor do INPE em Teresina, Timon e entorno`}
          className="h-[340px] w-full select-none sm:h-[430px]"
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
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
                x1={width * f}
                y1={16}
                x2={width * f}
                y2={height - 16}
                stroke="var(--chart-grid)"
                strokeDasharray="3 4"
              />
              <line
                x1={16}
                y1={height * f}
                x2={width - 16}
                y2={height * f}
                stroke="var(--chart-grid)"
                strokeDasharray="3 4"
              />
            </g>
          ))}

          {/* Malha urbana real dos 123 bairros de Teresina */}
          <g>
            {bairroPaths.map((bp) => (
              <path
                key={bp.id}
                d={bp.d}
                fill={isDark ? "#18181B" : "#E2E8F0"}
                fillOpacity={0.85}
                stroke={isDark ? "#32323A" : "#94A3B8"}
                strokeWidth={0.7}
              />
            ))}
          </g>

          {/* Pontos reais dos focos de queimadas */}
          <g>
            {points.map((pt, idx) => (
              <circle
                key={`${pt.id}-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r={pt.escopo === "teresina" ? 3.4 : 2.7}
                fill={colorByScope(pt.escopo)}
                fillOpacity={pt.escopo === "teresina" ? 0.85 : 0.62}
                stroke={isDark ? "#09090B" : "#FFFFFF"}
                strokeWidth={0.4}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(pt)}
                onClick={() => onSelectFoco?.(pt)}
              />
            ))}
          </g>

          {/* Rótulos Teresina / Timon */}
          <g className="pointer-events-none">
            <rect
              x={teresinaPos[0] - 42}
              y={teresinaPos[1] - 11}
              width={84}
              height={20}
              rx={6}
              fill={isDark ? "rgba(9,9,11,0.86)" : "rgba(255,255,255,0.92)"}
              stroke="var(--border-strong)"
            />
            <text
              x={teresinaPos[0]}
              y={teresinaPos[1] + 3}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="var(--ink)"
              className="font-display"
            >
              Teresina (PI)
            </text>

            <rect
              x={timonPos[0] - 38}
              y={timonPos[1] - 11}
              width={76}
              height={20}
              rx={6}
              fill={isDark ? "rgba(9,9,11,0.82)" : "rgba(255,255,255,0.9)"}
              stroke="var(--border)"
            />
            <text
              x={timonPos[0]}
              y={timonPos[1] + 3}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="var(--ink-secondary)"
              className="font-display"
            >
              Timon (MA)
            </text>
          </g>

          {/* Vetor predominante do vento (canto superior direito) */}
          <g className="pointer-events-none">
            <circle
              cx={windArrow.cx}
              cy={windArrow.cy}
              r={46}
              fill={isDark ? "rgba(17,17,19,0.92)" : "rgba(248,250,252,0.95)"}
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
              VENTO ({wind.setor_predominante})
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
              → {wind.transporte_para_setor}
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
          Satélite de Referência INPE · 2024–2026
        </span>
      </div>
    </div>
  );
}
