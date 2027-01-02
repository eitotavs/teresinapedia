"use client";
import { useState } from "react";
import type { BillBreakdown } from "@/lib/solar";
import { money, num } from "./shared";

export type SolarRow = {
  mes: string;
  consumo: number;
  geracao: number;
  direto: number;
  rede: number;
  injetado: number;
  compensadoNoMes: number;
  usado: number;
  novo: number;
  saldo: number;
  fioPercentual: number;
  fioReais: number;
  energiaReais: number;
  complementoReais: number;
  bandeiraReais: number;
  pisReais: number;
  cofinsReais: number;
  icmsReais: number;
  tributosReais: number;
  cosipReais: number;
  extras: number;
  semSolar: number;
  comSolar: number;
  economia: number;
};

export type SolarAlt = {
  kwp: number;
  investment: number;
  savings: number;
  years: number | null;
  balance: number;
};

const monthShort = (iso: string) => {
  const names = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");
  return names[Number(iso.slice(5, 7)) - 1];
};

export function BillCompositionBar({ breakdown }: { breakdown: BillBreakdown }) {
  const energyPure = breakdown.te + breakdown.tusd + breakdown.complemento;
  const pisCofins = breakdown.pis + breakdown.cofins;
  const segments = [
    {
      label: "Energia e fios",
      value: energyPure,
      color: "var(--chart-primary)",
    },
    {
      label: "Bandeira",
      value: breakdown.bandeira,
      color: "var(--chart-amber)",
    },
    {
      label: "PIS/COFINS",
      value: pisCofins,
      color: "#8b5cf6",
    },
    {
      label: "ICMS-PI",
      value: breakdown.icms,
      color: "var(--chart-rose)",
    },
    {
      label: "Ilum. pública",
      value: breakdown.cosip + breakdown.extras,
      color: "var(--chart-emerald)",
    },
  ].filter((s) => s.value > 0.005);

  const total = Math.max(
    0.01,
    segments.reduce((acc, s) => acc + s.value, 0),
  );

  return (
    <div style={{ margin: "12px 0 8px" }}>
      <div
        className="stack-bar"
        style={{ height: 14 }}
        role="img"
        aria-label="Composição percentual do talão de luz"
      >
        {segments.map((seg) => (
          <span
            key={seg.label}
            style={{
              width: `${(seg.value / total) * 100}%`,
              backgroundColor: seg.color,
            }}
            title={`${seg.label}: ${money(seg.value)} (${num((seg.value / total) * 100, 1)}%)`}
          />
        ))}
      </div>
      <div className="chart-legend" style={{ marginTop: 10 }}>
        {segments.map((seg) => (
          <span key={seg.label} className="chart-legend-item">
            <span
              className="swatch-box"
              style={{ backgroundColor: seg.color }}
            />
            {seg.label}: <b>{num((seg.value / total) * 100, 1)}%</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export function SolarMonthlyChart({
  rows,
  onSelectMonth,
}: {
  rows: SolarRow[];
  onSelectMonth: (mes: string) => void;
}) {
  const [mode, setMode] = useState<"conta" | "energia">("conta");
  const [active, setActive] = useState<number>(0);

  const r = rows[active] ?? rows[0];
  const maxVal =
    mode === "conta"
      ? Math.max(1, ...rows.flatMap((x) => [x.semSolar, x.comSolar]))
      : Math.max(1, ...rows.flatMap((x) => [x.consumo, x.geracao]));

  return (
    <div>
      <div className="chart-controls-row" style={{ marginTop: 4 }} data-skip>
        <div
          className="seg-group"
          role="group"
          aria-label="Visualização mensal solar"
        >
          <button
            type="button"
            className="seg-btn"
            aria-pressed={mode === "conta"}
            onClick={() => setMode("conta")}
          >
            Conta (R$)
          </button>
          <button
            type="button"
            className="seg-btn"
            aria-pressed={mode === "energia"}
            onClick={() => setMode("energia")}
          >
            Energia (kWh)
          </button>
        </div>
      </div>

      <div className="chart-legend">
        {mode === "conta" ? (
          <>
            <span className="chart-legend-item">
              <span
                className="swatch-box"
                style={{ background: "rgba(148,163,184,0.65)" }}
              />
              Sem solar
            </span>
            <span className="chart-legend-item">
              <span
                className="swatch-box"
                style={{ background: "var(--chart-primary)" }}
              />
              Energia/mínimo
            </span>
            <span className="chart-legend-item">
              <span
                className="swatch-box"
                style={{ background: "var(--chart-amber)" }}
              />
              Taxa Fio B
            </span>
            <span className="chart-legend-item">
              <span
                className="swatch-box"
                style={{ background: "var(--chart-rose)" }}
              />
              Impostos
            </span>
            <span className="chart-legend-item">
              <span
                className="swatch-box"
                style={{ background: "var(--chart-emerald)" }}
              />
              Ilum. pública
            </span>
          </>
        ) : (
          <>
            <span className="chart-legend-item">
              <span
                className="swatch-box"
                style={{ background: "rgba(148,163,184,0.65)" }}
              />
              Consumo
            </span>
            <span className="chart-legend-item">
              <span
                className="swatch-box"
                style={{ background: "var(--chart-emerald)" }}
              />
              Geração solar
            </span>
          </>
        )}
      </div>

      {r && (
        <div className="chart-readout" data-skip aria-live="polite">
          <strong>
            {monthShort(r.mes)}/{r.mes.slice(2, 4)}
          </strong>
          {mode === "conta" ? (
            <span>
              Sem solar: {money(r.semSolar)} · Com solar: {money(r.comSolar)}{" "}
              (Fio B: {money(r.fioReais)} · Impostos: {money(r.tributosReais)}{" "}
              · Ilum.: {money(r.cosipReais)}) · Economia:{" "}
              <b style={{ color: "var(--chart-emerald-ink)" }}>
                {money(r.economia)}
              </b>
            </span>
          ) : (
            <span>
              Consumo: {num(r.consumo, 0)} kWh · Geração solar:{" "}
              <b style={{ color: "var(--chart-emerald-ink)" }}>
                {num(r.geracao, 0)} kWh
              </b>{" "}
              · Créditos guardados: {num(r.saldo, 0)} kWh
            </span>
          )}
        </div>
      )}

      <div className="solar-bars" role="group" aria-label="Comparativo mensal">
        {rows.map((x, idx) => {
          const skipXs = idx % 2 === 1 && idx !== rows.length - 1;
          return (
            <button
              key={x.mes}
              type="button"
              className="solar-col-btn"
              onMouseEnter={() => setActive(idx)}
              onFocus={() => setActive(idx)}
              onClick={() => onSelectMonth(x.mes)}
              aria-label={`${monthShort(x.mes)}/${x.mes.slice(2, 4)}: sem solar ${money(x.semSolar)}, com solar ${money(x.comSolar)}`}
            >
              <span className="solar-pair" aria-hidden="true">
                {mode === "conta" ? (
                  <>
                    <span
                      className="solar-bar-single"
                      style={{
                        height: `${Math.max(2, (x.semSolar * 100) / maxVal)}%`,
                        backgroundColor: "rgba(148,163,184,0.55)",
                      }}
                    />
                    <span
                      className="solar-bar-stack"
                      style={{
                        height: `${Math.max(2, (x.comSolar * 100) / maxVal)}%`,
                      }}
                    >
                      <span
                        style={{
                          flexGrow: Math.max(
                            0,
                            x.energiaReais +
                              x.complementoReais +
                              x.bandeiraReais,
                          ),
                          backgroundColor: "var(--chart-primary)",
                        }}
                      />
                      <span
                        style={{
                          flexGrow: Math.max(0, x.fioReais),
                          backgroundColor: "var(--chart-amber)",
                        }}
                      />
                      <span
                        style={{
                          flexGrow: Math.max(0, x.tributosReais),
                          backgroundColor: "var(--chart-rose)",
                        }}
                      />
                      <span
                        style={{
                          flexGrow: Math.max(0, x.cosipReais + x.extras),
                          backgroundColor: "var(--chart-emerald)",
                        }}
                      />
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className="solar-bar-single"
                      style={{
                        height: `${Math.max(2, (x.consumo * 100) / maxVal)}%`,
                        backgroundColor: "rgba(148,163,184,0.55)",
                      }}
                    />
                    <span
                      className="solar-bar-single"
                      style={{
                        height: `${Math.max(2, (x.geracao * 100) / maxVal)}%`,
                        backgroundColor: "var(--chart-emerald)",
                      }}
                    />
                  </>
                )}
              </span>
              <span className={`solar-month-label${skipXs ? " skip-xs" : ""}`}>
                {monthShort(x.mes)}
              </span>
            </button>
          );
        })}
      </div>
      <small>
        Toque em qualquer mês para abrir o detalhe da conta. Em &ldquo;Energia
        (kWh)&rdquo;, veja como o sol forte do B-R-O Bró (ago–out) faz as placas
        gerarem mais.
      </small>
    </div>
  );
}

export function PaybackCurveChart({
  investment,
  savings,
  years,
}: {
  investment: number;
  savings: number;
  years: number | null;
}) {
  if (years === null || savings <= 0) {
    return (
      <div className="annual-box">
        <div className="annual-box-title">Sem retorno financeiro positivo</div>
        <p style={{ margin: "6px 0 0", fontSize: 13 }}>
          Com os parâmetros atuais, o sistema não gera economia anual líquida
          sobre o piso de disponibilidade e o saldo existente.
        </p>
      </div>
    );
  }

  const horizon = Math.max(8, Math.min(15, Math.ceil(years + 3)));
  const points = Array.from({ length: horizon + 1 }, (_, yr) => ({
    yr,
    val: -investment + savings * yr,
  }));
  const minVal = -investment;
  const maxVal = Math.max(savings, points.at(-1)!.val);
  const span = Math.max(1, maxVal - minVal);
  const x = (yr: number) => (yr * 100) / horizon;
  const y = (val: number) => ((maxVal - val) * 100) / span;
  const zeroY = y(0);
  const breakEvenX = x(years);

  return (
    <div>
      <div className="chart-legend" style={{ marginTop: 4 }}>
        <span className="chart-legend-item">
          <span className="swatch-line" />
          Ano 1 (simulado)
        </span>
        <span className="chart-legend-item">
          <span
            className="swatch-line dashed"
            style={{ borderTopColor: "var(--chart-emerald)" }}
          />
          Anos 2–{horizon} (extrapolação linear)
        </span>
      </div>

      <div className="plot-area-wrap" style={{ height: 170, marginLeft: 70 }}>
        <div className="gridline" style={{ top: `${y(maxVal)}%` }}>
          <span>+{money(maxVal).replace("R$ ", "")}</span>
        </div>
        <div
          className="gridline"
          style={{
            top: `${zeroY}%`,
            borderTopStyle: "solid",
            borderTopColor: "var(--ink-muted)",
          }}
        >
          <span style={{ color: "var(--ink)", fontWeight: 700 }}>R$ 0</span>
        </div>
        <div className="gridline" style={{ top: `${y(minVal)}%` }}>
          <span>-{money(investment).replace("R$ ", "")}</span>
        </div>

        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {years > 0 && (
            <polygon
              points={`0,${zeroY} ${Math.min(100, breakEvenX)},${zeroY} 0,${y(minVal)}`}
              fill="#f43f5e"
              fillOpacity="0.10"
            />
          )}
          {years <= horizon && (
            <polygon
              points={`${breakEvenX},${zeroY} ${x(horizon)},${y(points[horizon].val)} ${x(horizon)},${zeroY}`}
              fill="#10b981"
              fillOpacity="0.14"
            />
          )}
          <path
            d={`M${x(0)} ${y(points[0].val)} L${x(1)} ${y(points[1].val)}`}
            stroke="#3b82f6"
            strokeWidth="2.8"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
          <path
            d={`M${x(1)} ${y(points[1].val)} L${x(horizon)} ${y(points[horizon].val)}`}
            stroke="#10b981"
            strokeWidth="2.4"
            strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
          {years <= horizon && (
            <line
              x1={breakEvenX}
              y1={zeroY}
              x2={breakEvenX}
              y2={100}
              stroke="#10b981"
              strokeWidth="1"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {years <= horizon && (
          <>
            <div
              style={{
                position: "absolute",
                left: `${breakEvenX}%`,
                top: `${zeroY}%`,
                transform: "translate(-50%, -50%)",
                width: 12,
                height: 12,
                borderRadius: 999,
                background: "#10b981",
                border: "2px solid var(--surface-solid)",
              }}
              title={`Retorno simples em ~${num(years, 1)} anos`}
            />
            <span
              className="payback-callout"
              style={{
                left: `${Math.min(82, Math.max(12, breakEvenX))}%`,
                top: `${Math.max(8, zeroY - 18)}%`,
              }}
            >
              Empate ~{num(years, 1)} anos
            </span>
          </>
        )}

        {[0, 1, Math.round(horizon / 2), horizon]
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .map((yr) => (
            <span
              key={yr}
              className="plot-xlabel"
              style={{
                left: `${x(yr)}%`,
                transform:
                  yr === 0
                    ? "translateX(0)"
                    : yr === horizon
                      ? "translateX(-100%)"
                      : "translateX(-50%)",
              }}
            >
              Ano {yr}
            </span>
          ))}
      </div>

      <p className="compare-summary" style={{ marginTop: 8 }}>
        <span>
          O sistema se paga em:{" "}
          <strong style={{ color: "var(--chart-emerald-ink)" }}>
            ~{num(years, 1)} anos
          </strong>
        </span>
        <span>
          Lucro acumulado em {horizon} anos:{" "}
          <strong>{money(points.at(-1)!.val)}</strong>
        </span>
      </p>
      <small>
        Conta simples repetindo a economia do 1º ano — não inclui aumentos
        futuros na luz, parcelas de financiamento nem manutenção.
      </small>
    </div>
  );
}

export function AlternativesChart({
  alternatives,
  currentKwp,
  suggestedKwp,
  onPick,
}: {
  alternatives: SolarAlt[];
  currentKwp: number;
  suggestedKwp?: number;
  onPick: (kwp: number) => void;
}) {
  const maxSave = Math.max(1, ...alternatives.map((a) => a.savings));

  return (
    <div className="alt-list">
      {alternatives.map((a) => {
        const isSug = suggestedKwp !== undefined && a.kwp === suggestedKwp;
        const isCur = Math.abs(a.kwp - currentKwp) < 0.005;
        return (
          <button
            key={a.kwp}
            type="button"
            className={`alt-row${isSug ? " is-suggested" : ""}${isCur ? " is-current" : ""}`}
            onClick={() => onPick(a.kwp)}
            title={`Simular ${num(a.kwp, 2)} kWp · Investimento ${money(a.investment)}`}
          >
            <span className="alt-kwp">
              {num(a.kwp, 2)} kWp
              <small>
                {isSug && isCur
                  ? "Sugerida · atual"
                  : isSug
                    ? "Sugerida"
                    : isCur
                      ? "Atual"
                      : money(a.investment).replace(",00", "")}
              </small>
            </span>
            <span className="alt-track" aria-hidden="true">
              <span
                className="alt-fill"
                style={{
                  width: `${Math.max(2, (Math.max(0, a.savings) * 100) / maxSave)}%`,
                  backgroundColor: isSug
                    ? "var(--chart-emerald)"
                    : "var(--chart-primary)",
                }}
              />
            </span>
            <span className="alt-save">
              {money(a.savings)}
              <small>
                {a.years === null ? "—" : `${num(a.years, 1)} anos`}
              </small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
