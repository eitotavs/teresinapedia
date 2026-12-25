"use client";

import { useState } from "react";
import type {
  ApagoesDataset,
  SazonalidadeMes,
  SerieAnualConsolidada,
} from "@/lib/types";
import {
  fmtBRL,
  fmtHours,
  fmtInt,
  fmtNum,
  pluralize,
  type ConjuntoSnapshot,
} from "@/lib/model";

const MESES_SHORT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

export function ConjuntosBarChart({
  items,
  selectedId,
  onSelect,
  compact = false,
}: {
  items: ConjuntoSnapshot[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  if (!items.length) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-6 text-center text-sm text-[var(--ink-secondary)]">
        Nenhum conjunto elétrico corresponde aos filtros atuais.
      </div>
    );
  }

  const maxVal = Math.max(
    12,
    ...items.map((x) => Math.max(x.serie.dec, x.serie.limite_dec ?? 0)),
  );

  return (
    <div
      className={
        compact
          ? "flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]"
          : "space-y-2.5"
      }
      role="list"
      aria-label="Ranking de conjuntos elétricos por DEC"
    >
      <div
        className={
          compact
            ? "flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[11px] text-[var(--ink-secondary)]"
            : "flex flex-wrap items-center gap-x-5 gap-y-1.5 pb-1 text-xs text-[var(--ink-secondary)]"
        }
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: "var(--rose)" }}
            />
            Acima do limite
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: "var(--accent)" }}
            />
            No limite
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-0.5 bg-[var(--ink)]" />
            Teto ANEEL
          </span>
        </div>
        {compact && (
          <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
            {items.length} conjuntos
          </span>
        )}
      </div>

      <div
        className={
          compact
            ? "divide-y divide-[var(--border)] overflow-x-hidden overflow-y-auto overscroll-contain lg:max-h-[488px]"
            : "space-y-2.5"
        }
      >
        {items.map(({ conjunto, serie }) => {
          const barPct = Math.min(100, (serie.dec / maxVal) * 100);
          const limPct =
            serie.limite_dec !== null
              ? Math.min(100, (serie.limite_dec / maxVal) * 100)
              : null;
          const isSelected = selectedId === conjunto.id;
          const statusTone = serie.violou_dec
            ? "badge-rose"
            : serie.limite_dec === null
              ? ""
              : "badge-emerald";
          const statusText = serie.violou_dec
            ? "Acima"
            : serie.limite_dec === null
              ? "Sem teto"
              : "No limite";

          return (
            <button
              key={conjunto.id}
              type="button"
              role="listitem"
              data-conjunto-row={conjunto.id}
              onClick={() => onSelect(conjunto.id)}
              className={
                compact
                  ? `interactive-row group block w-full px-3.5 py-2.5 text-left transition-colors ${
                      isSelected ? "bg-[var(--accent-soft)]" : ""
                    }`
                  : `interactive-row group block w-full rounded-xl border p-3 text-left ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface-elevated)]"
                    }`
              }
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="min-w-0 break-words font-display text-sm font-bold text-[var(--ink)]"
                      title={conjunto.nome}
                    >
                      {conjunto.nome}
                    </span>
                    <span className={`badge text-[10px] ${statusTone}`}>
                      {statusText}
                    </span>
                    {conjunto.escopo === "compartilhado" && (
                      <span className="badge badge-amber text-[10px]">
                        Borda
                      </span>
                    )}
                    {conjunto.isStressSynthetic && (
                      <span className="badge badge-amber text-[10px]">
                        Stress UI
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--ink-muted)]">
                    {conjunto.regiao_referencia}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <div
                    className="font-mono-num text-sm font-bold"
                    style={{
                      color: serie.violou_dec ? "var(--rose-ink)" : "var(--ink)",
                    }}
                  >
                    {fmtHours(serie.dec)}
                  </div>
                  <div className="font-mono-num text-[10.5px] text-[var(--ink-muted)]">
                    Teto {serie.limite_dec !== null ? fmtHours(serie.limite_dec, 1) : "—"}
                  </div>
                </div>
              </div>

              <div className="relative mt-2 h-2.5 w-full rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(2, barPct)}%`,
                    background: serie.violou_dec
                      ? "linear-gradient(90deg, #f59e0b, #f43f5e)"
                      : "linear-gradient(90deg, #2563eb, #38bdf8)",
                  }}
                />
                {limPct !== null && (
                  <div
                    aria-hidden="true"
                    title={`Limite ANEEL: ${fmtHours(serie.limite_dec, 1)}`}
                    className="absolute -top-0.5 h-3.5 w-0.5 rounded-full bg-[var(--ink)]"
                    style={{ left: `calc(${limPct}% - 1px)` }}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Matriz de calor mensal (Conjunto × 12 meses): transforma a tabela mensal da ANEEL
 * em um mapa visual de intensidade colorida para enxergar picos em 1 segundo.
 */
export function ApagoesHeatmap({
  items,
  selectedId,
  onSelect,
}: {
  items: ConjuntoSnapshot[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const validItems = items.filter(
    (x) => !x.conjunto.isStressSynthetic && x.serie.mensal.length > 0,
  );
  if (!validItems.length) return null;

  function cellBg(dec: number): { bg: string; fg: string } {
    if (dec >= 4.0) return { bg: "rgba(225, 29, 72, 0.88)", fg: "#ffffff" };
    if (dec >= 2.2) return { bg: "rgba(244, 63, 94, 0.68)", fg: "#ffffff" };
    if (dec >= 1.4) return { bg: "rgba(245, 158, 11, 0.62)", fg: "#111827" };
    if (dec >= 0.7) return { bg: "rgba(59, 130, 246, 0.42)", fg: "var(--ink)" };
    if (dec > 0) return { bg: "rgba(16, 185, 129, 0.28)", fg: "var(--ink)" };
    return { bg: "var(--glass-inner)", fg: "var(--ink-muted)" };
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--ink)]">Escala mensal (DEC):</span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-xs" style={{ background: "rgba(16,185,129,0.45)" }} />
            &lt;0,7h
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-xs" style={{ background: "rgba(59,130,246,0.55)" }} />
            0,7–1,4h
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-xs" style={{ background: "rgba(245,158,11,0.75)" }} />
            1,4–2,2h
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-xs" style={{ background: "rgba(244,63,94,0.8)" }} />
            2,2–4h
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-xs" style={{ background: "rgba(225,29,72,0.95)" }} />
            ≥4h
          </span>
        </div>
        <span className="font-mono-num text-[var(--ink-muted)]">
          Clique no conjunto p/ abrir ficha
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-2.5">
        <div className="min-w-[660px]">
          <div className="grid grid-cols-[130px_repeat(12,minmax(0,1fr))] items-center gap-1 pb-1.5 text-center font-mono-num text-[10.5px] font-semibold text-[var(--ink-muted)]">
            <div className="text-left pl-1">Conjunto</div>
            {MESES_SHORT.map((m) => (
              <div key={m}>{m}</div>
            ))}
          </div>
          <div className="space-y-1">
            {validItems.map(({ conjunto, serie }) => {
              const byMes = new Map(serie.mensal.map((m) => [m.mes, m.dec]));
              const isSelected = selectedId === conjunto.id;
              return (
                <button
                  key={conjunto.id}
                  type="button"
                  onClick={() => onSelect(conjunto.id)}
                  className={`grid w-full grid-cols-[130px_repeat(12,minmax(0,1fr))] items-center gap-1 rounded-lg px-1 py-0.5 text-left transition-colors hover:bg-[var(--surface-elevated)] ${
                    isSelected ? "ring-1 ring-[var(--accent)]" : ""
                  }`}
                >
                  <span className="truncate pr-1 font-display text-xs font-semibold text-[var(--ink)]">
                    {conjunto.nome}
                  </span>
                  {Array.from({ length: 12 }, (_, idx) => {
                    const mes = idx + 1;
                    const val = byMes.get(mes);
                    if (val === undefined) {
                      return (
                        <span
                          key={mes}
                          className="flex h-7 items-center justify-center rounded-md border border-dashed border-[var(--border)] font-mono-num text-[10px] text-[var(--ink-muted)]"
                        >
                          —
                        </span>
                      );
                    }
                    const style = cellBg(val);
                    return (
                      <span
                        key={mes}
                        title={`${conjunto.nome} · ${MESES_SHORT[idx]}: ${fmtHours(val)}`}
                        className="flex h-7 items-center justify-center rounded-md font-mono-num text-[10.5px] font-semibold"
                        style={{ backgroundColor: style.bg, color: style.fg }}
                      >
                        {val >= 10 ? fmtNum(val, 0) : fmtNum(val, 1)}
                      </span>
                    );
                  })}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ApagaoClimaChart({
  clima,
  overlay: controlledOverlay,
  onOverlayChange,
}: {
  clima: ApagoesDataset["clima_cruzamento"];
  overlay?: "chuva" | "temp";
  onOverlayChange?: (next: "chuva" | "temp") => void;
}) {
  const [internalOverlay, setInternalOverlay] = useState<"chuva" | "temp">("chuva");
  const overlay = controlledOverlay ?? internalOverlay;
  const setOverlay = (next: "chuva" | "temp") => {
    if (onOverlayChange) onOverlayChange(next);
    else setInternalOverlay(next);
  };
  const data: SazonalidadeMes[] = clima.sazonalidade;

  const width = 760;
  const height = 285;
  const padL = 44;
  const padR = 48;
  const padT = 22;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxDec = Math.max(2.2, ...data.map((d) => d.dec_medio_exclusivos)) * 1.12;
  const overlayVals = data.map((d) =>
    overlay === "chuva" ? (d.chuva_media_mm ?? 0) : (d.temp_max_media ?? 30),
  );
  const minOv = overlay === "chuva" ? 0 : 28;
  const maxOv =
    overlay === "chuva"
      ? Math.max(320, ...overlayVals) * 1.08
      : Math.max(40, ...overlayVals) + 1;

  const step = plotW / data.length;
  const barW = Math.min(34, step * 0.56);

  const linePoints = data
    .map((d, i) => {
      const cx = padL + i * step + step / 2;
      const ov =
        overlay === "chuva" ? (d.chuva_media_mm ?? 0) : (d.temp_max_media ?? 30);
      const y = padT + plotH - ((ov - minOv) / (maxOv - minOv || 1)) * plotH;
      return `${cx.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: "var(--accent)" }}
            />
            Chuvoso (Jan–Abr): <strong className="font-mono-num text-[var(--ink)]">{fmtHours(clima.dec_medio_mensal_chuvoso_jan_abr)}/mês</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: "var(--ink-muted)" }}
            />
            Transição (Mai–Ago): <strong className="font-mono-num text-[var(--ink)]">{fmtHours(clima.dec_medio_mensal_transicao_mai_ago)}/mês</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: "var(--amber)" }}
            />
            B-R-O Bró (Set–Dez): <strong className="font-mono-num text-[var(--ink)]">{fmtHours(clima.dec_medio_mensal_bro_bro_set_dez)}/mês</strong>
          </span>
        </div>

        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5"
          role="group"
          aria-label="Variável climática sobreposta"
          data-skip="1"
        >
          <button
            type="button"
            onClick={() => setOverlay("chuva")}
            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              overlay === "chuva"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Chuva (mm) · r = {fmtNum(clima.correlacao_dec_chuva, 2)}
          </button>
          <button
            type="button"
            onClick={() => setOverlay("temp")}
            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              overlay === "temp"
                ? "bg-[var(--amber)] text-zinc-950"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Temp. máx (°C) · r = {fmtNum(clima.correlacao_dec_temp_max, 2)}
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[540px]"
          role="img"
          aria-label={`Sazonalidade mensal de apagões (DEC médio em horas) cruzada com ${
            overlay === "chuva" ? "chuva média mensal em mm" : "temperatura máxima média em graus Celsius"
          } em Teresina`}
        >
          {/* Grade horizontal */}
          {[0, 0.5, 1.0, 1.5, 2.0].map((tick) => {
            if (tick > maxDec) return null;
            const y = padT + plotH - (tick / maxDec) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="var(--chart-grid)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--chart-axis)"
                  fontSize="11"
                  fontFamily="var(--mono)"
                >
                  {tick.toFixed(1)}h
                </text>
              </g>
            );
          })}

          {/* Eixo direito da variável climática */}
          {[0, 0.5, 1].map((frac) => {
            const val = minOv + (maxOv - minOv) * frac;
            const y = padT + plotH - frac * plotH;
            return (
              <text
                key={frac}
                x={width - padR + 8}
                y={y + 4}
                textAnchor="start"
                fill={overlay === "chuva" ? "var(--accent-ink)" : "var(--amber-ink)"}
                fontSize="11"
                fontFamily="var(--mono)"
              >
                {overlay === "chuva" ? `${Math.round(val)}mm` : `${val.toFixed(0)}°C`}
              </text>
            );
          })}

          {/* Barras mensais de DEC */}
          {data.map((d, i) => {
            const cx = padL + i * step + step / 2;
            const h = (d.dec_medio_exclusivos / maxDec) * plotH;
            const y = padT + plotH - h;
            const fill = d.is_chuvoso
              ? "var(--accent)"
              : d.is_bro_bro
                ? "var(--amber)"
                : "var(--ink-muted)";
            return (
              <g key={d.mes}>
                <rect
                  x={cx - barW / 2}
                  y={y}
                  width={barW}
                  height={Math.max(2, h)}
                  rx={4}
                  fill={fill}
                  fillOpacity={0.85}
                >
                  <title>{`${d.label}: DEC médio ${fmtHours(d.dec_medio_exclusivos)} · Chuva ${fmtNum(d.chuva_media_mm, 0)} mm · Temp. máx ${fmtNum(d.temp_max_media, 1)} °C`}</title>
                </rect>
                <text
                  x={cx}
                  y={y - 5}
                  textAnchor="middle"
                  fill="var(--ink)"
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="var(--mono)"
                >
                  {fmtNum(d.dec_medio_exclusivos, 2)}
                </text>
                <text
                  x={cx}
                  y={padT + plotH + 18}
                  textAnchor="middle"
                  fill="var(--chart-axis)"
                  fontSize="11.5"
                  fontWeight={d.mes === clima.pior_mes.mes ? "700" : "500"}
                >
                  {d.label}
                </text>
              </g>
            );
          })}

          <defs>
            <linearGradient id="clima-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={overlay === "chuva" ? "#10b981" : "#f43f5e"}
                stopOpacity="0.28"
              />
              <stop
                offset="100%"
                stopColor={overlay === "chuva" ? "#10b981" : "#f43f5e"}
                stopOpacity="0.02"
              />
            </linearGradient>
          </defs>

          {/* Área suave sob a curva climática */}
          <polygon
            fill="url(#clima-area-grad)"
            points={`${(padL + step / 2).toFixed(1)},${(padT + plotH).toFixed(1)} ${linePoints} ${(padL + (data.length - 1) * step + step / 2).toFixed(1)},${(padT + plotH).toFixed(1)}`}
          />

          {/* Curva climática */}
          <polyline
            fill="none"
            stroke={overlay === "chuva" ? "var(--emerald)" : "var(--rose)"}
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={linePoints}
          />
          {data.map((d, i) => {
            const cx = padL + i * step + step / 2;
            const ov =
              overlay === "chuva" ? (d.chuva_media_mm ?? 0) : (d.temp_max_media ?? 30);
            const y = padT + plotH - ((ov - minOv) / (maxOv - minOv || 1)) * plotH;
            return (
              <circle
                key={`pt-${d.mes}`}
                cx={cx}
                cy={y}
                r={3.5}
                fill="var(--bg)"
                stroke={overlay === "chuva" ? "var(--emerald)" : "var(--rose)"}
                strokeWidth="2"
              />
            );
          })}
        </svg>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <strong className="text-[var(--ink)]">Leitura honesta dos dados:</strong>{" "}
        em Teresina ({clima.periodo_base_anos[0]}–{clima.periodo_base_anos[1]}), os
        apagões têm padrão <strong className="text-[var(--ink)]">bimodal</strong>,
        mas atingem o pico no <strong className="text-[var(--ink)]">período chuvoso</strong>{" "}
        ({fmtHours(clima.dec_medio_mensal_chuvoso_jan_abr)}/mês, máximo em{" "}
        {clima.pior_mes.label} com {fmtHours(clima.pior_mes.dec)}, r ={" "}
        {fmtNum(clima.correlacao_dec_chuva, 2)} com chuva), voltam a subir no{" "}
        <strong className="text-[var(--ink)]">B-R-O Bró</strong> (
        {fmtHours(clima.dec_medio_mensal_bro_bro_set_dez)}/mês) e caem ao mínimo em{" "}
        {clima.melhor_mes.label} ({fmtHours(clima.melhor_mes.dec)}).
      </p>
    </div>
  );
}

export function HistoricoAnualChart({
  series,
  selectedYear,
  onSelectYear,
}: {
  series: SerieAnualConsolidada[];
  selectedYear: number;
  onSelectYear: (year: number) => void;
}) {
  const maxVal = Math.max(
    14,
    ...series.map((s) => Math.max(s.dec_medio ?? 0, s.limite_dec_medio ?? 0)),
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {series.map((row) => {
          const dec = row.dec_medio ?? 0;
          const lim = row.limite_dec_medio ?? 0;
          const active = row.ano === selectedYear;
          const over = row.completo && lim > 0 && dec > lim;
          const barHeightPct = Math.max(8, (dec / maxVal) * 100);
          const limHeightPct = lim > 0 ? Math.min(100, (lim / maxVal) * 100) : null;

          return (
            <button
              key={row.ano}
              type="button"
              onClick={() => onSelectYear(row.ano)}
              aria-pressed={active}
              className={`interactive-row flex flex-col justify-between rounded-xl border p-3 text-left ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border)] bg-[var(--surface-elevated)]"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-num text-xs font-bold text-[var(--ink)]">
                  {row.ano}
                </span>
                {!row.completo && (
                  <span className="font-mono-num text-[10px] text-[var(--amber-ink)]">
                    {row.meses_apurados}m
                  </span>
                )}
              </div>

              <div className="relative my-3 flex h-24 items-end">
                <div
                  className="w-full rounded-t-md"
                  style={{
                    height: `${barHeightPct}%`,
                    backgroundColor: !row.completo
                      ? "var(--amber)"
                      : over
                        ? "var(--rose)"
                        : "var(--accent)",
                    opacity: active ? 1 : 0.82,
                  }}
                />
                {limHeightPct !== null && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[var(--ink)] opacity-75"
                    style={{ bottom: `${limHeightPct}%` }}
                  />
                )}
              </div>

              <div>
                <div className="font-mono-num text-sm font-bold text-[var(--ink)]">
                  {fmtHours(row.dec_medio)}
                </div>
                <div className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  Teto {fmtHours(row.limite_dec_medio, 1)}
                </div>
                <div className="mt-1 font-mono-num text-[10.5px] text-[var(--ink-secondary)]">
                  {row.compensacao_rs !== null
                    ? `Comp. ${fmtBRL(row.compensacao_rs, true)}`
                    : "Comp. n/d (pré-2024)"}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[var(--ink-muted)]">
        Clique em qualquer ano para atualizar o recorte de toda a página. A linha
        tracejada marca o limite regulatório médio ponderado da ANEEL. Compensações
        individuais detalhadas em R$ constam na base ANEEL a partir de 2024.
      </p>
    </div>
  );
}

export function ConjuntoMiniMensal({
  mensal,
}: {
  mensal: { mes: number; dec: number; fec: number; comp_rs: number }[];
}) {
  const byMes = new Map(mensal.map((m) => [m.mes, m]));
  const maxDec = Math.max(1, ...mensal.map((m) => m.dec));

  return (
    <div className="grid grid-cols-12 items-end gap-1 pt-2">
      {MESES_SHORT.map((label, idx) => {
        const m = byMes.get(idx + 1);
        const hPct = m ? Math.max(6, (m.dec / maxDec) * 100) : 0;
        return (
          <div key={label} className="flex flex-col items-center gap-1">
            <div className="flex h-20 w-full items-end rounded-t bg-[var(--surface-subtle)]">
              {m && (
                <div
                  className="w-full rounded-t"
                  style={{
                    height: `${hPct}%`,
                    backgroundColor:
                      idx >= 8 ? "var(--amber)" : idx <= 3 ? "var(--accent)" : "var(--ink-muted)",
                  }}
                  title={`${label}: DEC ${fmtHours(m.dec)} · FEC ${fmtNum(m.fec, 2)}x · Comp. ${fmtBRL(m.comp_rs)}`}
                />
              )}
            </div>
            <span className="font-mono-num text-[9.5px] text-[var(--ink-muted)]">
              {label.slice(0, 1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ConjuntoCompensacaoGuide({
  conjuntoNome,
  dec,
  limiteDec,
  violouDec,
  compRs,
  compUcs,
  ano,
}: {
  conjuntoNome: string;
  dec: number;
  limiteDec: number | null;
  violouDec: boolean;
  compRs: number | null;
  compUcs: number | null;
  ano: number;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-[var(--ink)]">
          Guia de compensação na conta de luz (REN 1000/2021 ANEEL)
        </h3>
        <span className="badge badge-accent">Informativo</span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
        Em {ano}, o conjunto <strong className="text-[var(--ink)]">{conjuntoNome}</strong>{" "}
        registrou <strong className="font-mono-num text-[var(--ink)]">{fmtHours(dec)}</strong>{" "}
        {limiteDec !== null ? (
          <>
            frente ao teto regulatório de{" "}
            <strong className="font-mono-num text-[var(--ink)]">{fmtHours(limiteDec, 1)}</strong>{" "}
            ({violouDec ? "acima do limite coletivo" : "dentro do limite coletivo"}).
          </>
        ) : (
          <>sem teto regulatório informado no registro.</>
        )}{" "}
        {compRs !== null && compRs > 0 && (
          <>
            A distribuidora creditou{" "}
            <strong className="font-mono-num text-[var(--ink)]">{fmtBRL(compRs)}</strong> em{" "}
            <strong className="font-mono-num text-[var(--ink)]">
              {fmtInt(compUcs)}
            </strong>{" "}
            faturas-mês nesse conjunto.
          </>
        )}
      </p>

      <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <li>
          <strong className="text-[var(--ink)]">Confira os 4 indicadores na sua fatura:</strong>{" "}
          a Equatorial Piauí é obrigada a imprimir mensalmente o seu{" "}
          <span className="font-mono-num">DIC</span> (duração individual),{" "}
          <span className="font-mono-num">FIC</span> (frequência individual),{" "}
          <span className="font-mono-num">DMIC</span> (duração máxima contínua) e{" "}
          <span className="font-mono-num">DICRI</span> (dia crítico) junto aos limites
          mensal, trimestral e anual da sua unidade consumidora.
        </li>
        <li>
          <strong className="text-[var(--ink)]">Crédito automático em até 2 meses:</strong>{" "}
          se qualquer indicador individual ultrapassar o limite, o ressarcimento deve
          aparecer automaticamente como desconto na conta de luz em até 2 ciclos de
          faturamento (sem precisar abrir processo).
        </li>
        <li>
          <strong className="text-[var(--ink)]">Se o crédito não vier:</strong>{" "}
          registre protocolo na Equatorial Piauí (0800 086 0800 / agência virtual) e,
          se não resolvido, escale à Ouvidoria da distribuidora ou à ANEEL (167 /
          consumidor.gov.br).
        </li>
      </ol>

      <p className="mt-2.5 border-t border-[var(--border)] pt-2 text-[11px] text-[var(--ink-muted)]">
        Conteúdo estritamente informativo baseado na Resolução Normativa ANEEL nº
        1.000/2021 (PRODIST Módulo 8). Não substitui orientação jurídica ou perícia
        técnica individual.
      </p>
    </div>
  );
}
