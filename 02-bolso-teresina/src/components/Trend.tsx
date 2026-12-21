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
};

export function weeksToPoints(weeks: Week[]): TrendPoint[] {
  return weeks.map((w) => {
    const prices = w.postos.map((p) => p.preco);
    const mean = avg(w.postos);
    const min = prices.length ? Math.min(...prices) : null;
    const max = prices.length ? Math.max(...prices) : null;
    const lowSample = w.postos.length > 0 && w.postos.length <= 15;
    return {
      id: w.inicio,
      label: short(w.inicio),
      axisLabel: short(w.inicio),
      mean,
      min,
      max,
      n: w.postos.length,
      detail:
        mean === null
          ? "Sem coletas"
          : `${money(mean)} · mín ${money(min!)} · máx ${money(max!)} · ${w.postos.length} postos${lowSample ? " (amostra reduzida)" : ""}`,
      partial: false,
      lowSample,
    };
  });
}

export function Trend({
  weeks,
  points: customPoints,
  comparison,
  comparisonLabel,
  primaryLabel = "Recorte atual",
  showBand = false,
  index,
  select,
}: {
  weeks?: Week[];
  points?: TrendPoint[];
  comparison?: (number | null)[];
  comparisonLabel?: string;
  primaryLabel?: string;
  showBand?: boolean;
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
  const x = (i: number) => (count <= 1 ? 50 : (i * 100) / (count - 1));
  const y = (v: number) => ((max - v) * 100) / span;

  // Polígonos contínuos para banda min-max
  const bandSegments: string[] = [];
  if (showBand) {
    let seg: TrendPoint[] = [];
    const flush = () => {
      if (seg.length >= 2) {
        const startIdx = points.indexOf(seg[0]);
        const upper = seg
          .map((p, k) => `${x(startIdx + k)} ${y(p.max!)}`)
          .join(" L");
        const lower = [...seg]
          .reverse()
          .map((p, k) => `${x(startIdx + seg.length - 1 - k)} ${y(p.min!)}`)
          .join(" L");
        bandSegments.push(`M${upper} L${lower} Z`);
      }
      seg = [];
    };
    for (const p of points) {
      if (p.min !== null && p.max !== null) seg.push(p);
      else flush();
    }
    flush();
  }

  const activeIdx = hovered !== null && points[hovered] ? hovered : index;
  const activePoint = points[activeIdx];
  const activeComp = compValues[activeIdx] ?? null;

  return (
    <div>
      {(showBand || comparisonLabel) && (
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

      <div className="plot plot-area-wrap">
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="gridline" key={i} style={{ top: i * 25 + "%" }}>
            <span>{num(max - (i * span) / 4)}</span>
          </div>
        ))}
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
          const showLabel =
            count <= 6 ||
            (i % 2 === 0 && i !== count - 2) ||
            i === count - 1;
          const compVal = compValues[i] ?? null;
          return (
            <button
              key={p.id}
              type="button"
              className="plot-point-btn"
              aria-label={`${p.label} · ${p.detail}`}
              aria-pressed={i === index}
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
              {showLabel && (
                <span className="plot-xlabel">{p.axisLabel}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
