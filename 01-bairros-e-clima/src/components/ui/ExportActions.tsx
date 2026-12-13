"use client";

import React, { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { exportElementAsPng, exportRowsAsCsv } from "@/lib/export";

interface ExportActionsProps {
  targetRef: React.RefObject<HTMLElement | null>;
  pngFilename: string;
  csvFilename: string;
  csvRows: Record<string, string | number | boolean | null | undefined>[];
  watermarkSource: string;
}

export function ExportActions({
  targetRef,
  pngFilename,
  csvFilename,
  csvRows,
  watermarkSource,
}: ExportActionsProps) {
  const [busy, setBusy] = useState(false);

  const handlePng = async () => {
    setBusy(true);
    await exportElementAsPng(targetRef.current, pngFilename, watermarkSource);
    setBusy(false);
  };

  const handleCsv = () => {
    exportRowsAsCsv(csvRows, csvFilename);
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handlePng}
        disabled={busy}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:opacity-50"
      >
        <Download className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
        <span>{busy ? "PNG…" : "Imagem"}</span>
      </button>
      <button
        type="button"
        onClick={handleCsv}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
      >
        <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
        <span>CSV</span>
      </button>
    </div>
  );
}
