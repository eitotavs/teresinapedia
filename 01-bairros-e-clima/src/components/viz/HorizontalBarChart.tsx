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

export function HorizontalBarChart({
  items,
  maxValue,
  referenceLine,
  referenceLabel,
  onSelect,
}: HorizontalBarChartProps) {
  const max =
    maxValue ?? Math.max(...items.map((i) => i.value), referenceLine ?? 0, 1);

  return (
    <div className="space-y-1.5">
      {referenceLine !== undefined && referenceLabel && (
        <div className="mb-2 flex items-center justify-end gap-2 text-[11px] text-[var(--ink-muted)]">
          <span className="inline-block h-2.5 w-0.5 rounded-full bg-[var(--ink)]/50" />
          <span>{referenceLabel}</span>
        </div>
      )}

      {items.map((item, idx) => {
        const pctWidth = Math.max(2, Math.min(100, (item.value / max) * 100));
        const refPos =
          referenceLine !== undefined
            ? Math.max(0, Math.min(100, (referenceLine / max) * 100))
            : null;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect?.(item.id)}
            className="group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-transparent px-2.5 py-2 text-left transition-colors hover:border-[var(--border)] hover:bg-[var(--surface-elevated)]"
          >
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex min-w-0 items-baseline gap-2">
                <span className="tabular-nums font-mono text-[11px] text-[var(--ink-muted)]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="truncate text-sm font-medium text-[var(--ink)] group-hover:text-[var(--accent-ink)]">
                  {item.label}
                </span>
                {item.sublabel && (
                  <span className="hidden truncate text-[11px] text-[var(--ink-muted)] sm:inline">
                    {item.sublabel}
                  </span>
                )}
              </div>
              <span className="tabular-nums shrink-0 font-mono text-xs font-semibold text-[var(--ink)]">
                {item.displayValue}
              </span>
            </div>

            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pctWidth}%`,
                  backgroundColor: item.accent ?? "var(--accent)",
                }}
              />
              {refPos !== null && (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-[var(--ink)]/55"
                  style={{ left: `${refPos}%` }}
                />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
