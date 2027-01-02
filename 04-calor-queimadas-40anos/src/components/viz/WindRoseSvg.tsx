"use client";

import React from "react";
import type { WindRoseSummary } from "@/lib/types";
import {
  formatDec,
  formatDirecaoSimples,
  formatPct,
  formatSetorPT,
} from "@/lib/format";

export function WindRoseSvg({
  wind,
  modeLabel,
}: {
  wind: WindRoseSummary;
  modeLabel: string;
}) {
  const cx = 170;
  const cy = 170;
  const maxR = 118;
  const maxPct = Math.max(...wind.setores.map((s) => s.pct), 20);
  const scaleMax = Math.ceil(maxPct / 5) * 5;

  const rings = [0.25, 0.5, 0.75, 1.0].map((f) => ({
    r: maxR * f,
    label: `${Math.round(scaleMax * f)}%`,
  }));

  function polarToXY(angleDeg: number, radius: number): [number, number] {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return [
      Number((cx + Math.cos(rad) * radius).toFixed(2)),
      Number((cy + Math.sin(rad) * radius).toFixed(2)),
    ];
  }

  function wedgePath(centerDeg: number, radius: number): string {
    if (radius <= 0.5) return "";
    const half = 9.5;
    const [x1, y1] = polarToXY(centerDeg - half, radius);
    const [x2, y2] = polarToXY(centerDeg + half, radius);
    return `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  }

  // Seta de transporte da fumaça (do centro para o setor de destino)
  const [tx, ty] = polarToXY(wind.direcao_transporte_deg, maxR * 0.82);

  return (
    <div className="flex flex-col rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-display text-sm font-bold text-[var(--ink)]">
          De onde sopra o vento · {modeLabel}
        </span>
        <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
          {wind.dias_analisados.toLocaleString("pt-BR")} dias medidos
        </span>
      </div>

      <svg
        viewBox="0 0 340 340"
        role="img"
        aria-label={`Rosa dos ventos de Teresina (${modeLabel}): predominância de ${wind.setor_predominante_nome}, empurrando fumaça para ${wind.transporte_para_nome}`}
        className="mx-auto my-2 h-auto w-full max-w-[300px]"
      >
        <defs>
          <marker
            id="rose-push"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--sem-amber)" />
          </marker>
        </defs>

        {/* Anéis de frequência (rótulos posicionados no eixo livre NNO) */}
        {rings.map((ring) => {
          const [lx, ly] = polarToXY(336, ring.r);
          return (
            <g key={ring.label}>
              <circle
                cx={cx}
                cy={cy}
                r={Number(ring.r.toFixed(2))}
                fill="none"
                stroke="var(--chart-grid)"
                strokeDasharray="3 3"
              />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                fontSize="8.5"
                fill="var(--ink-muted)"
                className="font-mono-num"
              >
                {ring.label}
              </text>
            </g>
          );
        })}

        {/* Eixos cardeais */}
        {[0, 45, 90, 135].map((ang) => {
          const [x1, y1] = polarToXY(ang, maxR);
          const [x2, y2] = polarToXY(ang + 180, maxR);
          return (
            <line
              key={ang}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--chart-grid)"
            />
          );
        })}

        {/* Pétalas de origem do vento */}
        {wind.setores.map((s) => {
          const r = (s.pct / scaleMax) * maxR;
          const isDom = s.setor === wind.setor_predominante;
          return (
            <path
              key={s.setor}
              d={wedgePath(s.angulo_deg, r)}
              fill={isDom ? "var(--accent)" : "var(--accent)"}
              fillOpacity={isDom ? 0.88 : s.pct >= 10 ? 0.58 : 0.28}
              stroke="var(--bg)"
              strokeWidth={1}
            >
              <title>
                {`${s.nome} (${formatSetorPT(s.setor)}): ${formatPct(s.pct)} dos dias · rajada média ${formatDec(s.vel_media_kmh)} km/h`}
              </title>
            </path>
          );
        })}

        {/* Vetor para onde o vento empurra a fumaça */}
        <line
          x1={cx}
          y1={cy}
          x2={tx}
          y2={ty}
          stroke="var(--sem-amber)"
          strokeWidth={2.4}
          strokeDasharray="5 3"
          markerEnd="url(#rose-push)"
        />
        <circle cx={cx} cy={cy} r={3.5} fill="var(--ink)" />

        {/* Pontos cardeais */}
        {[
          { label: "N", ang: 0 },
          { label: "NE", ang: 45 },
          { label: "L", ang: 90 },
          { label: "SE", ang: 135 },
          { label: "S", ang: 180 },
          { label: "SO", ang: 225 },
          { label: "O", ang: 270 },
          { label: "NO", ang: 315 },
        ].map((c) => {
          const [x, y] = polarToXY(c.ang, maxR + 18);
          return (
            <text
              key={c.label}
              x={x}
              y={y + 4}
              textAnchor="middle"
              fontSize={c.label.length === 1 ? "12" : "10"}
              fontWeight={c.label.length === 1 ? "700" : "500"}
              fill={
                c.label.length === 1 ? "var(--ink)" : "var(--ink-muted)"
              }
              className="font-mono-num"
            >
              {c.label}
            </text>
          );
        })}
      </svg>

      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--border)] pt-3 text-xs">
        <div>
          <div className="text-[11px] text-[var(--ink-muted)]">
            Vento mais comum vem de
          </div>
          <div className="font-display font-bold text-[var(--ink)]">
            {formatDirecaoSimples(wind.setor_predominante_nome)} (
            {formatSetorPT(wind.setor_predominante)})
          </div>
          <div className="font-mono-num text-[11px] text-[var(--ink-secondary)]">
            {formatPct(wind.concentracao_setor_central_pct)} dos dias nessa direção
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[var(--ink-muted)]">
            Leva a fumaça para
          </div>
          <div className="font-display font-bold text-[var(--sem-amber)]">
            {formatDirecaoSimples(wind.transporte_para_nome)} (
            {formatSetorPT(wind.transporte_para_setor)})
          </div>
          <div className="font-mono-num text-[11px] text-[var(--ink-secondary)]">
            Vento médio de {formatDec(wind.vel_max_media_kmh)} km/h
          </div>
        </div>
      </div>
    </div>
  );
}
