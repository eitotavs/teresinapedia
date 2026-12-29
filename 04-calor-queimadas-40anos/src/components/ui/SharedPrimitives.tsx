"use client";

import React, { useId, useLayoutEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  CircleHelp,
  Download,
  ImageDown,
  Link2,
  RotateCcw,
  X,
} from "lucide-react";
import { METRIC_DOCS } from "@/lib/metrics-docs";
import { downloadCsv, downloadPng, type CsvRow } from "@/lib/export";
import { formatDateBR } from "@/lib/format";

export function StressBanner({ onExit }: { onExit: () => void }) {
  return (
    <div
      role="status"
      data-testid="stress-banner"
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-[var(--sem-amber-soft)] px-4 py-2.5 text-xs text-[var(--ink)]"
    >
      <div className="flex min-w-0 items-center gap-2">
        <AlertTriangle
          className="size-4 shrink-0 text-[var(--sem-amber)]"
          aria-hidden="true"
        />
        <span className="min-w-0">
          <strong>Modo stress de UI ativo</strong> (<code>?stress=1</code>):
          registros extremos sintéticos injetados para auditoria visual.
        </span>
      </div>
      <button
        type="button"
        onClick={onExit}
        className="btn-press inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--ink)]"
      >
        <X className="size-3.5" aria-hidden="true" />
        <span>Sair do modo stress</span>
      </button>
    </div>
  );
}

export function PageIntro({
  question,
  subtitle,
  sourceLabel,
  sourceHref,
  updatedAt,
  methodology,
  art,
}: {
  question: string;
  subtitle: string;
  sourceLabel: string;
  sourceHref: string;
  updatedAt: string;
  methodology: React.ReactNode;
  art?: React.ReactNode;
}) {
  return (
    <section className="mb-4 flex items-center justify-between gap-6 pt-3 sm:pt-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={sourceHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-emerald-500/35 bg-[var(--sem-emerald-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sem-emerald)]"
          >
            <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{sourceLabel}</span>
          </a>
          <span className="font-mono-num text-xs text-[var(--ink-muted)]">
            Atualizado em {formatDateBR(updatedAt)}
          </span>
        </div>

        <h1 className="mt-1.5 max-w-[34ch] font-display text-[clamp(1.4rem,2.5vw,2.15rem)] font-bold leading-[1.1] tracking-[-0.03em] text-[var(--ink)] text-balance">
          {question}
        </h1>

        <p className="mt-1 hidden max-w-[76ch] text-xs leading-snug text-[var(--ink-secondary)] sm:block sm:text-sm">
          {subtitle}
        </p>

        <details className="mt-2.5 max-w-[72ch] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--glass-highlight)] backdrop-blur-md">
          <summary className="hover-surface flex min-h-10 cursor-pointer list-none items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[var(--ink)]">
            <BookOpen
              className="size-4 shrink-0 text-[var(--accent-ink)]"
              aria-hidden="true"
            />
            <span>Como ler esta página</span>
            <span
              className="ml-auto font-mono-num text-sm text-[var(--ink-muted)]"
              aria-hidden="true"
            >
              +
            </span>
          </summary>
          <div className="space-y-2 border-t border-[var(--border)] px-4 py-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {methodology}
          </div>
        </details>
      </div>
      {art && (
        <div className="hidden w-[34%] max-w-[440px] shrink-0 md:block">
          {art}
        </div>
      )}
    </section>
  );
}

export function CopyLinkButton({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`btn-press hover-surface inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] font-medium text-[var(--ink-secondary)] ${
        compact ? "min-h-9 px-3 text-xs" : "min-h-10 px-3.5 text-xs"
      }`}
    >
      <Link2 className="size-3.5 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />
      <span aria-live="polite">{copied ? "Link copiado" : "Copiar link"}</span>
    </button>
  );
}

export function ActiveFilterBar({
  summary,
  hasFilters,
  onClear,
}: {
  summary: string;
  hasFilters: boolean;
  onClear: () => void;
}) {
  return (
    <div
      data-testid="active-filter-bar"
      className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs shadow-[var(--glass-highlight)] backdrop-blur-md"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-[var(--ink-secondary)]">
        <span className="font-semibold text-[var(--ink)]">Recorte ativo</span>
        <span className="text-[var(--border-strong)]" aria-hidden="true">
          ·
        </span>
        <span className="min-w-0 break-words">{summary}</span>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {hasFilters && (
          <button
            type="button"
            onClick={onClear}
            className="btn-press hover-surface inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--ink-secondary)]"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Limpar</span>
          </button>
        )}
        <CopyLinkButton compact />
      </div>
    </div>
  );
}

export function InsightsSummary({
  title = "O que os dados mostram",
  sourceCredit,
  exportName,
  children,
}: {
  title?: string;
  sourceCredit: string;
  exportName: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleExport() {
    if (!ref.current || busy) return;
    setBusy(true);
    try {
      await downloadPng(ref.current, exportName);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      ref={ref}
      data-testid="insights-summary"
      className="card-surface mb-6 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-display text-base font-bold tracking-tight text-[var(--ink)] sm:text-lg">
          {title}
        </h2>
        <button
          type="button"
          data-skip="true"
          data-testid="insights-png-btn"
          onClick={handleExport}
          disabled={busy}
          className="btn-press inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-xs font-semibold text-white disabled:opacity-60"
        >
          <ImageDown className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{busy ? "Gerando…" : "Baixar imagem"}</span>
        </button>
      </div>
      <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        {children}
      </div>
      <div className="mt-3 border-t border-[var(--border)] pt-2.5 font-mono-num text-[11px] text-[var(--ink-muted)]">
        Teresinapédia · {sourceCredit}
      </div>
    </div>
  );
}

export function DetailModal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="tp-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tp-dialog-panel">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="break-words font-display text-lg font-bold tracking-tight text-[var(--ink)]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ficha"
            className="btn-press hover-surface inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-4">
          {children}
        </div>
      </div>
    </dialog>
  );
}

export function MetricExplainTrigger({
  metricId,
  label = "Como essa métrica é feita?",
}: {
  metricId: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const doc = METRIC_DOCS[metricId];
  if (!doc) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-press hover-surface inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 text-xs font-medium text-[var(--ink-secondary)]"
      >
        <CircleHelp
          className="size-3.5 shrink-0 text-[var(--accent-ink)]"
          aria-hidden="true"
        />
        <span>{label}</span>
      </button>

      {open && (
        <DetailModal
          title={doc.title}
          subtitle={doc.source}
          onClose={() => setOpen(false)}
        >
          <div className="space-y-4 text-sm">
            <p className="leading-relaxed text-[var(--ink)]">
              {doc.shortDefinition}
            </p>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="text-xs font-semibold text-[var(--ink-muted)]">
                Fórmula e critério
              </div>
              <p className="mt-1.5 break-words font-mono-num text-xs leading-relaxed text-[var(--accent-ink)]">
                {doc.formula}
              </p>
              <div className="mt-2 border-t border-[var(--border)] pt-2 font-mono-num text-[11px] text-[var(--ink-muted)]">
                {doc.tableCode}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[var(--ink)]">
                O que entra na conta
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {doc.whatCounts}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <h3 className="text-xs font-semibold text-[var(--ink)]">
                Limitações e cuidados de leitura
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {doc.limitations}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <a
                href={doc.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-ink)] hover:underline"
              >
                <span>Consultar fonte oficial</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-press inline-flex min-h-10 cursor-pointer items-center rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white"
              >
                Entendi
              </button>
            </div>
          </div>
        </DetailModal>
      )}
    </>
  );
}

export function DataPanel({
  title,
  subtitle,
  sourceCredit,
  metricId,
  csvRows,
  exportSlug,
  testId,
  headerRight,
  children,
}: {
  title: string;
  subtitle?: string;
  sourceCredit: string;
  metricId: string;
  csvRows?: CsvRow[];
  exportSlug: string;
  testId?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  async function handlePng() {
    if (!sheetRef.current || busy) return;
    setBusy(true);
    try {
      await downloadPng(sheetRef.current, exportSlug);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-6" data-testid={testId}>
      <div
        ref={sheetRef}
        className="sheet card-surface overflow-hidden p-4 sm:p-5"
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-tight text-[var(--ink)] sm:text-xl">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          {headerRight && (
            <div data-skip="true" className="shrink-0">
              {headerRight}
            </div>
          )}
        </div>

        {children}

        <div className="mt-4 border-t border-[var(--border)] pt-2.5 font-mono-num text-[11px] text-[var(--ink-muted)]">
          Teresinapédia · {sourceCredit}
        </div>
      </div>

      <div
        data-skip="true"
        className="mt-2.5 flex flex-wrap items-center justify-between gap-2"
      >
        <MetricExplainTrigger metricId={metricId} />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid={testId ? `${testId}-png` : undefined}
            onClick={handlePng}
            disabled={busy}
            className="btn-press inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            <ImageDown className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{busy ? "Gerando…" : "Baixar imagem"}</span>
          </button>
          {csvRows && csvRows.length > 0 && (
            <button
              type="button"
              data-testid={testId ? `${testId}-csv` : undefined}
              onClick={() => downloadCsv(csvRows, exportSlug)}
              className="btn-press hover-surface inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-secondary)]"
            >
              <Download className="size-3.5 shrink-0" aria-hidden="true" />
              <span>CSV</span>
            </button>
          )}
          <CopyLinkButton />
        </div>
      </div>
    </section>
  );
}
