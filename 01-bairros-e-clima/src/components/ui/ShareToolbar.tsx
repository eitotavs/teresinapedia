"use client";

import React, { useState } from "react";
import { Check, Download, Link2 } from "lucide-react";
import { copyCurrentUrl, exportElementAsPng } from "@/lib/export";

interface ShareToolbarProps {
  captureRef: React.RefObject<HTMLElement | null>;
  filename: string;
  watermarkSource: string;
}

export function ShareToolbar({
  captureRef,
  filename,
  watermarkSource,
}: ShareToolbarProps) {
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleCopy = async () => {
    const ok = await copyCurrentUrl();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownload = async () => {
    setExporting(true);
    await exportElementAsPng(captureRef.current, filename, watermarkSource);
    setExporting(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleDownload}
        disabled={exporting}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        <Download className="h-3.5 w-3.5" />
        <span>
          {exporting ? "Gerando imagem…" : "Baixar imagem"}
        </span>
      </button>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-emerald-700 dark:text-emerald-400">
              Link copiado
            </span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
            <span>Copiar link</span>
          </>
        )}
      </button>
    </div>
  );
}
