"use client";

import { useMemo, useState } from "react";
import type { BairroOnibus } from "@/lib/types";
import { fmtInt, fmtNum, fmtPct } from "@/lib/model";

function median(vals: number[]): number {
  const s = [...vals].sort((a, b) => a - b);
  if (!s.length) return 0;
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid];
}

function colorForFaixa(faixa: string): string {
  if (faixa === "Crítica") return "#f43f5e";
  if (faixa === "Alta") return "#f59e0b";
  if (faixa === "Moderada") return "#3b82f6";
  return "#10b981";
}

type QuadFilter = "todos" | "quente_sem_arvore" | "criticos";

export function OnibusScatterChart({
  bairros,
  selectedZona,
  selectedBairroId,
  onSelectBairro,
}: {
  bairros: BairroOnibus[];
  selectedZona: string;
  selectedBairroId: string | null;
  onSelectBairro: (id: string) => void;
}) {
  const [filter, setFilter] = useState<QuadFilter>("todos");
  const [activeId, setActiveId] = useState<string | null>(null);

  const eligible = useMemo(
    () =>
      bairros.filter(
        (b) =>
          b.elegivel_ranking &&
          !b.isStressSynthetic &&
          typeof b.arborizacao_pct === "number" &&
          typeof b.temp_superficie_c === "number",
      ),
    [bairros],
  );

  const { minX, maxX, minY, maxY, medX, medY, maxPop, extremeIds } = useMemo(() => {
    const xs = eligible.map((b) => b.arborizacao_pct as number);
    const ys = eligible.map((b) => b.temp_superficie_c as number);
    const pops = eligible.map((b) => b.populacao);
    const loX = Math.max(0, Math.floor(Math.min(...xs) / 5) * 5 - 2);
    const hiX = Math.min(100, Math.ceil(Math.max(...xs) / 5) * 5 + 2);
    const loY = Math.floor(Math.min(...ys) - 0.8);
    const hiY = Math.ceil(Math.max(...ys) + 0.8);
    const mx = median(xs);
    const my = median(ys);

    // 5 bairros extremos para rótulo direto (evitando poluição)
    const hottest = [...eligible]
      .sort((a, b) => (b.temp_superficie_c ?? 0) - (a.temp_superficie_c ?? 0))
      .slice(0, 2);
    const leastTree = [...eligible]
      .sort((a, b) => (a.arborizacao_pct ?? 100) - (b.arborizacao_pct ?? 100))
      .slice(0, 2);
    const coolest = [...eligible]
      .sort((a, b) => (a.temp_superficie_c ?? 99) - (b.temp_superficie_c ?? 99))
      .slice(0, 1);
    const ids = new Set<string>(
      [...hottest, ...leastTree, ...coolest].map((b) => b.id),
    );

    return {
      minX: loX,
      maxX: hiX,
      minY: loY,
      maxY: hiY,
      medX: mx,
      medY: my,
      maxPop: Math.max(1000, ...pops),
      extremeIds: ids,
    };
  }, [eligible]);

  const width = 680;
  const height = 340;
  const padL = 44;
  const padR = 18;
  const padT = 24;
  const padB = 40;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const toX = (v: number) =>
    padL + ((v - minX) / (maxX - minX || 1)) * plotW;
  const toY = (v: number) =>
    padT + plotH - ((v - minY) / (maxY - minY || 1)) * plotH;

  const medPxX = toX(medX);
  const medPxY = toY(medY);

  const hotNoTreeCount = eligible.filter(
    (b) =>
      (b.arborizacao_pct as number) < medX &&
      (b.temp_superficie_c as number) >= medY,
  ).length;
  const critCount = eligible.filter((b) => b.faixa_exposicao === "Crítica").length;

  const inspected =
    eligible.find((b) => b.id === activeId) ??
    eligible.find((b) => b.id === selectedBairroId) ??
    [...eligible].sort(
      (a, b) => (b.indice_espera_sol ?? 0) - (a.indice_espera_sol ?? 0),
    )[0] ??
    null;

  return (
    <div className="space-y-3">
      {/* Chips de recorte rápido + legenda */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="inline-flex flex-wrap gap-1.5"
          role="group"
          aria-label="Destacar quadrante no gráfico"
          data-skip="1"
        >
          {(
            [
              ["todos", `Todos (${eligible.length})`],
              ["quente_sem_arvore", `Quente e sem árvore (${hotNoTreeCount})`],
              ["criticos", `Críticos ≥70 (${critCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-semibold transition-colors sm:min-h-[34px] ${
                filter === key
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-full bg-[#f43f5e]" />
            Crítica
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-full bg-[#f59e0b]" />
            Alta
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-full bg-[#3b82f6]" />
            Moderada
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-full bg-[#10b981]" />
            Menor
          </span>
        </div>
      </div>

      {/* Readout fixo do bairro em foco */}
      {inspected && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold text-[var(--ink)]">
              {inspected.nome}
            </span>
            <span className="badge text-[10px]">{inspected.zona}</span>
            <span className="text-[11px] text-[var(--ink-muted)]">
              {fmtInt(inspected.populacao)} hab
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num text-[11px] text-[var(--ink-secondary)]">
            <span>
              Solo:{" "}
              <strong className="text-[var(--amber-ink)]">
                {fmtNum(inspected.temp_superficie_c, 1)} °C
              </strong>
            </span>
            <span>
              Árvores:{" "}
              <strong className="text-[var(--ink)]">
                {fmtPct(inspected.arborizacao_pct, 1)}
              </strong>
            </span>
            <span>
              Espera no sol:{" "}
              <strong className="text-[var(--ink)]">
                {fmtNum(inspected.indice_espera_sol, 1)}/100
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Scatter plot SVG responsivo */}
      <div className="w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-1.5">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Gráfico de quadrantes cruzando arborização no entorno (IBGE 2022) e temperatura de superfície (Landsat 9) para os 119 bairros elegíveis de Teresina"
        >
          {/* Fundo sutil no quadrante mais crítico (superior esquerdo) */}
          <rect
            x={padL}
            y={padT}
            width={Math.max(0, medPxX - padL)}
            height={Math.max(0, medPxY - padT)}
            fill="#f43f5e"
            fillOpacity="0.065"
          />

          {/* Eixos e grade */}
          {[0, 20, 40, 60, 80, 100].map((tick) => {
            if (tick < minX || tick > maxX) return null;
            const x = toX(tick);
            return (
              <g key={`x-${tick}`}>
                <line
                  x1={x}
                  x2={x}
                  y1={padT}
                  y2={padT + plotH}
                  stroke="var(--chart-grid)"
                />
                <text
                  x={x}
                  y={padT + plotH + 16}
                  textAnchor="middle"
                  fill="var(--chart-axis)"
                  fontSize="10"
                  fontFamily="var(--mono)"
                >
                  {tick}%
                </text>
              </g>
            );
          })}
          {[40, 42, 44, 46, 48, 50, 52].map((tick) => {
            if (tick < minY || tick > maxY) return null;
            const y = toY(tick);
            return (
              <g key={`y-${tick}`}>
                <line
                  x1={padL}
                  x2={padL + plotW}
                  y1={y}
                  y2={y}
                  stroke="var(--chart-grid)"
                />
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--chart-axis)"
                  fontSize="10"
                  fontFamily="var(--mono)"
                >
                  {tick}°
                </text>
              </g>
            );
          })}

          {/* Linhas de mediana */}
          <line
            x1={medPxX}
            x2={medPxX}
            y1={padT}
            y2={padT + plotH}
            stroke="var(--ink-muted)"
            strokeDasharray="4 4"
            strokeOpacity="0.7"
          />
          <line
            x1={padL}
            x2={padL + plotW}
            y1={medPxY}
            y2={medPxY}
            stroke="var(--ink-muted)"
            strokeDasharray="4 4"
            strokeOpacity="0.7"
          />

          {/* Rótulos dos 4 quadrantes */}
          <text
            x={padL + 8}
            y={padT + 14}
            fill="var(--rose-ink)"
            fontSize="10.5"
            fontWeight="700"
          >
            Quente e sem árvore
          </text>
          <text
            x={padL + plotW - 8}
            y={padT + 14}
            textAnchor="end"
            fill="var(--amber-ink)"
            fontSize="10"
            fontWeight="600"
          >
            Quente, mas arborizado
          </text>
          <text
            x={padL + 8}
            y={padT + plotH - 8}
            fill="var(--ink-muted)"
            fontSize="10"
            fontWeight="600"
          >
            Mais fresco e sem árvore
          </text>
          <text
            x={padL + plotW - 8}
            y={padT + plotH - 8}
            textAnchor="end"
            fill="var(--emerald)"
            stroke="var(--surface-solid)"
            strokeWidth="3.5"
            paintOrder="stroke"
            fontSize="10.5"
            fontWeight="700"
          >
            Mais fresco e arborizado
          </text>

          {/* Bolhas dos 119 bairros */}
          <g>
            {eligible.map((b) => {
              const cx = toX(b.arborizacao_pct as number);
              const cy = toY(b.temp_superficie_c as number);
              const r = 3.5 + Math.sqrt(b.populacao / maxPop) * 10;
              const isHotNoTree =
                (b.arborizacao_pct as number) < medX &&
                (b.temp_superficie_c as number) >= medY;
              const matchFilter =
                filter === "todos" ||
                (filter === "quente_sem_arvore" && isHotNoTree) ||
                (filter === "criticos" && b.faixa_exposicao === "Crítica");
              const matchZona = !selectedZona || b.zona === selectedZona;
              const highlighted = matchFilter && matchZona;
              const isSel = selectedBairroId === b.id || activeId === b.id;

              return (
                <g key={b.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSel ? r + 2 : r}
                    fill={colorForFaixa(b.faixa_exposicao)}
                    fillOpacity={highlighted ? (isSel ? 0.96 : 0.72) : 0.14}
                    stroke={isSel ? "var(--ink)" : "var(--bg)"}
                    strokeWidth={isSel ? 2 : 0.9}
                    className="cursor-pointer transition-opacity duration-150"
                    role="button"
                    tabIndex={0}
                    aria-label={`${b.nome} (${b.zona}): ${fmtPct(b.arborizacao_pct, 1)} arborização, ${fmtNum(b.temp_superficie_c, 1)} °C`}
                    onMouseEnter={() => setActiveId(b.id)}
                    onFocus={() => setActiveId(b.id)}
                    onClick={() => onSelectBairro(b.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectBairro(b.id);
                      }
                    }}
                  />
                </g>
              );
            })}
          </g>

          {/* Rótulos diretos apenas nos 5 extremos */}
          <g pointerEvents="none">
            {eligible
              .filter((b) => extremeIds.has(b.id))
              .map((b) => {
                const cx = toX(b.arborizacao_pct as number);
                const cy = toY(b.temp_superficie_c as number);
                const alignEnd = cx > width - 110;
                const nearTop = cy < padT + 34;
                const nearBottom = cy > padT + plotH - 36;
                const yOffset = nearTop ? 14 : nearBottom ? -12 : -10;
                return (
                  <text
                    key={`lbl-${b.id}`}
                    x={cx + (alignEnd ? -8 : 8)}
                    y={cy + yOffset}
                    textAnchor={alignEnd ? "end" : "start"}
                    fill="var(--ink)"
                    stroke="var(--surface-solid)"
                    strokeWidth="3.5"
                    paintOrder="stroke"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="var(--display)"
                  >
                    {b.nome}
                  </text>
                );
              })}
          </g>

          {/* Título do eixo X */}
          <text
            x={padL + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            fill="var(--ink-secondary)"
            fontSize="11"
            fontWeight="600"
          >
            Arborização na face de quadra (IBGE 2022 · mediana {fmtPct(medX, 1)}) →
          </text>
        </svg>
      </div>

      <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
        100% baseado em fontes universais (IBGE Censo 2022 + satélite Landsat 9,{" "}
        <strong className="text-[var(--ink)]">sem viés de mapeamento OSM</strong>
        ). O tamanho de cada círculo reflete a população do bairro; as linhas
        tracejadas marcam as medianas de Teresina ({fmtPct(medX, 1)} de
        arborização e {fmtNum(medY, 1)} °C no solo). Clique em qualquer bolha
        para abrir a ficha completa.
      </p>
    </div>
  );
}
