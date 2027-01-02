"use client";

import React, { useMemo, useState } from "react";
import type { BairroCalor } from "@/lib/types";
import { formatDec, formatInt, formatPct, formatTemp } from "@/lib/format";

function dotColor(forno: number | null): string {
  if (forno === null) return "#71717a";
  if (forno >= 75) return "#ef4444";
  if (forno >= 60) return "#f59e0b";
  if (forno >= 45) return "#3b82f6";
  return "#10b981";
}

export function CalorArvoresScatter({
  bairros,
  highlightAId,
  highlightBId,
  selectedZona,
  onSelectBairro,
}: {
  bairros: BairroCalor[];
  highlightAId?: string;
  highlightBId?: string;
  selectedZona: string;
  onSelectBairro: (b: BairroCalor) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const points = useMemo(
    () =>
      bairros.filter(
        (b) =>
          b.elegivel &&
          b.temp_superficie_c !== null &&
          b.arborizacao_pct !== null,
      ),
    [bairros],
  );

  const width = 680;
  const height = 340;
  const padL = 50;
  const padR = 24;
  const padT = 26;
  const padB = 44;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const minX = 0;
  const maxX = 100;
  const minY = 38;
  const maxY = 51;

  const toX = (arb: number) => padL + ((arb - minX) / (maxX - minX)) * plotW;
  const toY = (temp: number) =>
    padT + plotH - ((temp - minY) / (maxY - minY)) * plotH;

  // Regressão linear simples para desenhar a linha de tendência real
  const trend = useMemo(() => {
    if (points.length < 3) return null;
    const n = points.length;
    let sx = 0;
    let sy = 0;
    let sxy = 0;
    let sxx = 0;
    for (const p of points) {
      const x = p.arborizacao_pct ?? 0;
      const y = p.temp_superficie_c ?? 45;
      sx += x;
      sy += y;
      sxy += x * y;
      sxx += x * x;
    }
    const denom = n * sxx - sx * sx;
    if (!denom) return null;
    const slope = (n * sxy - sx * sy) / denom;
    const intercept = (sy - slope * sx) / n;
    return {
      x1: 8,
      y1: intercept + slope * 8,
      x2: 96,
      y2: intercept + slope * 96,
    };
  }, [points]);

  const maxPop = Math.max(1, ...points.map((p) => p.populacao));
  const hovered =
    points.find((p) => p.id === hoveredId) ??
    points.find((p) => p.id === highlightAId) ??
    points[0] ??
    null;

  return (
    <div className="space-y-3">
      {/* Legenda e leitura instantânea */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#ef4444]" />
            Forno crítico (≥75)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#f59e0b]" />
            Alto (60–74)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#3b82f6]" />
            Moderado (45–59)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#10b981]" />
            Mais ameno (&lt;45)
          </span>
        </div>
        {hovered && (
          <div className="font-mono-num text-[11px] text-[var(--ink)]">
            <strong>{hovered.nome}</strong> · {formatTemp(hovered.temp_superficie_c)} ·{" "}
            {formatPct(hovered.arborizacao_pct)} árvores
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[480px]"
          role="img"
          aria-label="Gráfico de dispersão relacionando percentual de arborização e temperatura de superfície Landsat 9 nos 120 bairros elegíveis de Teresina"
        >
          {/* Quadrante crítico (pouca árvore + muito calor) */}
          <rect
            x={padL}
            y={padT}
            width={toX(50) - padL}
            height={toY(45.5) - padT}
            fill="rgba(239, 68, 68, 0.08)"
          />
          <text
            x={padL + 8}
            y={padT + 15}
            fontSize="10"
            fontWeight="700"
            fill="var(--sem-rose)"
          >
            FORNO SEM SOMBRA
          </text>

          {/* Quadrante mais ameno (muita árvore + menos calor) */}
          <rect
            x={toX(60)}
            y={toY(45.5)}
            width={padL + plotW - toX(60)}
            height={padT + plotH - toY(45.5)}
            fill="rgba(16, 185, 129, 0.08)"
          />
          <text
            x={padL + plotW - 8}
            y={toY(45.5) + 15}
            textAnchor="end"
            fontSize="10"
            fontWeight="700"
            fill="var(--sem-emerald)"
          >
            MAIS ARBORIZADO E AMENO
          </text>

          {/* Grade horizontal (°C) */}
          {[40, 42, 44, 46, 48, 50].map((t) => {
            const y = toY(t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={padL + plotW}
                  y1={y}
                  y2={y}
                  stroke="var(--chart-grid)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10.5"
                  fill="var(--ink-muted)"
                  className="font-mono-num"
                >
                  {t}°C
                </text>
              </g>
            );
          })}

          {/* Grade vertical (% arborização) */}
          {[0, 20, 40, 60, 80, 100].map((a) => {
            const x = toX(a);
            return (
              <g key={a}>
                <line
                  x1={x}
                  x2={x}
                  y1={padT}
                  y2={padT + plotH}
                  stroke="var(--chart-grid)"
                  strokeDasharray="3 3"
                />
                <text
                  x={x}
                  y={padT + plotH + 16}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="var(--ink-muted)"
                  className="font-mono-num"
                >
                  {a}%
                </text>
              </g>
            );
          })}

          <text
            x={padL + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            fontSize="11"
            fill="var(--ink-secondary)"
          >
            Casas com árvores na rua (IBGE Censo 2022)
          </text>

          {/* Linha de tendência */}
          {trend && (
            <line
              x1={toX(trend.x1)}
              y1={toY(trend.y1)}
              x2={toX(trend.x2)}
              y2={toY(trend.y2)}
              stroke="var(--accent-ink)"
              strokeWidth="2"
              strokeDasharray="6 4"
              strokeOpacity="0.85"
            />
          )}

          {/* Bolhas dos 120 bairros */}
          {points.map((b) => {
            const cx = Number(toX(b.arborizacao_pct ?? 0).toFixed(2));
            const cy = Number(toY(b.temp_superficie_c ?? 45).toFixed(2));
            const r = Number((4 + Math.sqrt(b.populacao / maxPop) * 8).toFixed(2));
            const isHighlighted = b.id === highlightAId || b.id === highlightBId;
            const isHovered = b.id === hoveredId;
            const dimmed = selectedZona !== "Todas" && b.zona !== selectedZona;
            const fill = dotColor(b.indice_forno);

            return (
              <g key={b.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered || isHighlighted ? Number((r + 2).toFixed(2)) : r}
                  fill={fill}
                  fillOpacity={dimmed ? 0.16 : isHovered || isHighlighted ? 0.96 : 0.76}
                  stroke={isHovered || isHighlighted ? "var(--ink)" : "rgba(0,0,0,0.32)"}
                  strokeWidth={isHovered || isHighlighted ? 2 : 0.8}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(b.id)}
                  onMouseLeave={() =>
                    setHoveredId((cur) => (cur === b.id ? null : cur))
                  }
                  onClick={() => onSelectBairro(b)}
                >
                  <title>{`${b.nome} (${b.zona}) · ${formatTemp(b.temp_superficie_c)} · ${formatPct(b.arborizacao_pct)} árvores · Índice de Forno ${formatDec(b.indice_forno, 1)} · ${formatInt(b.populacao)} hab.`}</title>
                </circle>
                {(isHighlighted || isHovered) && (
                  <text
                    x={cx}
                    y={Number((cy - r - 6).toFixed(2))}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="var(--ink)"
                    style={{ pointerEvents: "none" }}
                  >
                    {b.nome}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
