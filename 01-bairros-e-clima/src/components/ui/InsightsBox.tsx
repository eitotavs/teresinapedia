"use client";

import React, { useRef, useState } from "react";
import { Download } from "lucide-react";
import { CornerCard } from "./CornerCard";
import { exportElementAsPng } from "@/lib/export";

interface InsightsBoxProps {
  title?: string;
  subtitle?: string;
  bullets: React.ReactNode[];
  exportFilename: string;
  watermarkSource: string;
}

export function InsightsBox({
  title = "O que os dados mostram",
  subtitle,
  bullets,
  exportFilename,
  watermarkSource,
}: InsightsBoxProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    await exportElementAsPng(boxRef.current, exportFilename, watermarkSource);
    setExporting(false);
  };

  return (
    <CornerCard className="p-5 sm:p-6">
      <div ref={boxRef}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold tracking-tight text-[var(--ink)] sm:text-lg">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            data-skip
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-ink)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
            <span>
              {exporting ? "Gerando PNG…" : "Baixar resumo"}
            </span>
          </button>
        </div>

        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {bullets.map((bullet, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </CornerCard>
  );
}
