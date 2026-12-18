"use client";

import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronRight, Info, X } from "lucide-react";
import { METRIC_DOCS } from "@/lib/metrics-docs";
import { MetricIcon } from "./MetricIcons";

interface MetricExplainTriggerProps {
  metricId: string;
  label?: string;
  compact?: boolean;
}

export function MetricExplainTrigger({
  metricId,
  label = "Como essa métrica é feita?",
  compact = false,
}: MetricExplainTriggerProps): React.ReactElement {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const doc = METRIC_DOCS[metricId];

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  if (!doc) {
    return <></>;
  }

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
        >
          <Info className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group mt-3 flex w-full cursor-pointer items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-left text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent-ink)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />
            <span>{label}</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--accent-ink)]" />
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none items-center justify-center bg-transparent p-4 open:flex backdrop:bg-[var(--overlay)]"
      >
        <div className="relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] text-[var(--ink)] shadow-2xl backdrop-blur-xl">
          {/* Cabeçalho */}
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                <MetricIcon name={doc.id} className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3
                  id={titleId}
                  className="font-display text-base font-bold tracking-tight text-[var(--ink)] sm:text-lg"
                >
                  {doc.title}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {doc.source}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar explicação da métrica"
              className="cursor-pointer rounded-full border border-[var(--border)] p-1.5 text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Corpo */}
          <div className="space-y-4 overflow-y-auto overscroll-contain px-5 py-4 text-sm">
            <p className="leading-relaxed text-[var(--ink)]">
              {doc.shortDefinition}
            </p>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="text-xs font-medium text-[var(--ink-muted)]">
                Fórmula oficial
              </div>
              <p className="font-mono mt-1.5 text-xs leading-relaxed text-[var(--accent-ink)]">
                {doc.formula}
              </p>
              <div className="mt-2.5 border-t border-[var(--border)] pt-2 font-mono text-[11px] text-[var(--ink-muted)]">
                {doc.tableCode}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[var(--ink)]">
                O que entra na conta
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {doc.whatCounts}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <h4 className="text-xs font-semibold text-[var(--ink)]">
                Limitações e cuidados de leitura
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {doc.limitations}
              </p>
            </div>
          </div>

          {/* Rodapé */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3">
            {doc.sourceUrl ? (
              <a
                href={doc.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
              >
                <span>Consultar fonte oficial</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <span className="text-xs text-[var(--ink-muted)]">
                Dados públicos oficiais · IBGE 2211001
              </span>
            )}

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Entendi
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
