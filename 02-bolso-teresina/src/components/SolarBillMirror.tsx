"use client";
import { useState } from "react";
import {
  BANDEIRAS,
  CONSUMER_CLASSES,
  averageBreakdown,
  estimateMonthlyBillNoSolar,
  resolveTariffs,
  resolveTaxes,
  type Reference,
  type Scenario,
  type SimulationRow,
} from "@/lib/solar";
import { Panel, money, num } from "./shared";

const monthShort = (iso: string) => {
  const names = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");
  return `${names[Number(iso.slice(5, 7)) - 1]}/${iso.slice(2, 4)}`;
};

function signedMoney(delta: number) {
  if (Math.abs(delta) < 0.005) return "R$ 0,00";
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${money(Math.abs(delta))}`;
}

export function SolarBillMirror({
  refData,
  scenario,
  rows,
  hasGd,
  source,
}: {
  refData: Reference;
  scenario: Scenario;
  rows: SimulationRow[];
  hasGd: boolean;
  source: string;
}) {
  const [selected, setSelected] = useState<string>("media");

  const taxes = resolveTaxes(scenario);
  const tariffs = resolveTariffs(refData, scenario);
  const cls = CONSUMER_CLASSES[taxes.consumerClass];
  const bandeiraInfo = BANDEIRAS[taxes.bandeira];
  const isSocial = taxes.consumerClass === "social";

  const activeRow =
    selected === "media" ? null : rows.find((r) => r.mes === selected) ?? null;

  const sem = activeRow
    ? activeRow.sem
    : averageBreakdown(rows.map((r) => r.sem));
  const com = activeRow
    ? activeRow.com
    : averageBreakdown(rows.map((r) => r.com));

  const avgConsumption = activeRow
    ? activeRow.consumo
    : rows.reduce((acc, r) => acc + r.consumo, 0) / Math.max(1, rows.length);

  // Compara Tarifa Social com a tarifa residencial comum no mesmo consumo
  const standardRefBill = isSocial
    ? estimateMonthlyBillNoSolar(
        refData,
        {
          ...scenario,
          consumerClass: "residencial",
          te: refData.te / 1000,
          tusd: refData.tusd / 1000,
          price: (refData.te + refData.tusd) / 1000,
        },
        avgConsumption,
      ).total
    : null;
  const socialDiscountVsStandard =
    standardRefBill !== null
      ? Math.max(0, Math.round((standardRefBill - sem.total) * 100) / 100)
      : 0;

  const fioLabel = activeRow
    ? `${activeRow.fioPercentual}% do fio`
    : scenario.gd === "I"
      ? "isento · sistema antigo"
      : "60% em 2026 · 75% em 2027";

  const icmsNote =
    taxes.icms === 0
      ? "0%"
      : sem.isentoIcms && (!hasGd || com.isentoIcms)
        ? `isento até ${cls.icmsExemptionKwh} kWh`
        : taxes.icmsGdMode === "tusd_compensada" && hasGd
          ? `${num(taxes.icms, 1)}% · inclui rede solar`
          : taxes.icmsGdMode === "isento_total_gd" && hasGd
            ? `${num(taxes.icms, 1)}% · isento no solar`
            : `${num(taxes.icms, 1)}% · imposto do estado`;

  const cosipNote =
    taxes.cosipMode === "manual"
      ? "valor digitado por você"
      : `taxa da Prefeitura · ${num(taxes.cosipRate, 0)}%`;

  type LineItem = {
    group: "energia" | "tributos" | "encargos";
    label: string;
    detail: string;
    semVal: number;
    comVal: number;
    show: boolean;
  };

  const allLines: LineItem[] = [
    {
      group: "energia",
      label: "Energia que você gastou (TE)",
      detail: isSocial
        ? `paga só acima de 80 kWh · R$ ${num(tariffs.te, 2)}/kWh`
        : `R$ ${num(tariffs.te, 2)}/kWh (exato: R$ ${num(tariffs.te, 5)})`,
      semVal: sem.te,
      comVal: com.te,
      show: true,
    },
    {
      group: "energia",
      label: "Uso dos postes e fios (TUSD)",
      detail: isSocial
        ? `paga só acima de 80 kWh · R$ ${num(tariffs.tusd, 2)}/kWh`
        : `R$ ${num(tariffs.tusd, 2)}/kWh (exato: R$ ${num(tariffs.tusd, 5)})`,
      semVal: sem.tusd,
      comVal: com.tusd,
      show: true,
    },
    {
      group: "energia",
      label: "Taxa da rede solar (Fio B)",
      detail: fioLabel,
      semVal: sem.fioB,
      comVal: com.fioB,
      show: hasGd,
    },
    {
      group: "energia",
      label: "Taxa mínima do padrão",
      detail: `mínimo de ${scenario.floor} kWh (${money(scenario.floor * tariffs.tarifa)})`,
      semVal: sem.complemento,
      comVal: com.complemento,
      show: sem.complemento > 0.005 || com.complemento > 0.005,
    },
    {
      group: "energia",
      label: `Bandeira ${bandeiraInfo.shortLabel}`,
      detail:
        bandeiraInfo.per100Kwh > 0
          ? `+R$ ${num(bandeiraInfo.per100Kwh, 2)} a cada 100 kWh`
          : "sem cobrança extra",
      semVal: sem.bandeira,
      comVal: com.bandeira,
      show: true,
    },
    {
      group: "tributos",
      label: "PIS / PASEP",
      detail: `imposto federal · ${num(taxes.pis, 2)}%`,
      semVal: sem.pis,
      comVal: com.pis,
      show: true,
    },
    {
      group: "tributos",
      label: "COFINS",
      detail: `imposto federal · ${num(taxes.cofins, 2)}%`,
      semVal: sem.cofins,
      comVal: com.cofins,
      show: true,
    },
    {
      group: "tributos",
      label: "ICMS Piauí",
      detail: icmsNote,
      semVal: sem.icms,
      comVal: com.icms,
      show: true,
    },
    {
      group: "encargos",
      label: "Iluminação pública (COSIP)",
      detail: cosipNote,
      semVal: sem.cosip,
      comVal: com.cosip,
      show: true,
    },
    {
      group: "encargos",
      label: "Outros valores fixos",
      detail: "informados por você",
      semVal: sem.extras,
      comVal: com.extras,
      show: sem.extras > 0.005 || com.extras > 0.005,
    },
  ];
  const lines = allLines.filter((x) => x.show);

  const economiaMes = Math.round((sem.total - com.total) * 100) / 100;
  const economiaPct = sem.total > 0 ? (economiaMes / sem.total) * 100 : 0;
  const effectivePerKwh =
    avgConsumption > 0 ? sem.total / avgConsumption : tariffs.tarifa;
  const taxesPlusCosipSem = sem.tributos + sem.cosip;
  const taxesPlusCosipPct =
    sem.total > 0 ? (taxesPlusCosipSem / sem.total) * 100 : 0;
  const cada100 = Math.round(taxesPlusCosipPct);

  const periodLabel = activeRow
    ? `${monthShort(activeRow.mes)}${hasGd ? ` · Fio B ${activeRow.fioPercentual}%` : ""}`
    : "Média mensal (dez/26 a nov/27)";

  const placeShort =
    taxes.consumerClass === "comercial"
      ? "Comércio"
      : isSocial
        ? "Tarifa Social"
        : "Casa / Apto";

  const csvRows = [
    ...lines.map((l) => ({
      ciclo: activeRow ? activeRow.mes : "media-12m",
      classe: cls.shortLabel,
      item: l.label,
      detalhe: l.detail,
      semSolarReais: Math.round(l.semVal * 100) / 100,
      ...(hasGd
        ? {
            comSolarReais: Math.round(l.comVal * 100) / 100,
            diferencaReais: Math.round((l.comVal - l.semVal) * 100) / 100,
          }
        : {
            pesoPct:
              sem.total > 0
                ? Math.round((l.semVal / sem.total) * 1000) / 10
                : 0,
          }),
    })),
    {
      ciclo: activeRow ? activeRow.mes : "media-12m",
      classe: cls.shortLabel,
      item: "TOTAL A PAGAR",
      detalhe: periodLabel,
      semSolarReais: sem.total,
      ...(hasGd
        ? {
            comSolarReais: com.total,
            diferencaReais: Math.round((com.total - sem.total) * 100) / 100,
          }
        : { pesoPct: 100 }),
    },
  ];

  return (
    <Panel
      title="Espelho do seu talão da Equatorial"
      source={`${source} · ${periodLabel}`}
      metric="talao"
      rows={csvRows}
    >
      <div className="bill-mirror-top">
        <span className="bill-mirror-meta">
          {placeShort} · {num(avgConsumption, 0)} kWh/mês · {periodLabel}
        </span>
        {hasGd && (
          <label className="bill-mirror-select" data-skip>
            <span>Ver mês:</span>
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              aria-label="Escolher mês do espelho do talão"
            >
              <option value="media">Média do ano</option>
              {rows.map((r) => (
                <option key={r.mes} value={r.mes}>
                  {monthShort(r.mes)} (Fio B {r.fioPercentual}%)
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {isSocial && sem.kwhGratuitoSocial > 0 && (
        <div className="social-benefit-box">
          <strong>Nova Tarifa Social (CadÚnico):</strong> os primeiros{" "}
          <b>{num(sem.kwhGratuitoSocial, 0)} kWh</b> têm{" "}
          <b>100% de desconto na energia</b> (e isenção de ICMS até 80 kWh no
          Piauí).
          {socialDiscountVsStandard > 0.5 && (
            <>
              {" "}
              Desconto estimado de <b>{money(socialDiscountVsStandard)}/mês</b>{" "}
              em relação à tarifa residencial comum.
            </>
          )}
        </div>
      )}

      <div
        className={`bill-mirror-table${hasGd ? " is-compare" : " is-single"}`}
        role="table"
        aria-label="Demonstrativo linha por linha do talão Equatorial Piauí"
      >
        <div className="bill-mirror-row is-head" role="row">
          <span role="columnheader">O que vem no talão</span>
          <span role="columnheader">{hasGd ? "Sem solar" : "Valor (R$)"}</span>
          {hasGd ? (
            <>
              <span role="columnheader">Com solar</span>
              <span role="columnheader">Diferença</span>
            </>
          ) : (
            <span role="columnheader">Peso na conta</span>
          )}
        </div>

        {lines.map((line, idx) => {
          const prevGroup = idx > 0 ? lines[idx - 1].group : line.group;
          const groupStart = idx > 0 && prevGroup !== line.group;
          const diff = line.comVal - line.semVal;
          const share = sem.total > 0 ? (line.semVal / sem.total) * 100 : 0;
          return (
            <div
              key={line.label}
              className={`bill-mirror-row${groupStart ? " is-group-start" : ""}`}
              role="row"
            >
              <span className="bill-mirror-item" role="cell">
                <b>{line.label}</b>
                <small>{line.detail}</small>
              </span>
              <span className="bill-mirror-num" role="cell">
                {money(line.semVal)}
              </span>
              {hasGd ? (
                <>
                  <span className="bill-mirror-num" role="cell">
                    {money(line.comVal)}
                  </span>
                  <span
                    className={`bill-mirror-num bill-mirror-diff${diff < -0.005 ? " is-save" : diff > 0.005 ? " is-add" : ""}`}
                    role="cell"
                  >
                    {signedMoney(diff)}
                  </span>
                </>
              ) : (
                <span className="bill-mirror-num bill-mirror-pct" role="cell">
                  {num(share, 1)}%
                </span>
              )}
            </div>
          );
        })}

        <div className="bill-mirror-row is-total" role="row">
          <span className="bill-mirror-item" role="cell">
            <b>TOTAL A PAGAR</b>
            <small>
              {hasGd
                ? `Você economiza ${money(economiaMes)} por mês (${num(economiaPct, 1)}%)`
                : `Impostos + iluminação pública: ${money(taxesPlusCosipSem)} (${num(taxesPlusCosipPct, 1)}%)`}
            </small>
          </span>
          <span className="bill-mirror-num" role="cell">
            {money(sem.total)}
          </span>
          {hasGd ? (
            <>
              <span className="bill-mirror-num is-highlight" role="cell">
                {money(com.total)}
              </span>
              <span
                className={`bill-mirror-num bill-mirror-diff${economiaMes > 0.005 ? " is-save" : economiaMes < -0.005 ? " is-add" : ""}`}
                role="cell"
              >
                {signedMoney(com.total - sem.total)}
              </span>
            </>
          ) : (
            <span className="bill-mirror-num" role="cell">
              100,0%
            </span>
          )}
        </div>
      </div>

      <div className="bill-mirror-foot">
        <span>
          A energia pura custa <b>R$ {num(tariffs.tarifa, 2)}/kWh</b> — no total
          do talão, cada kWh sai por <b>R$ {num(effectivePerKwh, 2)}</b>.
        </span>
        {cada100 > 0 && !isSocial && (
          <span>
            De cada <b>R$ 100</b> da conta sem solar, cerca de{" "}
            <b>R$ {cada100}</b> são impostos e iluminação pública.
          </span>
        )}
        {hasGd && com.icmsTusdComp > 0.005 && (
          <span>
            Inclui <b>{money(com.icmsTusdComp)}</b> de ICMS extra sobre a rede
            da energia gerada.
          </span>
        )}
      </div>
      <small>
        Pequenas diferenças de R$ 0,01 a R$ 0,02 na soma acontecem pelo
        arredondamento linha a linha, igual na fatura impressa da Equatorial.
      </small>
    </Panel>
  );
}
