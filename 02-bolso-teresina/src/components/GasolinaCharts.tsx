"use client";
import { label, neighborhood, type Station, type Week } from "@/lib/model";
import { money, num } from "./shared";
import type { TrendPoint } from "./Trend";

export type Granularity = "semana" | "mes" | "tri" | "ano";

export type PeriodBucket = {
  id: string;
  label: string;
  axisLabel: string;
  weeks: number;
  coletas: number;
  cnpjs: number;
  mean: number | null;
  median: number | null;
  min: number | null;
  max: number | null;
  partial: boolean;
  partialReason: string;
  byCnpj: Map<string, number>;
  pairedDiffCents: number | null;
  pairedCount: number;
};

const monthNames = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");

function bucketKey(dateIso: string, gran: Granularity): string {
  if (gran === "mes") return dateIso.slice(0, 7);
  if (gran === "tri") {
    const m = Number(dateIso.slice(5, 7));
    const q = Math.floor((m - 1) / 3) + 1;
    return `${dateIso.slice(0, 4)}-Q${q}`;
  }
  return dateIso.slice(0, 4);
}

function formatBucketLabel(key: string, gran: Granularity): {
  label: string;
  axis: string;
} {
  if (gran === "mes") {
    const m = Number(key.slice(5, 7)) - 1;
    const yy = key.slice(2, 4);
    return { label: `${monthNames[m]}/${key.slice(0, 4)}`, axis: `${monthNames[m]}/${yy}` };
  }
  if (gran === "tri") {
    const [y, q] = key.split("-Q");
    return { label: `${q}º tri/${y}`, axis: `T${q}/${y.slice(2)}` };
  }
  return { label: key, axis: key };
}

function medianOf(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Agrega semanas por Mês, Trimestre ou Ano usando a média por CNPJ único no período,
 * evitando dar peso 4x maior a postos coletados todas as semanas.
 */
export function aggregateGasolina(
  weeks: Week[],
  gran: Exclude<Granularity, "semana">,
): PeriodBucket[] {
  const map = new Map<
    string,
    {
      weekSet: Set<string>;
      coletas: number;
      byCnpjPrices: Map<string, number[]>;
      dates: string[];
    }
  >();

  for (const w of weeks) {
    for (const p of w.postos) {
      // Usa data real de coleta para evitar jogar 27/09–03/10 inteiro em um mês só
      const key = bucketKey(p.coleta || w.inicio, gran);
      let entry = map.get(key);
      if (!entry) {
        entry = {
          weekSet: new Set(),
          coletas: 0,
          byCnpjPrices: new Map(),
          dates: [],
        };
        map.set(key, entry);
      }
      entry.weekSet.add(w.inicio);
      entry.coletas += 1;
      entry.dates.push(p.coleta || w.inicio);
      const list = entry.byCnpjPrices.get(p.cnpj) ?? [];
      list.push(p.preco);
      entry.byCnpjPrices.set(p.cnpj, list);
    }
  }

  const keys = Array.from(map.keys()).sort();
  const buckets: PeriodBucket[] = keys.map((key) => {
    const entry = map.get(key)!;
    const byCnpj = new Map<string, number>();
    const cnpjMeans: number[] = [];
    for (const [cnpj, prices] of entry.byCnpjPrices.entries()) {
      const m = prices.reduce((a, b) => a + b, 0) / prices.length;
      byCnpj.set(cnpj, m);
      cnpjMeans.push(m);
    }
    const mean = cnpjMeans.length
      ? cnpjMeans.reduce((a, b) => a + b, 0) / cnpjMeans.length
      : null;
    const min = cnpjMeans.length ? Math.min(...cnpjMeans) : null;
    const max = cnpjMeans.length ? Math.max(...cnpjMeans) : null;
    const { label: fullLabel, axis } = formatBucketLabel(key, gran);

    const wCount = entry.weekSet.size;
    let partial = false;
    let partialReason = "";
    if (gran === "mes" && wCount < 4) {
      partial = true;
      partialReason = `${wCount} ${wCount === 1 ? "semana" : "semanas"} coletadas`;
    } else if (gran === "tri") {
      if (key.endsWith("Q3")) {
        partial = true;
        partialReason = "Apenas fim de set.";
      } else {
        partial = true;
        partialReason = `Até ${entry.dates.sort().at(-1)?.slice(8, 10)}/${entry.dates.sort().at(-1)?.slice(5, 7)}`;
      }
    } else if (gran === "ano" && wCount < 40) {
      partial = true;
      partialReason = `${wCount} de 52 semanas (~${Math.round((wCount / 52) * 100)}%)`;
    }

    return {
      id: key,
      label: fullLabel,
      axisLabel: axis,
      weeks: wCount,
      coletas: entry.coletas,
      cnpjs: byCnpj.size,
      mean,
      median: medianOf(cnpjMeans),
      min,
      max,
      partial,
      partialReason,
      byCnpj,
      pairedDiffCents: null,
      pairedCount: 0,
    };
  });

  // Variação pareada nos mesmos CNPJs entre períodos consecutivos
  for (let i = 1; i < buckets.length; i++) {
    const cur = buckets[i];
    const prev = buckets[i - 1];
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

  return buckets;
}

export function bucketsToPoints(buckets: PeriodBucket[]): TrendPoint[] {
  return buckets.map((b) => {
    const pairedText =
      b.pairedDiffCents !== null
        ? ` · Δ pareada ${b.pairedDiffCents >= 0 ? "+" : ""}${num(b.pairedDiffCents, 1)}¢ (${b.pairedCount} em comum)`
        : "";
    return {
      id: b.id,
      label: b.label,
      axisLabel: b.axisLabel,
      mean: b.mean,
      min: b.min,
      max: b.max,
      n: b.cnpjs,
      partial: b.partial,
      lowSample: b.cnpjs < 15,
      detail:
        b.mean === null
          ? "Sem coletas"
          : `${money(b.mean)} · ${b.cnpjs} CNPJs (${b.coletas} coletas)${b.partial ? ` · ${b.partialReason}` : ""}${pairedText}`,
    };
  });
}

export function PeriodBars({
  buckets,
  selectedId,
  onSelect,
}: {
  buckets: PeriodBucket[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const vals = buckets.flatMap((b) =>
    b.min !== null && b.max !== null ? [b.min, b.max] : [],
  );
  if (!vals.length) return <p>Sem dados suficientes para comparar trimestres.</p>;
  const min = Math.floor(Math.min(...vals) * 10 - 0.1) / 10;
  const max = Math.ceil(Math.max(...vals) * 10 + 0.1) / 10;
  const span = Math.max(0.1, max - min);
  const pos = (v: number) => Math.max(0, Math.min(100, ((v - min) * 100) / span));

  return (
    <div className="period-bars">
      <div className="chart-legend" style={{ marginTop: 4 }}>
        <span className="chart-legend-item">
          <span className="swatch-band" aria-hidden="true" />
          Faixa mín–máx por CNPJ
        </span>
        <span className="chart-legend-item">
          <span
            className="swatch-box"
            style={{ background: "var(--chart-primary)", borderRadius: 999 }}
            aria-hidden="true"
          />
          Média do período
        </span>
      </div>
      {buckets.map((b) => (
        <button
          key={b.id}
          type="button"
          className="period-bar-row"
          aria-pressed={selectedId === b.id}
          onClick={() => onSelect(b.id)}
        >
          <span className="period-bar-head">
            <span>{b.label}</span>
            {b.partial && (
              <span className="sample-badge">Parcial · {b.partialReason}</span>
            )}
          </span>
          <strong style={{ color: "var(--chart-primary-ink)", fontSize: 18 }}>
            {b.mean === null ? "—" : money(b.mean)}
          </strong>
          {b.min !== null && b.max !== null && b.mean !== null && (
            <div className="period-bar-track" aria-hidden="true">
              <span
                className="period-bar-range"
                style={{
                  left: `${pos(b.min)}%`,
                  width: `${Math.max(2, pos(b.max) - pos(b.min))}%`,
                }}
              />
              <span
                className="period-bar-mean"
                style={{ left: `${pos(b.mean)}%` }}
              />
            </div>
          )}
          <div className="period-bar-meta">
            <span>
              Mín {b.min === null ? "—" : money(b.min)} · Máx{" "}
              {b.max === null ? "—" : money(b.max)}
            </span>
            <span>
              {b.cnpjs} CNPJs · {b.coletas} coletas · {b.weeks} sem.
            </span>
          </div>
          {b.pairedDiffCents !== null && (
            <div
              className="period-bar-meta"
              style={{ color: "var(--ink-secondary)" }}
            >
              <span>
                Variação pareada nos {b.pairedCount} CNPJs em comum:{" "}
                <b
                  style={{
                    color:
                      b.pairedDiffCents > 0
                        ? "var(--chart-rose-ink)"
                        : b.pairedDiffCents < 0
                          ? "var(--chart-emerald-ink)"
                          : "var(--ink)",
                  }}
                >
                  {b.pairedDiffCents >= 0 ? "+" : ""}
                  {num(b.pairedDiffCents, 1)}¢/L
                </b>
              </span>
            </div>
          )}
        </button>
      ))}
      <small>
        Não exibimos linha de tendência no modo Trimestre porque T3/2026 reúne
        apenas a semana limítrofe de 27/09–03/10 e T4/2026 ainda está aberto.
      </small>
    </div>
  );
}

export function AnnualSummary({ bucket }: { bucket?: PeriodBucket }) {
  if (!bucket || bucket.mean === null) {
    return <p>Sem dados anuais neste recorte.</p>;
  }
  return (
    <div className="annual-box">
      <div className="annual-box-title">
        <span>Consolidado {bucket.label}</span>
        <span className="sample-badge">
          Parcial · {bucket.partialReason}
        </span>
      </div>
      <p style={{ margin: "8px 0 0", fontSize: 13 }}>
        Uma série anual só faz sentido com pelo menos <strong>2 anos</strong> de
        histórico. Abaixo está o retrato real das{" "}
        <strong>{bucket.weeks} semanas</strong> coletadas até agora (média por
        CNPJ único: {bucket.cnpjs} postos em {bucket.coletas} coletas).
      </p>
      <div className="annual-stats">
        <div>
          <small>Média/CNPJ</small>
          <strong style={{ color: "var(--chart-primary-ink)" }}>
            {money(bucket.mean)}
          </strong>
        </div>
        <div>
          <small>Mediana</small>
          <strong>{bucket.median === null ? "—" : money(bucket.median)}</strong>
        </div>
        <div>
          <small>Menor média</small>
          <strong style={{ color: "var(--chart-emerald-ink)" }}>
            {bucket.min === null ? "—" : money(bucket.min)}
          </strong>
        </div>
        <div>
          <small>Maior média</small>
          <strong style={{ color: "var(--chart-rose-ink)" }}>
            {bucket.max === null ? "—" : money(bucket.max)}
          </strong>
        </div>
      </div>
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

  const minAll = Math.min(...items.map((i) => i.min));
  const maxAll = Math.max(...items.map((i) => i.max));
  const pad = Math.max(0.05, (maxAll - minAll) * 0.08);
  const lo = minAll - pad;
  const hi = maxAll + pad;
  const pos = (v: number) => Math.max(2, Math.min(98, ((v - lo) * 100) / (hi - lo)));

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
