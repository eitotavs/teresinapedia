"use client";

import React, { useRef, useState } from "react";
import { Flame, ImageDown, ShieldAlert, Trees } from "lucide-react";
import type { BairroCalor } from "@/lib/types";
import { downloadPng } from "@/lib/export";
import {
  formatDec,
  formatInt,
  formatPct,
  formatSigned,
  formatTemp,
  plural,
} from "@/lib/format";
import { MetricExplainTrigger } from "@/components/ui/SharedPrimitives";

export function WrappedAmbientalCard({
  bairro,
  allBairros,
  onSelectId,
  medianaTeresina,
  bairrosElegiveis,
  urbanaFator,
  vegetacaoDeltaPct,
}: {
  bairro: BairroCalor;
  allBairros: BairroCalor[];
  onSelectId: (id: string) => void;
  medianaTeresina: number;
  bairrosElegiveis: number;
  urbanaFator: number;
  vegetacaoDeltaPct: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  const forno = bairro.indice_forno;
  const toneColor =
    forno === null
      ? "var(--ink-muted)"
      : forno >= 75
        ? "var(--sem-rose)"
        : forno >= 60
          ? "var(--sem-amber)"
          : "var(--sem-emerald)";

  async function handleExport() {
    if (!cardRef.current || busy) return;
    setBusy(true);
    try {
      const slug = bairro.nome
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      await downloadPng(cardRef.current, `wrapped-ambiental-${slug}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col" data-testid="wrapped-section">
      <div
        ref={cardRef}
        data-testid="wrapped-card"
        className="sheet flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-semibold text-[var(--accent-ink)]">
              Wrapped Ambiental · Teresinapédia
            </span>
            <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-[var(--ink-secondary)]">
              Zona {bairro.zona}
            </span>
          </div>

          <h3 className="mt-3 break-words font-display text-2xl font-bold leading-tight tracking-tight text-[var(--ink)]">
            {bairro.nome}
          </h3>

          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {bairro.elegivel
              ? `Posição #${bairro.rank_forno} de ${bairrosElegiveis} bairros avaliados · ${plural(bairro.populacao, "morador", "moradores")}`
              : `Sem nota no ranking · ${bairro.motivo_inelegivel ?? "Cobertura parcial"}`}
          </p>

          <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
                <Flame
                  className="size-4 shrink-0"
                  style={{ color: toneColor }}
                  aria-hidden="true"
                />
                Índice de Forno
              </span>
              <span
                className="font-mono-num text-xs font-semibold"
                style={{ color: toneColor }}
              >
                {bairro.faixa_forno}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="kpi-value text-[var(--ink)]">
                {forno !== null ? formatDec(forno, 1) : "—"}
              </span>
              <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                / 100 · calor + falta de sombra
              </span>
            </div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--border)]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(4, Math.min(100, forno ?? 0))}%`,
                  backgroundColor: toneColor,
                }}
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3">
              <div className="text-[11px] text-[var(--ink-muted)]">
                Calor no chão (satélite)
              </div>
              <div className="mt-1 font-display text-lg font-bold tabular-nums text-[var(--ink)]">
                {formatTemp(bairro.temp_superficie_c)}
              </div>
              <div className="mt-0.5 font-mono-num text-[11px] text-[var(--ink-secondary)]">
                {bairro.delta_ilha_calor_c !== null
                  ? `${formatSigned(bairro.delta_ilha_calor_c, "°C")} vs média (${formatDec(medianaTeresina)}°C)`
                  : "Sem leitura"}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3">
              <div className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                <Trees
                  className="size-3.5 text-[var(--sem-emerald)]"
                  aria-hidden="true"
                />
                Ruas com árvores
              </div>
              <div className="mt-1 font-display text-lg font-bold tabular-nums text-[var(--ink)]">
                {formatPct(bairro.arborizacao_pct)}
              </div>
              <div className="mt-0.5 font-mono-num text-[11px] text-[var(--ink-secondary)]">
                5+ árvores: {formatPct(bairro.arborizacao_5plus_pct)}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3">
              <div className="text-[11px] text-[var(--ink-muted)]">
                Pontos mais quentes
              </div>
              <div className="mt-1 font-display text-lg font-bold tabular-nums text-[var(--ink)]">
                {formatTemp(bairro.temp_superficie_p90_c)}
              </div>
              <div className="mt-0.5 font-mono-num text-[11px] text-[var(--ink-secondary)]">
                10% mais quentes do bairro
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3">
              <div className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                <ShieldAlert
                  className="size-3.5 text-[var(--sem-amber)]"
                  aria-hidden="true"
                />
                Risco para idosos 60+
              </div>
              <div className="mt-1 font-display text-lg font-bold tabular-nums text-[var(--ink)]">
                {bairro.risco_duplo_60plus !== null
                  ? `${formatDec(bairro.risco_duplo_60plus, 1)}`
                  : "—"}
              </div>
              <div className="mt-0.5 font-mono-num text-[11px] text-[var(--ink-secondary)]">
                Idosos 60+: {formatPct(bairro.pct_idosos_60plus)}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Em 40 anos (MapBiomas): a área construída de Teresina cresceu{" "}
            <strong className="text-[var(--ink)]">
              {formatDec(urbanaFator, 2)}×
            </strong>{" "}
            e a mata nativa caiu{" "}
            <strong className="text-[var(--ink)]">
              {formatDec(Math.abs(vegetacaoDeltaPct), 1)}%
            </strong>
            .
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 font-mono-num text-[11px] text-[var(--ink-muted)]">
          <span>teresinapedia.online/ambiente</span>
          <span>
            Landsat 9 (10/09/2025) · IBGE Censo 2022 · {formatInt(bairro.domicilios)} dom.
          </span>
        </div>
      </div>

      <div
        data-skip="true"
        className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 w-full items-center gap-2 sm:w-auto sm:flex-1">
          <label className="sr-only" htmlFor="wrapped-bairro-select">
            Escolher bairro do Card Wrapped
          </label>
          <select
            id="wrapped-bairro-select"
            value={bairro.id}
            onChange={(e) => onSelectId(e.target.value)}
            className="min-h-10 w-full min-w-0 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 text-xs font-medium text-[var(--ink)]"
          >
            {allBairros.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nome} ({b.zona})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <MetricExplainTrigger metricId="wrapped_ambiental" label="Método" />
          <button
            type="button"
            data-testid="wrapped-png-btn"
            onClick={handleExport}
            disabled={busy}
            className="btn-press inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white disabled:opacity-60"
          >
            <ImageDown className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{busy ? "Gerando…" : "Baixar Wrapped PNG"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
