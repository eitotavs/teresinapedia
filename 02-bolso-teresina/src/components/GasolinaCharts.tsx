"use client";
import { label, neighborhood, type Station, type Week } from "@/lib/model";
import { money, num, short } from "./shared";
import type { TrendPoint } from "./Trend";

export type Granularity = "semana" | "mes" | "tri" | "ano";

export type DayPoint = {
  id: string;
  date: string;
  dayOffset: number;
  weekStart: string;
  weekIndex: number;
  mean: number;
  min: number;
  max: number;
  n: number;
  deltaCents: number | null;
  deltaDays: number | null;
  prevDate: string | null;
  pairedDiffCents: number | null;
  pairedCount: number;
  lowSample: boolean;
  byCnpj: Map<string, number>;
};

export type DailyWindow = {
  gran: Granularity;
  days: DayPoint[];
  windowStart: string;
  windowEnd: string;
  startOffset: number;
  endOffset: number;
  expectedDays: number;
  actualSpanDays: number;
  partial: boolean;
  partialReason: string;
  title: string;
  firstDay: DayPoint | null;
  lastDay: DayPoint | null;
  periodDeltaCents: number | null;
  periodDeltaPct: number | null;
  periodDeltaDays: number | null;
  periodMean: number | null;
  periodMin: number | null;
  periodMax: number | null;
};

const DAY_MS = 86_400_000;

export function isoToUtcDay(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / DAY_MS);
}

export function utcDayToIso(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, delta: number): string {
  return utcDayToIso(isoToUtcDay(iso) + delta);
}

/**
 * Agrupa todas as coletas da ANP pela data real (p.coleta) em ordem cronológica,
 * calculando média por CNPJ único no dia, faixa mín–máx e Δ em relação ao dia
 * anterior coletado (com intervalo em dias corridos).
 */
export function aggregateDailyGasolina(weeks: Week[]): DayPoint[] {
  const map = new Map<
    string,
    {
      weekStart: string;
      weekIndex: number;
      byCnpjPrices: Map<string, number[]>;
    }
  >();

  weeks.forEach((w, weekIndex) => {
    for (const p of w.postos) {
      const dateIso = (p.coleta || w.inicio).slice(0, 10);
      let entry = map.get(dateIso);
      if (!entry) {
        entry = {
          weekStart: w.inicio,
          weekIndex,
          byCnpjPrices: new Map(),
        };
        map.set(dateIso, entry);
      } else if (weekIndex > entry.weekIndex) {
        entry.weekStart = w.inicio;
        entry.weekIndex = weekIndex;
      }
      const list = entry.byCnpjPrices.get(p.cnpj) ?? [];
      list.push(p.preco);
      entry.byCnpjPrices.set(p.cnpj, list);
    }
  });

  const sortedDates = Array.from(map.keys()).sort();
  if (!sortedDates.length) return [];

  const points: DayPoint[] = sortedDates.map((dateIso) => {
    const entry = map.get(dateIso)!;
    const byCnpj = new Map<string, number>();
    const prices: number[] = [];
    for (const [cnpj, list] of entry.byCnpjPrices.entries()) {
      const m = list.reduce((a, b) => a + b, 0) / list.length;
      byCnpj.set(cnpj, m);
      prices.push(m);
    }
    const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const n = prices.length;

    return {
      id: dateIso,
      date: dateIso,
      dayOffset: isoToUtcDay(dateIso),
      weekStart: entry.weekStart,
      weekIndex: entry.weekIndex,
      mean,
      min,
      max,
      n,
      deltaCents: null,
      deltaDays: null,
      prevDate: null,
      pairedDiffCents: null,
      pairedCount: 0,
      lowSample: n < 5,
      byCnpj,
    };
  });

  for (let i = 1; i < points.length; i++) {
    const cur = points[i];
    const prev = points[i - 1];
    cur.deltaCents = (cur.mean - prev.mean) * 100;
    cur.deltaDays = cur.dayOffset - prev.dayOffset;
    cur.prevDate = prev.date;

    let sum = 0;
    let count = 0;
    for (const [cnpj, val] of cur.byCnpj.entries()) {
      const before = prev.byCnpj.get(cnpj);
      if (before !== undefined) {
        sum += (val - before) * 100;
        count += 1;
      }
    }
    if (count > 0) {
      cur.pairedCount = count;
      cur.pairedDiffCents = sum / count;
    }
  }

  return points;
}

/**
 * Recorta a série diária conforme a janela temporal selecionada
 * (Semana = 7d da semana ativa, Mês = 30d, Tri = 90d, Ano = 365d).
 */
export function sliceDailyWindow(
  allDays: DayPoint[],
  gran: Granularity,
  selectedWeek: Week,
  globalFirstDate: string | null,
  anchorDateOverride?: string | null,
): DailyWindow {
  const anchorIso =
    anchorDateOverride ||
    selectedWeek.postos
      .map((p) => (p.coleta || selectedWeek.inicio).slice(0, 10))
      .sort()
      .at(-1) ||
    selectedWeek.fim;

  let windowStart = selectedWeek.inicio;
  let windowEnd = selectedWeek.fim;
  let expectedDays = 7;
  let title = `Semana ${short(selectedWeek.inicio)} a ${short(selectedWeek.fim)}`;

  if (gran === "mes") {
    expectedDays = 30;
    windowEnd = anchorIso;
    windowStart = addDaysIso(anchorIso, -29);
    title = `Últimos 30 dias (${short(windowStart)} a ${short(windowEnd)})`;
  } else if (gran === "tri") {
    expectedDays = 90;
    windowEnd = anchorIso;
    windowStart = addDaysIso(anchorIso, -89);
    title = `Últimos 90 dias (${short(windowStart)} a ${short(windowEnd)})`;
  } else if (gran === "ano") {
    expectedDays = 365;
    windowEnd = anchorIso;
    windowStart = addDaysIso(anchorIso, -364);
    title = `Últimos 365 dias (${short(windowStart)}/${windowStart.slice(2, 4)} a ${short(windowEnd)}/${windowEnd.slice(2, 4)})`;
  }

  const days = allDays.filter(
    (d) => d.date >= windowStart && d.date <= windowEnd,
  );

  const firstDay = days[0] ?? null;
  const lastDay = days.at(-1) ?? null;

  const historyStart = globalFirstDate ?? firstDay?.date ?? windowStart;
  const effectiveStart = historyStart > windowStart ? historyStart : windowStart;
  const actualSpanDays = Math.max(
    1,
    isoToUtcDay(windowEnd) - isoToUtcDay(effectiveStart) + 1,
  );

  let partial = false;
  let partialReason = "";
  if (gran === "semana" && days.length <= 1) {
    partial = true;
    partialReason = days.length === 1 ? "1 dia coletado" : "Sem coletas";
  } else if (gran !== "semana" && historyStart > windowStart) {
    partial = true;
    partialReason = `${actualSpanDays} dias de histórico`;
  }

  const periodDeltaCents =
    firstDay && lastDay && days.length >= 2
      ? (lastDay.mean - firstDay.mean) * 100
      : null;
  const periodDeltaPct =
    firstDay && lastDay && days.length >= 2 && firstDay.mean > 0
      ? ((lastDay.mean - firstDay.mean) * 100) / firstDay.mean
      : null;
  const periodDeltaDays =
    firstDay && lastDay && days.length >= 2
      ? lastDay.dayOffset - firstDay.dayOffset
      : null;

  // Média ponderada por CNPJ único no período + extremos diários
  const cnpjPrices = new Map<string, number[]>();
  let periodMin: number | null = null;
  let periodMax: number | null = null;
  for (const d of days) {
    if (periodMin === null || d.min < periodMin) periodMin = d.min;
    if (periodMax === null || d.max > periodMax) periodMax = d.max;
    for (const [cnpj, price] of d.byCnpj.entries()) {
      const list = cnpjPrices.get(cnpj) ?? [];
      list.push(price);
      cnpjPrices.set(cnpj, list);
    }
  }
  const cnpjMeans = Array.from(cnpjPrices.values()).map(
    (list) => list.reduce((a, b) => a + b, 0) / list.length,
  );
  const periodMean = cnpjMeans.length
    ? cnpjMeans.reduce((a, b) => a + b, 0) / cnpjMeans.length
    : null;

  return {
    gran,
    days,
    windowStart,
    windowEnd,
    startOffset: firstDay ? firstDay.dayOffset : isoToUtcDay(windowStart),
    endOffset: lastDay ? lastDay.dayOffset : isoToUtcDay(windowEnd),
    expectedDays,
    actualSpanDays,
    partial,
    partialReason,
    title,
    firstDay,
    lastDay,
    periodDeltaCents,
    periodDeltaPct,
    periodDeltaDays,
    periodMean,
    periodMin,
    periodMax,
  };
}

const MONTH_ABBR = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");

export function daysToPoints(days: DayPoint[], showYear = false): TrendPoint[] {
  return days.map((d) => {
    const deltaPart =
      d.deltaCents !== null && d.prevDate !== null
        ? ` · Δ ${d.deltaCents >= 0 ? "+" : ""}${num(d.deltaCents, 1)}¢ vs ${short(d.prevDate)} (+${d.deltaDays}d)`
        : " · 1º dia da série";
    const pairedPart =
      d.pairedDiffCents !== null
        ? ` · ${d.pairedCount} em comum: ${d.pairedDiffCents >= 0 ? "+" : ""}${num(d.pairedDiffCents, 1)}¢`
        : "";
    const mm = Number(d.date.slice(5, 7)) - 1;
    const yy = d.date.slice(2, 4);
    const shortYear = `${short(d.date)}/${yy}`;
    return {
      id: d.id,
      label: showYear ? shortYear : short(d.date),
      axisLabel: showYear ? `${MONTH_ABBR[mm]}/${yy}` : short(d.date),
      mean: d.mean,
      min: d.min,
      max: d.max,
      n: d.n,
      dayOffset: d.dayOffset,
      deltaCents: d.deltaCents,
      deltaDays: d.deltaDays,
      prevDate: d.prevDate,
      partial: false,
      lowSample: d.lowSample,
      detail: `${money(d.mean)} · mín ${money(d.min)} · máx ${money(d.max)} · ${d.n} ${d.n === 1 ? "posto" : "postos"}${deltaPart}${pairedPart}`,
    };
  });
}

export function WindowSummary({ win }: { win: DailyWindow }) {
  const delta = win.periodDeltaCents;
  const tone =
    delta === null
      ? "var(--ink-muted)"
      : delta > 0.4
        ? "var(--chart-rose-ink)"
        : delta < -0.4
          ? "var(--chart-emerald-ink)"
          : "var(--ink)";

  return (
    <div className="window-summary" data-skip>
      <div className="window-summary-left">
        <strong>{win.title}</strong>
        <span className="window-summary-meta">
          {win.days.length}{" "}
          {win.days.length === 1 ? "dia coletado" : "dias coletados"}
          {win.periodDeltaDays !== null ? ` · Δt ${win.periodDeltaDays}d` : ""}
        </span>
        {win.partial && win.partialReason && (
          <span className="sample-badge">Parcial · {win.partialReason}</span>
        )}
      </div>
      {delta !== null && win.firstDay && win.lastDay && (
        <div className="window-summary-delta" style={{ color: tone }}>
          <span>
            Δ {short(win.firstDay.date)} → {short(win.lastDay.date)}:
          </span>
          <strong>
            {delta >= 0 ? "+" : ""}
            {num(delta, 1)}¢/L
            {win.periodDeltaPct !== null
              ? ` (${win.periodDeltaPct >= 0 ? "+" : ""}${num(win.periodDeltaPct, 1)}%)`
              : ""}
          </strong>
        </div>
      )}
    </div>
  );
}

type DumbbellItem = {
  key: string;
  title: string;
  n: number;
  min: number;
  mean: number;
  max: number;
};

export function DumbbellChart({
  stations,
  mode,
  activeValue,
  onSelect,
}: {
  stations: Station[];
  mode: "bandeira" | "bairro";
  activeValue: string;
  onSelect: (value: string) => void;
}) {
  const groups = new Map<string, number[]>();
  for (const p of stations) {
    const k =
      mode === "bandeira" ? label(p.bandeira) : neighborhood(p.bairro);
    const list = groups.get(k) ?? [];
    list.push(p.preco);
    groups.set(k, list);
  }

  const items: DumbbellItem[] = Array.from(groups.entries())
    .map(([key, prices]) => ({
      key,
      title: key,
      n: prices.length,
      min: Math.min(...prices),
      mean: prices.reduce((a, b) => a + b, 0) / prices.length,
      max: Math.max(...prices),
    }))
    .filter((item) => (mode === "bairro" ? item.n >= 2 : item.n >= 1))
    .sort((a, b) => a.mean - b.mean);

  if (!items.length) {
    return (
      <p>
        {mode === "bairro"
          ? "Nenhum bairro com 2 ou mais postos coletados nesta semana."
          : "Sem bandeiras coletadas neste recorte."}
      </p>
    );
  }

  const allPrices = stations.map((p) => p.preco);
  const cityMean = allPrices.length
    ? allPrices.reduce((a, b) => a + b, 0) / allPrices.length
    : null;
  const minAll = Math.min(
    ...items.map((i) => i.min),
    ...(cityMean !== null ? [cityMean] : []),
  );
  const maxAll = Math.max(
    ...items.map((i) => i.max),
    ...(cityMean !== null ? [cityMean] : []),
  );
  const pad = Math.max(0.05, (maxAll - minAll) * 0.08);
  const lo = minAll - pad;
  const hi = maxAll + pad;
  const pos = (v: number) =>
    Math.max(2, Math.min(98, ((v - lo) * 100) / (hi - lo)));

  return (
    <div>
      <div className="chart-legend" style={{ marginTop: 6 }}>
        <span className="chart-legend-item">
          <span
            className="swatch-box"
            style={{ background: "var(--chart-emerald)", borderRadius: 999 }}
            aria-hidden="true"
          />
          Menor preço
        </span>
        <span className="chart-legend-item">
          <span
            className="swatch-box"
            style={{ background: "var(--chart-primary)", borderRadius: 999 }}
            aria-hidden="true"
          />
          Média
        </span>
        <span className="chart-legend-item">
          <span
            className="swatch-box"
            style={{ background: "var(--chart-rose)", borderRadius: 999 }}
            aria-hidden="true"
          />
          Maior preço
        </span>
        {cityMean !== null && (
          <span className="chart-legend-item">
            <span className="dumbbell-mean-swatch" aria-hidden="true" />
            Média ({money(cityMean)})
          </span>
        )}
      </div>
      <div className="dumbbell-list">
        {items.slice(0, 12).map((item) => (
          <button
            key={item.key}
            type="button"
            className="dumbbell-row"
            aria-pressed={activeValue === item.key}
            onClick={() => onSelect(activeValue === item.key ? "" : item.key)}
            title={`${item.title}: mín ${money(item.min)}, média ${money(item.mean)}, máx ${money(item.max)} (n=${item.n})`}
          >
            <span className="dumbbell-name">
              {item.title}
              <small>
                n={item.n}
                {item.n < 3 ? " · baixa" : ""}
              </small>
            </span>
            <span className="dumbbell-track" aria-hidden="true">
              <span className="dumbbell-axis" />
              {cityMean !== null && (
                <span
                  className="dumbbell-mean-line"
                  style={{ left: `${pos(cityMean)}%` }}
                />
              )}
              <span
                className="dumbbell-span"
                style={{
                  left: `${pos(item.min)}%`,
                  width: `${Math.max(1.5, pos(item.max) - pos(item.min))}%`,
                }}
              />
              <span
                className="dumbbell-dot min"
                style={{ left: `${pos(item.min)}%` }}
              />
              <span
                className="dumbbell-dot max"
                style={{ left: `${pos(item.max)}%` }}
              />
              <span
                className="dumbbell-dot mean"
                style={{ left: `${pos(item.mean)}%` }}
              />
            </span>
            <span className="dumbbell-val">{money(item.mean)}</span>
          </button>
        ))}
      </div>
      <small>
        Clique em uma linha para filtrar a página.{" "}
        {mode === "bairro"
          ? "Exibindo até 12 bairros com pelo menos 2 postos na semana."
          : "Grupos com n menor que 3 têm alta sensibilidade a um único posto."}
      </small>
    </div>
  );
}
