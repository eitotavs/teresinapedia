"use client";

import React from "react";

export interface HorizontalBarItem {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  displayValue: string;
  accent?: string;
}

interface HorizontalBarChartProps {
  items: HorizontalBarItem[];
  maxValue?: number;
  referenceLine?: number;
  referenceLabel?: string;
  onSelect?: (id: string) => void;
}

/**
 * Gráfico de barras horizontais editorial (jornalismo de dados):
 * - Rótulo nítido à esquerda
 * - Barra retangular sólida e espessa sem trilho cinza de fundo
 * - Valor tabular em negrito colado imediatamente na ponta da barra
 */
export function HorizontalBarChart({
  items,
  maxValue,
  onSelect,
}: HorizontalBarChartProps) {
  const positiveMax = Math.max(
    ...items.map((i) => (Number.isFinite(i.value) ? Math.max(0, i.value) : 0)),
    1
  );
  // Usa o máximo do recorte para dar contraste visual real entre as barras (estilo editorial),
  // respeitando teto explícito apenas se for menor ou próximo
  const scaleMax =
    maxValue !== undefined && maxValue > 0 && positiveMax > maxValue * 0.85
      ? maxValue
      : positiveMax;

  return (
    <div className="space-y-1">
      {items.map((item) => {
        const ratio = Math.max(0.04, Math.min(1, item.value / scaleMax));
        // Reserva ~22% da coluna direita para o rótulo numérico colado à ponta da barra
        const barPct = +(ratio * 76).toFixed(2);

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect?.(item.id)}
            title={`${item.label}${item.sublabel ? ` (${item.sublabel})` : ""}: ${item.displayValue} — clique para abrir a ficha`}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[var(--surface-elevated)]"
          >
            {/* Coluna esquerda: Nome do bairro + zona compacta */}
            <div className="w-[42%] shrink-0 truncate text-[13px] leading-tight">
              <span className="font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--accent-ink)]">
                {item.label}
              </span>
              {item.sublabel && (
                <span className="ml-1 text-[11px] font-normal text-[var(--ink-muted)]">
                  ({item.sublabel})
                </span>
              )}
            </div>

            {/* Coluna direita: Barra retangular grossa + número colado na ponta */}
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div
                className="h-[18px] shrink-0 rounded-[3px] transition-all duration-300 group-hover:brightness-110"
                style={{
                  width: `${barPct}%`,
                  backgroundColor: item.accent ?? "var(--accent)",
                }}
              />
              <span className="tabular-nums shrink-0 font-mono text-xs font-bold text-[var(--ink)]">
                {item.displayValue}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
