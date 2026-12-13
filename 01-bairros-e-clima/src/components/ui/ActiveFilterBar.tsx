"use client";

import React from "react";
import { RotateCcw } from "lucide-react";

export interface ActiveRecorteItem {
  label: string;
  value: string;
}

interface ActiveFilterBarProps {
  items: ActiveRecorteItem[];
  onReset?: () => void;
  hasCustomFilters?: boolean;
}

export function ActiveFilterBar({
  items,
  onReset,
  hasCustomFilters = false,
}: ActiveFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-ink)]">
          Recorte ativo
        </span>
        {items.map((item, idx) => (
          <React.Fragment key={item.label}>
            {idx > 0 && (
              <span className="text-[var(--ink-muted)]" aria-hidden="true">
                /
              </span>
            )}
            <span className="text-[var(--ink-secondary)]">
              <span className="text-[var(--ink-muted)]">{item.label}:</span>{" "}
              <strong className="font-semibold text-[var(--ink)]">
                {item.value}
              </strong>
            </span>
          </React.Fragment>
        ))}
      </div>

      {hasCustomFilters && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Limpar filtros</span>
        </button>
      )}
    </div>
  );
}
