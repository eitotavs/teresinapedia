"use client";

import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { Check, Download, Link2, X } from "lucide-react";
import { copyCurrentUrl, exportElementAsPng } from "@/lib/export";

interface DetailDrawerProps {
  open: boolean;
  onClose: () => void;
  eyebrow: string;
  title: string;
  subtitle?: string;
  exportFilename: string;
  watermarkSource: string;
  leftPanel?: React.ReactNode;
  children: React.ReactNode;
}

export function DetailDrawer({
  open,
  onClose,
  eyebrow,
  title,
  subtitle,
  exportFilename,
  watermarkSource,
  leftPanel,
  children,
}: DetailDrawerProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (document.activeElement === document.body) {
        document.getElementById("conteudo")?.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const handleCopy = async () => {
    const ok = await copyCurrentUrl();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePng = async () => {
    setExporting(true);
    await exportElementAsPng(cardRef.current, exportFilename, watermarkSource);
    setExporting(false);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none justify-end overflow-hidden bg-transparent p-0 open:flex backdrop:bg-[var(--overlay)] backdrop:backdrop-blur-xs"
    >
      {leftPanel && (
        <div className="pointer-events-none hidden flex-1 items-center justify-center p-5 lg:flex xl:p-8">
          <div className="pointer-events-auto h-[min(86vh,760px)] w-full max-w-3xl">
            {leftPanel}
          </div>
        </div>
      )}

      <aside
        className="relative flex h-full w-full max-w-xl shrink-0 flex-col border-l border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] p-5">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[var(--accent-ink)]">
              {eyebrow}
            </div>
            <h3 id={titleId} className="font-display mt-0.5 truncate text-xl font-bold text-[var(--ink)]">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar ficha"
            className="cursor-pointer rounded-full border border-[var(--border)] p-2 text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-2.5">
          <button
            type="button"
            onClick={handlePng}
            disabled={exporting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? "Gerando card…" : "Baixar card"}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-400">
                  Link da ficha copiado
                </span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                <span>Copiar link da ficha</span>
              </>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 pb-24">
          <div ref={cardRef} className="space-y-4">
            {children}
          </div>
        </div>
      </aside>
    </dialog>
  );
}
