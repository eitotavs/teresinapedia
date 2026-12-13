"use client";

import React, { useState } from "react";
import { ChevronDown, Info } from "lucide-react";

interface MethodologyBoxProps {
  title?: string;
  points: string[];
  limitations?: string;
  sourceLinks?: { label: string; url: string }[];
}

export function MethodologyBox({
  title = "Como ler esta página",
  points,
  limitations,
  sourceLinks,
}: MethodologyBoxProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[var(--surface-elevated)] sm:px-5"
      >
        <div className="flex items-center gap-2.5">
          <Info className="h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
          <span className="text-sm font-semibold text-[var(--ink)]">
            {title}
          </span>
          <span className="hidden text-xs text-[var(--ink-muted)] sm:inline">
            metodologia, fórmulas e limitações oficiais
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="space-y-3 border-t border-[var(--border)] px-4 py-4 text-xs leading-relaxed text-[var(--ink-secondary)] sm:px-5">
          <ul className="space-y-2">
            {points.map((pt, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          {limitations && (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-[var(--ink-secondary)]">
              <strong className="mr-1.5 font-semibold text-[var(--ink)]">
                Limitações:
              </strong>
              {limitations}
            </p>
          )}

          <p className="text-[11px] italic text-[var(--ink-muted)]">
            Nota editorial: dado público é ponto de partida para diagnóstico
            urbano, jornalismo de dados e cobrança cidadã — nunca acusação
            automática.
          </p>

          {sourceLinks && sourceLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                Fontes oficiais:
              </span>
              {sourceLinks.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[11px] text-[var(--accent-ink)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-[var(--accent)]"
                >
                  {src.label} ↗
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
