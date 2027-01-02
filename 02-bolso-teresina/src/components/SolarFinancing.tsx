"use client";
import { useState } from "react";
import { computeFinancing } from "@/lib/solar";
import { Panel, money, num } from "./shared";

const termOptions = [36, 48, 60, 72] as const;

export function SolarFinancing({
  investment,
  annualSavings,
  source,
}: {
  investment: number;
  annualSavings: number;
  source: string;
}) {
  const [months, setMonths] = useState<number>(60);
  const [rateStr, setRateStr] = useState<string>("1.49");
  const [downStr, setDownStr] = useState<string>("0");

  const monthlyRatePct = Math.max(0, Math.min(10, Number(rateStr) || 0));
  const downPayment = Math.max(0, Math.min(investment, Number(downStr) || 0));
  const monthlySavings = annualSavings / 12;

  const fin = computeFinancing({
    investment,
    downPayment,
    months,
    monthlyRatePct,
    monthlySavings,
  });

  const fits = fin.monthlyNetCashflow >= -0.01;

  return (
    <Panel
      title="E se eu financiar? Parcela vs. economia"
      source={`${source} · Price ${months}x a ${num(monthlyRatePct, 2)}% a.m.`}
      metric="solar"
      rows={[
        {
          investimento: investment,
          entrada: downPayment,
          valorFinanciado: fin.principal,
          parcelas: months,
          jurosMensalPct: monthlyRatePct,
          parcelaMensal: fin.installment,
          economiaMensal: Math.round(monthlySavings * 100) / 100,
          saldoMensalNoBolso: fin.monthlyNetCashflow,
          totalPagoFinanciamento: fin.totalPaid,
          jurosTotais: fin.totalInterest,
        },
      ]}
    >
      <div className="fin-controls" data-skip>
        <div>
          <span className="solar-switch-label">Prazo</span>
          <div className="seg-group" role="group" aria-label="Prazo do financiamento">
            {termOptions.map((m) => (
              <button
                key={m}
                type="button"
                className="seg-btn"
                aria-pressed={months === m}
                onClick={() => setMonths(m)}
              >
                {m}x
              </button>
            ))}
          </div>
        </div>
        <label>
          Juros (% ao mês)
          <input
            type="number"
            step="0.05"
            min="0"
            max="10"
            value={rateStr}
            onChange={(e) => setRateStr(e.target.value)}
          />
        </label>
        <label>
          Entrada (R$)
          <input
            type="number"
            step="100"
            min="0"
            max={Math.round(investment)}
            value={downStr}
            onChange={(e) => setDownStr(e.target.value)}
          />
        </label>
      </div>

      <div className="figures" style={{ margin: "16px 0 12px" }}>
        <div>
          <strong>{money(fin.installment)}</strong>
          <small>Parcela ({months}x)</small>
        </div>
        <div>
          <strong style={{ color: "var(--chart-emerald-ink)" }}>
            {money(monthlySavings)}
          </strong>
          <small>Economia média/mês</small>
        </div>
        <div>
          <strong
            style={{
              color: fits
                ? "var(--chart-emerald-ink)"
                : "var(--chart-amber-ink)",
            }}
          >
            {fits ? "+" : "−"}
            {money(Math.abs(fin.monthlyNetCashflow))}
          </strong>
          <small>{fits ? "Sobra no bolso/mês" : "Você inteira/mês"}</small>
        </div>
      </div>

      <div className={`fin-verdict${fits ? " is-good" : " is-warn"}`}>
        {fits ? (
          <>
            <strong>A economia paga a parcela inteira</strong> — e ainda sobram{" "}
            <b>{money(Math.abs(fin.monthlyNetCashflow))}/mês</b> no seu bolso
            enquanto paga as {months} parcelas.
          </>
        ) : (
          <>
            <strong>A economia cobre {num(fin.coveragePct, 0)}% da parcela</strong>{" "}
            — você só precisa inteirar{" "}
            <b>{money(Math.abs(fin.monthlyNetCashflow))}/mês</b> do bolso durante
            o financiamento.
          </>
        )}
      </div>

      <div className="bill-mirror-foot">
        <span>
          À vista: <b>{money(investment)}</b>
        </span>
        <span>
          Total financiado ({months}x): <b>{money(fin.totalPaid)}</b>
        </span>
        <span>
          Juros totais: <b>{money(fin.totalInterest)}</b>
        </span>
      </div>
      <small>
        Simulação pelo sistema Price com taxa editável (média de bancos para
        energia solar gira em torno de 1,3% a 1,8% a.m.). Não inclui IOF,
        tarifa de cadastro ou carência.
      </small>
    </Panel>
  );
}
