"use client";

import React, { useState } from "react";
import { HelpCircle } from "lucide-react";
import { CornerCard } from "./CornerCard";
import { MetricIcon } from "./MetricIcons";
import { MetricExplainTrigger } from "./MetricExplainModal";

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  accent?: "cobalt" | "solar" | "emerald" | "amber" | "red" | "cyan" | "neutral";
  whatIs?: string;
  compact?: boolean;
  metricDocId?: string;
  iconName?: string;
}

const ACCENT_MAP: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  cobalt: "text-[var(--accent-ink)]",
  solar: "text-[var(--accent-ink)]",
  emerald: "text-emerald-600 dark:text-emerald-400",
  amber: "text-amber-600 dark:text-amber-400",
  red: "text-rose-600 dark:text-rose-400",
  cyan: "text-sky-600 dark:text-sky-400",
  neutral: "text-[var(--ink)]",
};

export function KpiCard({
  label,
  value,
  sublabel,
  accent = "neutral",
  whatIs,
  compact = false,
  metricDocId,
  iconName,
}: KpiCardProps) {
  const [showNote, setShowNote] = useState(false);

  return (
    <CornerCard
      className={`flex min-w-0 flex-col justify-between ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {iconName && (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                <MetricIcon name={iconName} className="h-4 w-4" />
              </span>
            )}
            <span className="text-xs font-medium leading-snug text-[var(--ink-secondary)]">
              {label}
            </span>
          </div>

          {whatIs && !metricDocId && (
            <button
              type="button"
              onClick={() => setShowNote((v) => !v)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
              aria-expanded={showNote}
            >
              <HelpCircle className="h-3 w-3" />
              <span>O que é</span>
            </button>
          )}
        </div>

        <div className={`kpi-value mt-2.5 break-words ${ACCENT_MAP[accent]}`}>
          {value}
        </div>

        {sublabel && (
          <p className="mt-1.5 text-xs leading-snug text-[var(--ink-muted)]">
            {sublabel}
          </p>
        )}

        {whatIs && !metricDocId && showNote && (
          <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
            <strong className="mr-1 font-semibold text-[var(--ink)]">
              O que é:
            </strong>
            {whatIs}
          </div>
        )}
      </div>

      {metricDocId && <MetricExplainTrigger metricId={metricDocId} />}
    </CornerCard>
  );
}
