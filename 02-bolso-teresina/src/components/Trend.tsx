"use client";
import { useId, useState } from "react";
import { avg, type Week } from "@/lib/model";
import { short, num, money } from "./shared";

export type TrendPoint = {
  id: string;
  label: string;
  axisLabel: string;
  mean: number | null;
  min: number | null;
  max: number | null;
  n: number;
  detail: string;
  partial?: boolean;
  lowSample?: boolean;
  dayOffset?: number;
  deltaCents?: number | null;
  deltaDays?: number | null;
  prevDate?: string | null;
};

function isoToDay(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86_400_000);
}

export function weeksToPoints(weeks: Week[]): TrendPoint[] {
  const out: TrendPoint[] = [];
  let prevMean: number | null = null;
  let prevDate: string | null = null;
  let prevDay: number | null = null;

  for (const w of weeks) {
    const prices = w.postos.map((p) => p.preco);
    const mean = avg(w.postos);
    const min = prices.length ? Math.min(...prices) : null;
    const max = prices.length ? Math.max(...prices) : null;
    const lowSample = w.postos.length > 0 && w.postos.length <= 15;
    const refDate = (w.postos[0]?.coleta || w.inicio).slice(0, 10);
    const dayOffset = isoToDay(refDate);

    const deltaCents =
      mean !== null && prevMean !== null ? (mean - prevMean) * 100 : null;
    const deltaDays =
      mean !== null && prevDay !== null ? dayOffset - prevDay : null;

    const deltaText =
      deltaCents !== null && prevDate !== null
        ? ` · Δ ${deltaCents >= 0 ? "+" : ""}${num(deltaCents, 1)}¢ vs ${short(prevDate)} (+${deltaDays}d)`
        : "";

    out.push({
      id: w.inicio,
      label: short(refDate),
      axisLabel: short(refDate),
      mean,
      min,
      max,
      n: w.postos.length,
      dayOffset,
      deltaCents,
      deltaDays,
      prevDate: deltaCents !== null ? prevDate : null,
      detail:
        mean === null
          ? "Sem coletas"
          : `${money(mean)} · mín ${money(min!)} · máx ${money(max!)} · ${w.postos.length} ${w.postos.length === 1 ? "posto" : "postos"}${lowSample ? " (amostra reduzida)" : ""}${deltaText}`,
      partial: false,
      lowSample,
    });

    if (mean !== null) {
      prevMean = mean;
      prevDate = refDate;
      prevDay = dayOffset;
    }
  }
  return out;
}

/**
 * Seleciona índices de rótulos do eixo X garantindo distância mínima (%)
 * para evitar sobreposição em mobile e desktop.
 */
function pickTickIndices(xs: number[], minGap = 15): Set<number> {
  const chosen = new Set<number>();
  if (!xs.length) return chosen;
  if (xs.length === 1) {
    chosen.add(0);
    return chosen;
  }
  const last = xs.length - 1;
  chosen.add(0);
  let lastX = xs[0];

  for (let i = 1; i < last; i++) {
    if (xs[i] - lastX >= minGap && xs[last] - xs[i] >= minGap) {
      chosen.add(i);
      lastX = xs[i];
    }
  }
  if (xs[last] - lastX >= minGap * 0.7 || chosen.size === 1) {
    chosen.add(last);
  }
  return chosen;
}

export function Trend({
  weeks,
  points: customPoints,
  comparison,
  comparisonLabel,
  primaryLabel = "Recorte atual",
  showBand = false,
  showDelta = false,
  index,
  select,
}: {
  weeks?: Week[];
  points?: TrendPoint[];
  comparison?: (number | null)[];
  comparisonLabel?: string;
  primaryLabel?: string;
  showBand?: boolean;
  showDelta?: boolean;
  index: number;
  select: (i: number) => void;
}) {
  const shade = useId();
  const [hovered, setHovered] = useState<number | null>(null);
  const points = customPoints ?? (weeks ? weeksToPoints(weeks) : []);
  const means = points.map((p) => p.mean);
  const compValues = comparison ?? [];

  const allValues = [
    ...means.filter((v): v is number => v !== null),
    ...compValues.filter((v): v is number => v !== null),
    ...(showBand
      ? points.flatMap((p) =>
          p.min !== null && p.max !== null ? [p.min, p.max] : [],
        )
      : []),
  ];

  if (!allValues.length) return <p>Sem coletas neste recorte.</p>;

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const min = Math.floor(rawMin * 10 - 0.15) / 10;
  const max = Math.ceil(rawMax * 10 + 0.15) / 10;
  const span = Math.max(0.05, max - min);

  const count = points.length;
  const densityClass = count > 45 ? " dense" : count > 16 ? " compact" : "";
  const hasDayOffsets =
    count > 1 && points.every((p) => typeof p.dayOffset === "number");
  const minDay = hasDayOffsets
    ? Math.min(...points.map((p) => p.dayOffset!))
    : 0;
  const maxDay = hasDayOffsets
    ? Math.max(...points.map((p) => p.dayOffset!))
    : 1;
  const daySpan = Math.max(1, maxDay - minDay);

  const x = (i: number) => {
    if (count <= 1) return 50;
    if (hasDayOffsets) {
      return ((points[i].dayOffset! - minDay) * 100) / daySpan;
    }
    return (i * 100) / (count - 1);
  };
  const y = (v: number) => ((max - v) * 100) / span;

  const xs = points.map((_, i) => x(i));
  const labelTicks = pickTickIndices(xs, count > 18 ? 18 : 15);

  // Polígonos contínuos para banda min-max
  const bandSegments: string[] = [];
  if (showBand) {
    let seg: { idx: number; p: TrendPoint }[] = [];
    const flush = () => {
      if (seg.length >= 2) {
        const upper = seg
          .map(({ idx, p }) => `${x(idx)} ${y(p.max!)}`)
          .join(" L");
        const lower = [...seg]
          .reverse()
          .map(({ idx, p }) => `${x(idx)} ${y(p.min!)}`)
          .join(" L");
        bandSegments.push(`M${upper} L${lower} Z`);
      }
      seg = [];
    };
    points.forEach((p, idx) => {
      if (p.min !== null && p.max !== null) seg.push({ idx, p });
      else flush();
    });
    flush();
  }

  const safeIndex = Math.max(0, Math.min(count - 1, index));
  const activeIdx =
    hovered !== null && points[hovered] ? hovered : safeIndex;
  const activePoint = points[activeIdx];
  const activeComp = compValues[activeIdx] ?? null;

  // Dados da faixa de Δ diária (em centavos)
  const deltaValues = points
    .map((p) => p.deltaCents)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const hasDeltaBars = showDelta && deltaValues.length > 0;
  const maxAbsDelta = hasDeltaBars
    ? Math.max(5, Math.ceil(Math.max(...deltaValues.map(Math.abs)) / 5) * 5)
    : 5;

  // Largura da barra de delta respeitando a densidade de dias
  const barWidthPx =
    count <= 6 ? 16 : count <= 14 ? 10 : count <= 24 ? 7 : count <= 45 ? 4 : 2;

  return (
    <div>
      {(showBand || comparisonLabel || hasDeltaBars) && (
        <div className="chart-legend">
          <span className="chart-legend-item">
            <span className="swatch-line" aria-hidden="true" />
            {primaryLabel}
          </span>
          {showBand && (
            <span className="chart-legend-item">
              <span className="swatch-band" aria-hidden="true" />
              Faixa mín–máx
            </span>
          )}
          {comparisonLabel && (
            <span className="chart-legend-item">
              <span className="swatch-line dashed" aria-hidden="true" />
              {comparisonLabel}
            </span>
          )}
          {hasDeltaBars && (
            <>
              <span className="chart-legend-item">
                <span
                  className="swatch-box"
                  style={{ background: "var(--chart-rose)" }}
                  aria-hidden="true"
                />
                Δ alta
              </span>
              <span className="chart-legend-item">
                <span
                  className="swatch-box"
                  style={{ background: "var(--chart-emerald)" }}
                  aria-hidden="true"
                />
                Δ queda
              </span>
            </>
          )}
        </div>
      )}

      <div className="chart-readout" data-skip aria-live="polite">
        {activePoint ? (
          <>
            <strong>{activePoint.label}</strong>
            <span>{activePoint.detail}</span>
            {activeComp !== null && comparisonLabel && (
              <span style={{ color: "var(--chart-amber-ink)" }}>
                · {comparisonLabel}: {money(activeComp)}
              </span>
            )}
            {activePoint.partial && (
              <span className="sample-badge">Parcial</span>
            )}
            {activePoint.lowSample && !activePoint.partial && (
              <span className="sample-badge">n={activePoint.n}</span>
            )}
          </>
        ) : (
          <span>Passe ou toque em um ponto para inspecionar.</span>
        )}
      </div>

      <div
        className={`plot plot-area-wrap${hasDeltaBars ? " has-delta" : ""}${densityClass}`}
      >
        {[0, 1, 2, 3, 4].map((tick) => (
          <div className="gridline" key={tick} style={{ top: tick * 25 + "%" }}>
            <span>{num(max - (tick * span) / 4)}</span>
          </div>
        ))}
        {activePoint && (
          <div
            className="plot-crosshair"
            style={{ left: x(activeIdx) + "%" }}
            aria-hidden="true"
          />
        )}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={shade} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {bandSegments.map((d, idx) => (
            <path key={`band-${idx}`} d={d} fill="#3b82f6" fillOpacity="0.12" />
          ))}

          {means.map((v, i) => {
            const prior = means[i - 1];
            if (v == null || prior == null) return null;
            const d = `M${x(i - 1)} ${y(prior)} L${x(i)} ${y(v)}`;
            return (
              <g key={`p-${i}`}>
                {!showBand && (
                  <path
                    d={`${d} V100 H${x(i - 1)} Z`}
                    fill={`url(#${shade})`}
                  />
                )}
                <path
                  d={d}
                  stroke="#3b82f6"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth="2.5"
                  fill="none"
                />
              </g>
            );
          })}

          {compValues.map((v, i) => {
            const prior = compValues[i - 1];
            if (v == null || prior == null) return null;
            const d = `M${x(i - 1)} ${y(prior)} L${x(i)} ${y(v)}`;
            return (
              <path
                key={`c-${i}`}
                d={d}
                stroke="#f59e0b"
                strokeDasharray="5 4"
                vectorEffect="non-scaling-stroke"
                strokeWidth="2"
                fill="none"
              />
            );
          })}
        </svg>

        {points.map((p, i) => {
          const showLabel = labelTicks.has(i);
          const compVal = compValues[i] ?? null;
          return (
            <button
              key={p.id}
              type="button"
              className="plot-point-btn"
              aria-label={`${p.label} · ${p.detail}`}
              aria-pressed={i === activeIdx}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              onClick={() => select(i)}
              style={{ left: x(i) + "%" }}
            >
              {compVal !== null && (
                <b
                  className="plot-dot-comp"
                  style={{ top: y(compVal) + "%" }}
                  aria-hidden="true"
                />
              )}
              {p.mean !== null && (
                <i
                  className={`plot-dot${p.partial || p.lowSample ? " partial" : ""}`}
                  style={{ top: y(p.mean) + "%" }}
                />
              )}
              {showLabel && !hasDeltaBars && (
                <span className="plot-xlabel">{p.axisLabel}</span>
              )}
            </button>
          );
        })}
      </div>

      {hasDeltaBars && (
        <div className="delta-wrap">
          <div className="delta-head">
            <span>Δ por dia coletado (¢/L vs. dia anterior)</span>
          </div>
          <div
            className={`delta-strip${densityClass}`}
            role="group"
            aria-label="Variação diária em centavos por litro"
          >
            <div className="delta-gridline" style={{ top: "0%" }}>
              <span>+{num(maxAbsDelta, 0)}¢</span>
            </div>
            <div className="delta-gridline zero" style={{ top: "50%" }}>
              <span>0¢</span>
            </div>
            <div className="delta-gridline" style={{ top: "100%" }}>
              <span>−{num(maxAbsDelta, 0)}¢</span>
            </div>
            {activePoint && (
              <div
                className="plot-crosshair"
                style={{ left: x(activeIdx) + "%" }}
                aria-hidden="true"
              />
            )}
            {points.map((p, i) => {
              const d = p.deltaCents;
              const showLabel = labelTicks.has(i);
              const pct =
                typeof d === "number"
                  ? Math.min(50, (Math.abs(d) / maxAbsDelta) * 50)
                  : 0;
              const dir =
                d === null || d === undefined
                  ? "none"
                  : d > 0.05
                    ? "up"
                    : d < -0.05
                      ? "down"
                      : "flat";
              return (
                <button
                  key={`d-${p.id}`}
                  type="button"
                  className="delta-bar-btn"
                  aria-label={`${p.label} · ${
                    d === null || d === undefined
                      ? "1º dia da série"
                      : `Δ ${d >= 0 ? "+" : ""}${num(d, 1)}¢ vs ${short(p.prevDate ?? "")}`
                  }`}
                  aria-pressed={i === activeIdx}
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(i)}
                  onBlur={() => setHovered(null)}
                  onClick={() => select(i)}
                  style={{ left: x(i) + "%" }}
                >
                  {dir === "up" && (
                    <span
                      className={`delta-bar up${p.lowSample ? " low" : ""}`}
                      style={{
                        bottom: "50%",
                        height: `${Math.max(4, pct)}%`,
                        width: `${barWidthPx}px`,
                      }}
                    />
                  )}
                  {dir === "down" && (
                    <span
                      className={`delta-bar down${p.lowSample ? " low" : ""}`}
                      style={{
                        top: "50%",
                        height: `${Math.max(4, pct)}%`,
                        width: `${barWidthPx}px`,
                      }}
                    />
                  )}
                  {dir === "flat" && (
                    <span
                      className="delta-bar flat"
                      style={{
                        width: `${Math.max(6, barWidthPx)}px`,
                      }}
                    />
                  )}
                  {showLabel && (
                    <span className="plot-xlabel">{p.axisLabel}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
