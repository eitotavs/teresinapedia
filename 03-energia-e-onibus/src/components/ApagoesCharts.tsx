"use client";

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import type {
  ApagoesDataset,
  ConjuntoEletrico,
  ConjuntoSerieAnual,
  SazonalidadeMes,
  SerieAnualConsolidada,
  SerieMensalTeresina,
} from "@/lib/types";
import {
  computeSafeAvgCompPerUc,
  evaluateInvoiceCompliance,
  fmtBRL,
  fmtHours,
  fmtInt,
  fmtNum,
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

const MESES_FULL = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

/** Curva cúbica monótona (Fritsch-Carlson / monotoneX) sem overshoot artificial. */
function buildMonotonePath(pts: { x: number; y: number }[]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    dy.push(pts[i + 1].y - pts[i].y);
    m.push(dy[i] / (dx[i] || 1));
  }
  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = m[0];
  tangents[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (m[i - 1] + m[i]) / 2;
    }
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(m[i]) < 1e-6) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const a = tangents[i] / m[i];
    const b = tangents[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      tangents[i] = t * a * m[i];
      tangents[i + 1] = t * b * m[i];
    }
  }
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const cx1 = pts[i].x + h;
    const cy1 = pts[i].y + tangents[i] * h;
    const cx2 = pts[i + 1].x - h;
    const cy2 = pts[i + 1].y - tangents[i + 1] * h;
    d += ` C ${cx1.toFixed(1)},${cy1.toFixed(1)} ${cx2.toFixed(1)},${cy2.toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

export function ConjuntosBarChart({
  items,
  selectedId,
  hoveredId,
  onHoverChange,
  onSelect,
  compact = false,
}: {
  items: ConjuntoSnapshot[];
  selectedId: string | null;
  hoveredId?: string | null;
  onHoverChange?: (id: string | null) => void;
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
      aria-label="Ranking de conjuntos elétricos por horas sem luz (DEC)"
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
            Acima do teto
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
          const isHovered = hoveredId === conjunto.id;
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
              onMouseEnter={() => onHoverChange?.(conjunto.id)}
              onMouseLeave={() =>
                onHoverChange?.(hoveredId === conjunto.id ? null : (hoveredId ?? null))
              }
              onFocus={() => onHoverChange?.(conjunto.id)}
              onBlur={() =>
                onHoverChange?.(hoveredId === conjunto.id ? null : (hoveredId ?? null))
              }
              onClick={() => onSelect(conjunto.id)}
              className={
                compact
                  ? `interactive-row group block min-h-[44px] w-full px-3.5 py-2.5 text-left transition-colors ${
                      isSelected || isHovered ? "bg-[var(--accent-soft)]" : ""
                    }`
                  : `interactive-row group block min-h-[44px] w-full rounded-xl border p-3 text-left ${
                      isSelected || isHovered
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
                    Teto ANEEL {serie.limite_dec !== null ? fmtHours(serie.limite_dec, 1) : "—"}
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
                    title={`Teto ANEEL: ${fmtHours(serie.limite_dec, 1)}`}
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
          <span className="font-semibold text-[var(--ink)]">Horas sem luz no mês (DEC):</span>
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
            <div className="pl-1 text-left">Conjunto</div>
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
                  className={`grid min-h-[44px] w-full grid-cols-[130px_repeat(12,minmax(0,1fr))] items-center gap-1 rounded-lg px-1 py-1.5 text-left transition-colors hover:bg-[var(--surface-elevated)] sm:min-h-0 sm:py-0.5 ${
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
                          className="flex h-8 items-center justify-center rounded-md border border-dashed border-[var(--border)] font-mono-num text-[10px] text-[var(--ink-muted)] sm:h-7"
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
                        className="flex h-8 items-center justify-center rounded-md font-mono-num text-[10.5px] font-semibold sm:h-7"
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

/**
 * Gráfico editorial Apagão × Clima:
 * - Zero scroll horizontal no 390px (viewBox compacto + rótulos responsivos)
 * - 3 faixas sazonais no fundo (Chuvoso, Transição, B-R-O Bró)
 * - Curva monotoneX sem overshoot
 * - Rótulos numéricos desenhados ACIMA da curva com halo (resolve colisão em "1,86")
 * - Toque/clique por mês com readout integrado
 */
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
  const [activeMes, setActiveMes] = useState<number>(clima.pior_mes.mes);
  const overlay = controlledOverlay ?? internalOverlay;
  const setOverlay = (next: "chuva" | "temp") => {
    if (onOverlayChange) onOverlayChange(next);
    else setInternalOverlay(next);
  };
  const data: SazonalidadeMes[] = clima.sazonalidade;
  const activeItem = data.find((d) => d.mes === activeMes) ?? data[0];

  const width = 680;
  const height = 290;
  const padL = 38;
  const padR = 46;
  const padT = 34;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxDec = Math.max(2.3, ...data.map((d) => d.dec_medio_exclusivos)) * 1.15;
  const overlayVals = data.map((d) =>
    overlay === "chuva" ? (d.chuva_media_mm ?? 0) : (d.temp_max_media ?? 30),
  );
  const minOv = overlay === "chuva" ? 0 : 28;
  const maxOv =
    overlay === "chuva"
      ? Math.max(320, ...overlayVals) * 1.12
      : Math.max(40, ...overlayVals) + 1.5;

  const step = plotW / data.length;
  const barW = Math.min(34, step * 0.58);

  const curvePts = data.map((d, i) => {
    const x = padL + i * step + step / 2;
    const ov =
      overlay === "chuva" ? (d.chuva_media_mm ?? 0) : (d.temp_max_media ?? 30);
    const y = padT + plotH - ((ov - minOv) / (maxOv - minOv || 1)) * plotH;
    return { x, y };
  });

  const linePath = buildMonotonePath(curvePts);
  const areaPath = `${linePath} L ${curvePts[curvePts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L ${curvePts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const estacaoLabel = activeItem.is_chuvoso
    ? "Período chuvoso"
    : activeItem.is_bro_bro
      ? "B-R-O Bró"
      : "Transição";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: "var(--accent)" }}
            />
            Chuvoso (Jan–Abr):{" "}
            <strong className="font-mono-num text-[var(--ink)]">
              {fmtHours(clima.dec_medio_mensal_chuvoso_jan_abr)}/mês
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: "var(--ink-muted)" }}
            />
            Transição (Mai–Ago):{" "}
            <strong className="font-mono-num text-[var(--ink)]">
              {fmtHours(clima.dec_medio_mensal_transicao_mai_ago)}/mês
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: "var(--amber)" }}
            />
            B-R-O Bró (Set–Dez):{" "}
            <strong className="font-mono-num text-[var(--ink)]">
              {fmtHours(clima.dec_medio_mensal_bro_bro_set_dez)}/mês
            </strong>
          </span>
        </div>

        <div
          className="inline-flex w-full flex-wrap rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5 sm:w-auto"
          role="group"
          aria-label="Variável climática sobreposta"
          data-skip="1"
        >
          <button
            type="button"
            onClick={() => setOverlay("chuva")}
            className={`min-h-[44px] flex-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[34px] sm:flex-none ${
              overlay === "chuva"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Chuva · sobe junto (r = {fmtNum(clima.correlacao_dec_chuva, 2)})
          </button>
          <button
            type="button"
            onClick={() => setOverlay("temp")}
            className={`min-h-[44px] flex-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[34px] sm:flex-none ${
              overlay === "temp"
                ? "bg-[var(--amber)] text-zinc-950"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Calor máx. · sem relação direta (r = {fmtNum(clima.correlacao_dec_temp_max, 2)})
          </button>
        </div>
      </div>

      {/* Readout fixo ao tocar/clicar em qualquer mês (funciona no touch sem tooltip cortado) */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display font-bold text-[var(--ink)]">
            {MESES_FULL[activeItem.mes - 1]}
          </span>
          <span className="badge text-[10px]">{estacaoLabel}</span>
          {activeItem.mes === clima.pior_mes.mes && (
            <span className="badge badge-rose text-[10px]">Pico anual</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num text-[11.5px] text-[var(--ink-secondary)]">
          <span>
            <strong className="text-[var(--ink)]">
              {fmtHours(activeItem.dec_medio_exclusivos)}
            </strong>{" "}
            sem luz
          </span>
          <span>
            <strong className="text-[var(--emerald)]">
              {fmtNum(activeItem.chuva_media_mm, 0)} mm
            </strong>{" "}
            chuva
          </span>
          <span>
            <strong className="text-[var(--amber-ink)]">
              {fmtNum(activeItem.temp_max_media, 1)} °C
            </strong>{" "}
            máx.
          </span>
        </div>
      </div>

      {/* SVG 100% responsivo (zero scroll lateral no 390px) */}
      <div className="w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Sazonalidade mensal de apagões (DEC médio em horas) cruzada com ${
            overlay === "chuva"
              ? "chuva média mensal em mm"
              : "temperatura máxima média em graus Celsius"
          } em Teresina`}
        >
          <defs>
            <linearGradient id="clima-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={overlay === "chuva" ? "#10b981" : "#f43f5e"}
                stopOpacity="0.24"
              />
              <stop
                offset="100%"
                stopColor={overlay === "chuva" ? "#10b981" : "#f43f5e"}
                stopOpacity="0.02"
              />
            </linearGradient>
          </defs>

          {/* 3 faixas sazonais no fundo */}
          <rect
            x={padL}
            y={padT - 16}
            width={step * 4}
            height={plotH + 16}
            fill="var(--accent)"
            fillOpacity="0.06"
          />
          <text
            x={padL + step * 2}
            y={padT - 5}
            textAnchor="middle"
            fill="var(--accent-ink)"
            fontSize="10"
            fontWeight="700"
          >
            CHUVOSO
          </text>
          <text
            x={padL + step * 6}
            y={padT - 5}
            textAnchor="middle"
            fill="var(--ink-muted)"
            fontSize="10"
            fontWeight="600"
          >
            TRANSIÇÃO
          </text>
          <rect
            x={padL + step * 8}
            y={padT - 16}
            width={step * 4}
            height={plotH + 16}
            fill="var(--amber)"
            fillOpacity="0.07"
          />
          <text
            x={padL + step * 10}
            y={padT - 5}
            textAnchor="middle"
            fill="var(--amber-ink)"
            fontSize="10"
            fontWeight="700"
          >
            B-R-O BRÓ
          </text>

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
                  x={padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--chart-axis)"
                  fontSize="10.5"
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
                x={width - padR + 6}
                y={y + 4}
                textAnchor="start"
                fill={overlay === "chuva" ? "var(--emerald)" : "var(--rose-ink)"}
                fontSize="10.5"
                fontFamily="var(--mono)"
              >
                {overlay === "chuva"
                  ? `${Math.round(val)}mm`
                  : `${val.toFixed(0)}°C`}
              </text>
            );
          })}

          {/* Barras mensais de DEC */}
          {data.map((d, i) => {
            const cx = padL + i * step + step / 2;
            const h = (d.dec_medio_exclusivos / maxDec) * plotH;
            const y = padT + plotH - h;
            const isActive = d.mes === activeMes;
            const fill = d.is_chuvoso
              ? "var(--accent)"
              : d.is_bro_bro
                ? "var(--amber)"
                : "var(--ink-muted)";
            return (
              <g
                key={d.mes}
                className="cursor-pointer"
                onClick={() => setActiveMes(d.mes)}
                onMouseEnter={() => setActiveMes(d.mes)}
              >
                {/* Alvo de toque amplo */}
                <rect
                  x={padL + i * step}
                  y={padT}
                  width={step}
                  height={plotH + padB}
                  fill="transparent"
                />
                <rect
                  x={cx - barW / 2}
                  y={y}
                  width={barW}
                  height={Math.max(2, h)}
                  rx={4}
                  fill={fill}
                  fillOpacity={isActive ? 1 : 0.72}
                  stroke={isActive ? "var(--ink)" : "none"}
                  strokeWidth={isActive ? 1.5 : 0}
                />
                <text
                  x={cx}
                  y={padT + plotH + 18}
                  textAnchor="middle"
                  fill={isActive ? "var(--ink)" : "var(--chart-axis)"}
                  fontSize="11.5"
                  fontWeight={isActive || d.mes === clima.pior_mes.mes ? "700" : "500"}
                >
                  {d.label}
                </text>
              </g>
            );
          })}

          {/* Área e curva suave monotoneX */}
          <path d={areaPath} fill="url(#clima-area-grad)" pointerEvents="none" />
          <path
            d={linePath}
            fill="none"
            stroke={overlay === "chuva" ? "var(--emerald)" : "var(--rose)"}
            strokeWidth="2.5"
            strokeLinecap="round"
            pointerEvents="none"
          />
          {curvePts.map((pt, i) => {
            const isActive = data[i].mes === activeMes;
            return (
              <circle
                key={`pt-${data[i].mes}`}
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 5 : 3.4}
                fill="var(--bg)"
                stroke={overlay === "chuva" ? "var(--emerald)" : "var(--rose)"}
                strokeWidth={isActive ? 2.6 : 2}
                pointerEvents="none"
              />
            );
          })}

          {/* Rótulos numéricos desenhados por cima da curva com halo + desvio anti-colisão */}
          {data.map((d, i) => {
            const cx = padL + i * step + step / 2;
            const h = (d.dec_medio_exclusivos / maxDec) * plotH;
            const barTopY = padT + plotH - h;
            const curveY = curvePts[i].y;
            const rawLabelY = barTopY - 7;
            // Se a curva passar perto do número (ex.: Fev 1,86), coloca logo dentro do topo da barra
            const collides = Math.abs(curveY - rawLabelY) < 15;
            const labelY = collides ? barTopY + 15 : rawLabelY;
            const insideDarkBar = collides && d.is_chuvoso;
            const insideAmberBar = collides && d.is_bro_bro;

            return (
              <text
                key={`lbl-${d.mes}`}
                x={cx}
                y={labelY}
                textAnchor="middle"
                fill={
                  insideDarkBar
                    ? "#ffffff"
                    : insideAmberBar
                      ? "#111827"
                      : "var(--ink)"
                }
                stroke={collides ? "none" : "var(--surface-solid)"}
                strokeWidth={collides ? 0 : 4}
                paintOrder="stroke"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="var(--mono)"
                pointerEvents="none"
              >
                {fmtNum(d.dec_medio_exclusivos, 2)}
              </text>
            );
          })}
        </svg>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <strong className="text-[var(--ink)]">Leitura honesta dos dados:</strong>{" "}
        em Teresina ({clima.periodo_base_anos[0]}–{clima.periodo_base_anos[1]}), os
        apagões têm padrão{" "}
        <strong className="text-[var(--ink)]">bimodal</strong>: atingem o maior
        nível na{" "}
        <strong className="text-[var(--ink)]">temporada de chuvas</strong> (
        {fmtHours(clima.dec_medio_mensal_chuvoso_jan_abr)}/mês, pico em{" "}
        {clima.pior_mes.label} com {fmtHours(clima.pior_mes.dec)} — associação
        sazonal positiva com chuva, r ={" "}
        {fmtNum(clima.correlacao_dec_chuva, 2)}), voltam a subir no{" "}
        <strong className="text-[var(--ink)]">B-R-O Bró</strong> (
        {fmtHours(clima.dec_medio_mensal_bro_bro_set_dez)}/mês) e caem ao mínimo
        em {clima.melhor_mes.label} ({fmtHours(clima.melhor_mes.dec)}).
      </p>
    </div>
  );
}

/**
 * Timeline de Causas + "Horas Ocultas" de Dia Crítico (DECINC).
 * Regra PRODIST/ANEEL: dec_nao_programada + dec_programada = dec regulatório.
 * dec_dia_critico é EXPURGADO fora do DEC oficial — nunca empilhamos dentro dele.
 */
export function CausasTimelineChart({
  anual,
  mensal,
  selectedYear,
  onSelectYear,
}: {
  anual: SerieAnualConsolidada[];
  mensal: SerieMensalTeresina[];
  selectedYear: number;
  onSelectYear: (year: number) => void;
}) {
  const [mode, setMode] = useState<"anual" | "mensal24">("anual");
  const last24 = useMemo(() => mensal.slice(-24), [mensal]);
  const topCrit24 = useMemo(() => {
    if (!last24.length) return null;
    return [...last24].sort((a, b) => b.dec_dia_critico - a.dec_dia_critico)[0];
  }, [last24]);

  const [activeYm, setActiveYm] = useState<string>(
    topCrit24?.ym ?? last24[last24.length - 1]?.ym ?? "",
  );
  const activeMes =
    last24.find((m) => m.ym === activeYm) ?? topCrit24 ?? last24[last24.length - 1];

  // Agrega Dia Crítico expurgado anual a partir da série mensal
  const criticoByYear = useMemo(() => {
    const out = new Map<number, { crit: number; naoProg: number; prog: number }>();
    for (const m of mensal) {
      const cur = out.get(m.ano) ?? { crit: 0, naoProg: 0, prog: 0 };
      cur.crit += m.dec_dia_critico;
      cur.naoProg += m.dec_nao_programada;
      cur.prog += m.dec_programada;
      out.set(m.ano, cur);
    }
    return out;
  }, [mensal]);

  const maxAnual = Math.max(
    18,
    ...anual.map((s) => {
      const c = criticoByYear.get(s.ano)?.crit ?? 0;
      return Math.max(s.dec_medio ?? 0, s.limite_dec_medio ?? 0, c);
    }),
  );

  const maxMes = useMemo(() => {
    return (
      Math.max(
        2,
        ...last24.map((m) => Math.max(m.dec, m.dec_dia_critico)),
      ) * 1.16
    );
  }, [last24]);

  const svgW = 700;
  const svgH = 260;
  const padL = 38;
  const padR = 14;
  const padT = 32;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const step = last24.length ? plotW / last24.length : plotW;

  return (
    <div className="space-y-3">
      {/* Cabeçalho com toggle e legenda */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5"
          role="group"
          aria-label="Escala da linha do tempo de causas"
          data-skip="1"
        >
          <button
            type="button"
            aria-pressed={mode === "anual"}
            onClick={() => setMode("anual")}
            className={`min-h-[44px] rounded-md px-3 text-xs font-semibold transition-colors sm:min-h-[34px] ${
              mode === "anual"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Anual (2020–2026)
          </button>
          <button
            type="button"
            aria-pressed={mode === "mensal24"}
            onClick={() => setMode("mensal24")}
            className={`min-h-[44px] rounded-md px-3 text-xs font-semibold transition-colors sm:min-h-[34px] ${
              mode === "mensal24"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Últimos 24 meses (pós-2024)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-xs"
              style={{ backgroundColor: "var(--rose)" }}
            />
            Falha não programada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-xs"
              style={{ backgroundColor: "var(--accent)" }}
            />
            Manutenção programada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-xs border border-[var(--amber-ink)]"
              style={{
                background:
                  "repeating-linear-gradient(45deg, rgba(245,158,11,0.75) 0 3px, rgba(245,158,11,0.18) 3px 6px)",
              }}
            />
            Dia Crítico (expurgado pela ANEEL)
          </span>
        </div>
      </div>

      {mode === "anual" ? (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {anual.map((row) => {
              const dec = row.dec_medio ?? 0;
              const lim = row.limite_dec_medio ?? 0;
              const extra = criticoByYear.get(row.ano) ?? {
                crit: 0,
                naoProg: dec,
                prog: 0,
              };
              const active = row.ano === selectedYear;
              const over = row.completo && lim > 0 && dec > lim;
              const decH = Math.max(4, (dec / maxAnual) * 100);
              const progShare =
                extra.naoProg + extra.prog > 0
                  ? (extra.prog / (extra.naoProg + extra.prog)) * 100
                  : 0;
              const critH = extra.crit > 0 ? Math.max(4, (extra.crit / maxAnual) * 100) : 0;
              const limPct = lim > 0 ? Math.min(100, (lim / maxAnual) * 100) : null;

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
                    {row.ano === 2024 ? (
                      <span className="font-mono-num text-[9.5px] font-semibold text-[var(--accent-ink)]">
                        Novo ciclo
                      </span>
                    ) : !row.completo ? (
                      <span className="font-mono-num text-[10px] text-[var(--amber-ink)]">
                        {row.meses_apurados}m
                      </span>
                    ) : row.ano === 2021 ? (
                      <span className="font-mono-num text-[9.5px] font-semibold text-[var(--rose-ink)]">
                        Pico
                      </span>
                    ) : null}
                  </div>

                  {/* Duas colunas separadas: DEC oficial vs Dia Crítico expurgado */}
                  <div className="relative my-3 flex h-24 items-end gap-1.5">
                    <div
                      className="flex w-3/5 flex-col justify-end overflow-hidden rounded-t-md"
                      style={{ height: `${Math.min(100, decH)}%` }}
                      title={`DEC oficial ${row.ano}: ${fmtHours(dec)} (não prog. ${fmtHours(extra.naoProg)} + prog. ${fmtHours(extra.prog)})`}
                    >
                      <div
                        className="w-full"
                        style={{
                          height: `${Math.max(0, progShare)}%`,
                          backgroundColor: "var(--accent)",
                        }}
                      />
                      <div
                        className="w-full flex-1"
                        style={{
                          backgroundColor: !row.completo
                            ? "var(--ink-muted)"
                            : over
                              ? "var(--rose)"
                              : "var(--accent)",
                          opacity: progShare > 0 ? 0.92 : 0.85,
                        }}
                      />
                    </div>
                    <div
                      className="w-2/5 rounded-t-md border border-b-0 border-[var(--amber-border)]"
                      style={{
                        height: `${Math.min(100, critH)}%`,
                        background:
                          "repeating-linear-gradient(45deg, rgba(245,158,11,0.72) 0 3px, rgba(245,158,11,0.2) 3px 6px)",
                      }}
                      title={`Dia Crítico expurgado em ${row.ano}: +${fmtHours(extra.crit)}`}
                    />
                    {limPct !== null && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[var(--ink)] opacity-75"
                        style={{ bottom: `${limPct}%` }}
                      />
                    )}
                  </div>

                  <div>
                    <div className="font-mono-num text-sm font-bold text-[var(--ink)]">
                      {fmtHours(row.dec_medio)}
                    </div>
                    <div className="font-mono-num text-[10.5px] text-[var(--ink-muted)]">
                      Teto {fmtHours(row.limite_dec_medio, 1)}
                    </div>
                    <div className="mt-0.5 font-mono-num text-[10.5px] font-semibold text-[var(--amber-ink)]">
                      +{fmtHours(extra.crit, 1)} expurg.
                    </div>
                    <div className="mt-0.5 font-mono-num text-[10px] text-[var(--ink-secondary)]">
                      {row.compensacao_rs !== null
                        ? `Desc. ${fmtBRL(row.compensacao_rs, true)}`
                        : "Desc. pré-2024 n/d"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Nota metodológica ANEEL:</strong>{" "}
            a barra à esquerda é o <strong>DEC oficial</strong> (falha não
            programada + manutenção programada) comparado ao teto tracejado. A
            barra hachurada em âmbar ao lado mostra as{" "}
            <strong>horas de Dia Crítico (DECINC)</strong>, que a ANEEL expurga
            fora da meta oficial. Em 2024 houve reconfiguração dos conjuntos para
            o ciclo 2024–2028. Clique em um ano para atualizar a página.
          </p>
        </>
      ) : (
        <div className="space-y-2.5">
          {activeMes && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-[var(--ink)]">
                  {activeMes.label}
                </span>
                {topCrit24 && activeMes.ym === topCrit24.ym && (
                  <span className="badge badge-amber text-[10px]">
                    Maior expurgo (24m)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num text-[11px] text-[var(--ink-secondary)]">
                <span>
                  DEC oficial:{" "}
                  <strong className="text-[var(--ink)]">
                    {fmtHours(activeMes.dec)}
                  </strong>
                </span>
                <span>
                  Prog.:{" "}
                  <strong className="text-[var(--accent-ink)]">
                    {fmtHours(activeMes.dec_programada)}
                  </strong>
                </span>
                <span>
                  Dia Crítico:{" "}
                  <strong className="text-[var(--amber-ink)]">
                    +{fmtHours(activeMes.dec_dia_critico)} expurg.
                  </strong>
                </span>
                <span>
                  Descontos:{" "}
                  <strong className="text-[var(--emerald)]">
                    {activeMes.compensacao_rs > 0
                      ? fmtBRL(activeMes.compensacao_rs, true)
                      : "—"}
                  </strong>
                </span>
              </div>
            </div>
          )}

          <div className="w-full">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-auto w-full"
              role="img"
              aria-label="Últimos 24 meses de DEC oficial separado das horas de Dia Crítico expurgadas pela ANEEL"
            >
              <defs>
                <pattern
                  id="crit-hatch"
                  width="5"
                  height="5"
                  patternTransform="rotate(45)"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="5" height="5" fill="rgba(245,158,11,0.18)" />
                  <path
                    d="M0 0V5"
                    stroke="#f59e0b"
                    strokeWidth="2"
                  />
                </pattern>
              </defs>

              {/* Grade */}
              {[0, 1, 2, 3, 4].map((tick) => {
                if (tick > maxMes) return null;
                const y = padT + plotH - (tick / maxMes) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={y}
                      y2={y}
                      stroke="var(--chart-grid)"
                    />
                    <text
                      x={padL - 6}
                      y={y + 4}
                      textAnchor="end"
                      fill="var(--chart-axis)"
                      fontSize="10"
                      fontFamily="var(--mono)"
                    >
                      {tick}h
                    </text>
                  </g>
                );
              })}

              {/* Pares de barras por mês */}
              {last24.map((m, i) => {
                const x0 = padL + i * step;
                const wBar = Math.max(3, (step - 5) / 2);
                const hDec = (m.dec / maxMes) * plotH;
                const hProg =
                  m.dec > 0 ? (m.dec_programada / m.dec) * hDec : 0;
                const hCrit = (m.dec_dia_critico / maxMes) * plotH;
                const isAct = activeMes?.ym === m.ym;
                const showTick = i % 3 === 0 || i === last24.length - 1;
                const isTopCrit = topCrit24?.ym === m.ym;

                return (
                  <g
                    key={m.ym}
                    className="cursor-pointer"
                    onClick={() => setActiveYm(m.ym)}
                    onMouseEnter={() => setActiveYm(m.ym)}
                  >
                    <rect
                      x={x0}
                      y={padT}
                      width={step}
                      height={plotH + padB}
                      fill={isAct ? "var(--accent-soft)" : "transparent"}
                      rx={3}
                    />
                    {/* Barra DEC oficial (não prog + prog) */}
                    <rect
                      x={x0 + 2}
                      y={padT + plotH - hDec}
                      width={wBar}
                      height={Math.max(1.5, hDec)}
                      rx={1.5}
                      fill="var(--rose)"
                    />
                    {hProg > 0 && (
                      <rect
                        x={x0 + 2}
                        y={padT + plotH - hDec}
                        width={wBar}
                        height={Math.max(1, hProg)}
                        fill="var(--accent)"
                      />
                    )}
                    {/* Barra Dia Crítico (expurgado fora da meta) */}
                    {m.dec_dia_critico > 0 && (
                      <rect
                        x={x0 + 2 + wBar + 1}
                        y={padT + plotH - hCrit}
                        width={wBar}
                        height={Math.max(1.5, hCrit)}
                        rx={1.5}
                        fill="url(#crit-hatch)"
                        stroke="var(--amber)"
                        strokeWidth="0.8"
                      />
                    )}
                    {/* Anotação direta no maior expurgo */}
                    {isTopCrit && (
                      <g pointerEvents="none">
                        <text
                          x={Math.max(padL + 75, x0 + step / 2)}
                          y={Math.max(14, padT + plotH - hCrit - 8)}
                          textAnchor="middle"
                          fill="var(--amber-ink)"
                          stroke="var(--surface-solid)"
                          strokeWidth="3.5"
                          paintOrder="stroke"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="var(--mono)"
                        >
                          {m.label}: +{fmtHours(m.dec_dia_critico)} expurg.
                        </text>
                      </g>
                    )}
                    {showTick && (
                      <text
                        x={x0 + step / 2}
                        y={padT + plotH + 18}
                        textAnchor="middle"
                        fill={isAct ? "var(--ink)" : "var(--chart-axis)"}
                        fontSize="9.5"
                        fontWeight={isAct ? "700" : "500"}
                        fontFamily="var(--mono)"
                      >
                        {m.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Toque em qualquer mês para comparar o <strong>DEC oficial</strong>{" "}
            com as horas em <strong>Dia Crítico (DECINC)</strong>, que não entram
            na conta da meta anual da ANEEL. Compensações em R$ aparecem com
            defasagem de até 2 ciclos (por isso o mês mais recente pode constar
            em aberto).
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Escadinha oficial `limites_ciclo` (2024 → 2028) dentro do Drawer do conjunto,
 * comparada à linha estática do patamar real de 2025 (sem projeção especulativa).
 */
export function MetasCicloMiniChart({
  conjunto,
}: {
  conjunto: ConjuntoEletrico;
}) {
  const years = ["2024", "2025", "2026", "2027", "2028"].filter(
    (y) => typeof conjunto.limites_ciclo[y]?.DEC === "number",
  );
  if (years.length === 0) return null;

  const serie2025 = conjunto.serie_anual.find((s) => s.ano === 2025);
  const dec2025 = serie2025?.dec ?? null;
  const lim2028 = conjunto.limites_ciclo["2028"]?.DEC ?? null;
  const maxVal =
    Math.max(
      dec2025 ?? 0,
      ...years.map((y) => conjunto.limites_ciclo[y]?.DEC ?? 0),
      6,
    ) * 1.15;

  const diffVs2028 =
    dec2025 !== null && lim2028 !== null ? dec2025 - lim2028 : null;

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Teto ANEEL apertando (2024 → 2028)
        </h3>
        {dec2025 !== null && (
          <span className="font-mono-num text-[10.5px] text-[var(--ink-secondary)]">
            2025 real: <strong className="text-[var(--ink)]">{fmtHours(dec2025)}</strong>
          </span>
        )}
      </div>

      <div className="relative mt-3 grid grid-cols-5 items-end gap-2 pt-3">
        {years.map((y) => {
          const lim = conjunto.limites_ciclo[y]?.DEC ?? 0;
          const hPct = Math.max(10, (lim / maxVal) * 100);
          const above = dec2025 !== null && dec2025 > lim;
          return (
            <div key={y} className="flex flex-col items-center gap-1">
              <div className="relative flex h-20 w-full items-end rounded-t bg-[var(--glass-inner)]">
                <div
                  className="w-full rounded-t"
                  style={{
                    height: `${hPct}%`,
                    backgroundColor: above
                      ? "rgba(244, 63, 94, 0.42)"
                      : "rgba(59, 130, 246, 0.45)",
                    borderTop: `2px solid ${above ? "var(--rose)" : "var(--accent)"}`,
                  }}
                />
                {dec2025 !== null && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[var(--ink)] opacity-70"
                    style={{
                      bottom: `${Math.min(100, (dec2025 / maxVal) * 100)}%`,
                    }}
                  />
                )}
              </div>
              <span className="font-mono-num text-[10.5px] font-bold text-[var(--ink)]">
                {fmtHours(lim, 0)}
              </span>
              <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                {y}
              </span>
            </div>
          );
        })}
      </div>

      {diffVs2028 !== null && (
        <p className="mt-2.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
          {diffVs2028 > 0 ? (
            <>
              O patamar real de 2025 está{" "}
              <strong className="font-mono-num text-[var(--rose-ink)]">
                {fmtHours(diffVs2028)} acima
              </strong>{" "}
              do teto oficial que a ANEEL exigirá em 2028 (
              {fmtHours(lim2028, 0)}).
            </>
          ) : (
            <>
              O patamar real de 2025 já ficou{" "}
              <strong className="font-mono-num text-[var(--emerald)]">
                {fmtHours(Math.abs(diffVs2028))} abaixo
              </strong>{" "}
              do teto oficial de 2028 ({fmtHours(lim2028, 0)}).
            </>
          )}{" "}
          <span className="text-[var(--ink-muted)]">
            Linha tracejada = DEC real de 2025 (sem projeção especulativa).
          </span>
        </p>
      )}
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
                      idx >= 8
                        ? "var(--amber)"
                        : idx <= 3
                          ? "var(--accent)"
                          : "var(--ink-muted)",
                  }}
                  title={`${label}: DEC ${fmtHours(m.dec)} · FEC ${fmtNum(m.fec, 2)}x · Desc. ${fmtBRL(m.comp_rs)}`}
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

function parseInputNum(raw: string): number | null {
  const clean = raw.trim().replace(",", ".");
  if (!clean) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function ConjuntoCompensacaoGuide({
  conjuntoId,
  conjuntoNome,
  serie,
  serie2025,
  dec,
  limiteDec,
  violouDec,
  compRs,
  compUcs,
  ano,
}: {
  conjuntoId: string;
  conjuntoNome: string;
  serie: ConjuntoSerieAnual;
  serie2025?: ConjuntoSerieAnual | null;
  dec: number;
  limiteDec: number | null;
  violouDec: boolean;
  compRs: number | null;
  compUcs: number | null;
  ano: number;
}) {
  const [dicReal, setDicReal] = useState("");
  const [dicLim, setDicLim] = useState("");
  const [ficReal, setFicReal] = useState("");
  const [ficLim, setFicLim] = useState("");
  const [dmicReal, setDmicReal] = useState("");
  const [dmicLim, setDmicLim] = useState("");
  const [copied, setCopied] = useState(false);

  // Média real paga por fatura compensada (exclui automaticamente 2024-02!)
  const avgRefSerie = serie2025 ?? serie;
  const safeAvg = computeSafeAvgCompPerUc(avgRefSerie);

  const check = evaluateInvoiceCompliance({
    dic: parseInputNum(dicReal),
    dicLimit: parseInputNum(dicLim),
    fic: parseInputNum(ficReal),
    ficLimit: parseInputNum(ficLim),
    dmic: parseInputNum(dmicReal),
    dmicLimit: parseInputNum(dmicLim),
    conjuntoNome,
    conjuntoId,
    ano,
    decConjunto: dec,
    limiteDecConjunto: limiteDec,
  });

  async function handleCopyProtocol() {
    try {
      await navigator.clipboard.writeText(check.protocolText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      id="checador-fatura"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-[var(--ink)]">
          Conferir minha conta de luz (REN 1000/2021)
        </h3>
        <span className="badge badge-accent">Informativo</span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
        Em {ano}, o conjunto{" "}
        <strong className="text-[var(--ink)]">{conjuntoNome}</strong> registrou{" "}
        <strong className="font-mono-num text-[var(--ink)]">
          {fmtHours(dec)}
        </strong>{" "}
        {limiteDec !== null ? (
          <>
            frente ao teto de{" "}
            <strong className="font-mono-num text-[var(--ink)]">
              {fmtHours(limiteDec, 1)}
            </strong>{" "}
            ({violouDec ? "acima do limite coletivo" : "dentro do limite coletivo"}).
          </>
        ) : (
          <>sem teto regulatório informado no registro.</>
        )}{" "}
        {compRs !== null && compRs > 0 && (
          <>
            Foram devolvidos{" "}
            <strong className="font-mono-num text-[var(--ink)]">
              {fmtBRL(compRs)}
            </strong>{" "}
            em{" "}
            <strong className="font-mono-num text-[var(--ink)]">
              {fmtInt(compUcs)}
            </strong>{" "}
            contas com crédito.
          </>
        )}
      </p>

      {safeAvg && (
        <div className="mt-2.5 rounded-lg border border-[var(--border)] bg-[var(--glass-inner)] px-3 py-2 text-[11.5px] text-[var(--ink-secondary)]">
          Média real já devolvida por fatura compensada em{" "}
          <strong className="text-[var(--ink)]">{avgRefSerie.ano}</strong>:{" "}
          <strong className="font-mono-num text-[var(--emerald)]">
            {fmtBRL(safeAvg.avgRs)}
          </strong>{" "}
          <span className="text-[var(--ink-muted)]">
            ({fmtInt(safeAvg.totalUcs)} faturas
            {safeAvg.excludedOutlier ? " · excl. outlier 2024-02" : ""}). Não é
            previsão: o crédito individual depende do EUSDm da sua conta.
          </span>
        </div>
      )}

      {/* Inputs opcionais para conferir os números da própria fatura */}
      <div className="mt-3 space-y-2">
        <div className="text-[11px] font-semibold text-[var(--ink)]">
          Copie os números impressos na sua fatura (opcional — nada é salvo):
        </div>
        <div className="grid grid-cols-[62px_1fr_1fr] items-center gap-2 text-[11px] font-semibold text-[var(--ink-muted)]">
          <span>Indic.</span>
          <span>Apurado na conta</span>
          <span>Limite na conta</span>
        </div>
        {(
          [
            ["DIC (h)", dicReal, setDicReal, dicLim, setDicLim, "Ex: 12,5", "Ex: 8,0"],
            ["FIC (x)", ficReal, setFicReal, ficLim, setFicLim, "Ex: 6", "Ex: 4"],
            ["DMIC (h)", dmicReal, setDmicReal, dmicLim, setDmicLim, "Ex: 9,0", "Ex: 5,0"],
          ] as const
        ).map(([lbl, rv, setR, lv, setL, rph, lph]) => (
          <div
            key={lbl}
            className="grid grid-cols-[62px_1fr_1fr] items-center gap-2"
          >
            <span className="font-mono-num text-xs font-bold text-[var(--ink)]">
              {lbl}
            </span>
            <input
              type="text"
              inputMode="decimal"
              className="field-input py-1.5 text-xs"
              placeholder={rph}
              aria-label={`${lbl} apurado na fatura`}
              value={rv}
              onChange={(e) => setR(e.target.value)}
            />
            <input
              type="text"
              inputMode="decimal"
              className="field-input py-1.5 text-xs"
              placeholder={lph}
              aria-label={`${lbl} limite na fatura`}
              value={lv}
              onChange={(e) => setL(e.target.value)}
            />
          </div>
        ))}
      </div>

      {/* Veredito imediato */}
      {check.status === "violated" && (
        <div
          role="status"
          className="mt-3 rounded-lg border p-3 text-xs leading-relaxed"
          style={{
            borderColor: "var(--rose-border)",
            backgroundColor: "var(--rose-bg)",
            color: "var(--ink)",
          }}
        >
          <strong className="text-[var(--rose-ink)]">
            Violação detectada em {check.violated.join(", ")}.
          </strong>{" "}
          Pela REN 1000/2021, a Equatorial Piauí deve creditar o desconto
          automaticamente em até 2 ciclos de faturamento (sem precisar abrir
          processo). O valor exato em R$ depende do <code>EUSDm</code> da sua
          fatura.
        </div>
      )}
      {check.status === "ok" && (
        <div
          role="status"
          className="mt-3 rounded-lg border p-3 text-xs leading-relaxed"
          style={{
            borderColor: "var(--emerald-border)",
            backgroundColor: "var(--emerald-bg)",
            color: "var(--ink)",
          }}
        >
          <strong className="text-[var(--emerald)]">
            Dentro dos limites informados.
          </strong>{" "}
          Mesmo assim, vale conferir também o <strong>DICRI</strong> (dia
          crítico) impresso na sua fatura e os limites trimestral e anual.
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary text-xs"
          onClick={handleCopyProtocol}
        >
          {copied ? (
            <Check className="size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5 shrink-0" aria-hidden="true" />
          )}
          <span aria-live="polite">
            {copied ? "Texto copiado!" : "Copiar texto para protocolo"}
          </span>
        </button>
        <span className="text-[11px] text-[var(--ink-muted)]">
          Equatorial 0800 086 0800 · ANEEL 167 · consumidor.gov.br
        </span>
      </div>

      <p className="mt-2.5 border-t border-[var(--border)] pt-2 text-[11px] text-[var(--ink-muted)]">
        Conteúdo estritamente informativo baseado na Resolução Normativa ANEEL
        nº 1.000/2021 (PRODIST Módulo 8). Não calcula valor exato de reembolso
        nem substitui orientação jurídica individual.
      </p>
    </div>
  );
}
