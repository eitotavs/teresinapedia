import { test } from "node:test";
import assert from "node:assert/strict";
import { avg, changes, stats, label, neighborhood } from "../src/lib/model.ts";
import { csv } from "../src/lib/export.ts";
import weeks from "../public/data/gasolina.json" with { type: "json" };
import flights from "../public/data/voos.json" with { type: "json" };
import {
  DEFAULT_TAXES,
  SOCIAL_TARIFFS,
  ZERO_TAXES,
  annualTarget,
  compare,
  computeFinancing,
  estimateKwhFromBill,
  estimateMonthlyBillNoSolar,
  simulate,
} from "../src/lib/solar.ts";
import reference from "../public/data/solar.json" with { type: "json" };

test("ANP mantém as lacunas e só compara o mesmo CNPJ", () => {
  assert.equal(avg([]), null);
  const a = {
    postos: [
      { cnpj: "A", preco: 5.9 },
      { cnpj: "B", preco: 5.8 },
    ],
  };
  const b = {
    postos: [
      { cnpj: "C", preco: 6 },
      { cnpj: "A", preco: 5.91 },
    ],
  };
  assert.deepEqual(
    changes(b, a).map((p) => p.centavos),
    [1],
  );
  assert.deepEqual(changes(a), []);
  assert.equal(neighborhood("SAO CRISTOVAO"), neighborhood("SÃO CRISTÓVÃO"));
  assert.equal(label("SABBÁ"), "Sabbá");
});

test("VRA separa antecipações, limites, ausentes e cancelados", () => {
  const rows = [-3, 15, 16, 30, 31, null].map((minutos) => ({
    minutos,
    situacao: "REALIZADO",
  }));
  assert.deepEqual(
    stats([...rows, { situacao: "CANCELADO" }, { situacao: "NÃO INFORMADO" }]),
    {
      previstos: 8,
      avaliados: 6,
      medidos: 5,
      pontuais: 2,
      atrasos: 1,
      cancelados: 1,
      risco: 2 / 6,
    },
  );
  assert.equal(stats([]).risco, null);
});

const october = flights.filter(
  (f) => f.sentido === "Partida" && f.prevista.startsWith("2026-10"),
);

const pureScenario = {
  ...ZERO_TAXES,
  demand: Array(12).fill(300),
  performance: 80,
  selfUse: 35,
  price: 1.00533,
  cost: 4000,
  opening: 0,
  validity: 12,
  floor: 30,
  fixed: 0,
  gd: "II",
};

const teresinaB1Scenario = {
  ...DEFAULT_TAXES,
  demand: Array(12).fill(380),
  performance: 80,
  selfUse: 35,
  price: 1.00533,
  cost: 4000,
  opening: 0,
  validity: 12,
  floor: 30,
  fixed: 0,
  gd: "II",
};

test("ANAC inclui chegadas na virada e separa cancelamentos por sentido", () => {
  const arrivals = flights.filter((f) => f.sentido === "Chegada");
  assert.equal(arrivals.length, 4235);
  assert.equal(
    arrivals.filter(
      (r) => r.prevista === "2025-11-01 02:45:00" && r.voo === "4378",
    ).length,
    1,
  );
  assert.equal(stats(arrivals).atrasos, 332);
  assert.equal(stats(arrivals).cancelados, 29);
  assert.equal(
    stats(flights.filter((f) => f.sentido === "Partida")).atrasos,
    229,
  );
});

test("produção mensal, Fio B e conservação dos saldos (tarifa pura)", () => {
  const target = annualTarget(reference, pureScenario);
  const result = simulate(reference, pureScenario, target);
  assert(Math.abs(result.annual - 3600) < 1e-6);
  assert.equal(result.rows[0].fioPercentual, 60);
  assert.equal(result.rows[1].fioPercentual, 75);
  for (const r of result.rows) {
    assert(Math.abs(r.direto + r.rede - r.consumo) < 1e-8);
    assert(Math.abs(r.injetado + r.direto - r.geracao) < 1e-8);
    assert(
      Math.abs(r.saldoInicial + r.novo - r.usado - r.expirado - r.saldo) < 1e-8,
    );
    assert(r.comSolar >= 30.16);
    assert(
      Math.abs(
        r.fioReais -
          ((((r.compensadoNoMes + r.usado) * reference.fioB) / 1000) *
            r.fioPercentual) /
            100,
      ) < 1e-6,
    );
  }
});

test("GD I, disponibilidade trifásica, crédito inicial e expiração (tarifa pura)", () => {
  const s = {
    ...pureScenario,
    gd: "I",
    opening: 300,
    validity: 1,
    fixed: 20,
    floor: 100,
    price: 1,
  };
  const [a, b] = simulate(reference, s, 0).rows;
  assert.equal(a.usado, 200);
  assert.equal(a.comSolar, 120);
  assert.equal(a.fioReais, 0);
  assert.equal(b.expirado, 100);
  assert.equal(b.comSolar, 320);
});

test("o excedente vai para o próximo mês e a cobrança respeita o piso monetário", () => {
  const ref = { ...reference, whMesDia: Array(12).fill(1000), fioB: 500 };
  const [a, b] = simulate(
    ref,
    {
      ...pureScenario,
      price: 1,
      performance: 100,
      demand: [50, 500, ...Array(10).fill(300)],
      selfUse: 0,
    },
    4,
  ).rows;
  assert.equal(a.comSolar, 30);
  assert(Math.abs(a.compensadoNoMes - 20 / 0.7) < 1e-6);
  assert.equal(b.usado, a.novo);
  assert.equal(b.saldo, 0);
});

test("talão real Equatorial PI B1 (380 kWh, dez/2026) — Sem Solar vs. Com Solar", () => {
  const target = annualTarget(reference, teresinaB1Scenario);
  const { current } = compare(reference, teresinaB1Scenario, target);
  const dez = current.rows[0];
  assert.equal(dez.semSolar, 577.43);
  assert.equal(dez.comSolar, 135.14);
  assert.equal(dez.economia, 442.29);
  assert.equal(Math.round(dez.sem.te * 100) / 100, 80.77);
  assert.equal(Math.round(dez.sem.tusd * 100) / 100, 301.26);
  assert.equal(Math.round(dez.sem.pis * 100) / 100, 5.31);
  assert.equal(Math.round(dez.sem.cofins * 100) / 100, 24.64);
  assert.equal(Math.round(dez.sem.icms * 100) / 100, 119.61);
  assert.equal(Math.round(dez.sem.cosip * 100) / 100, 45.84);

  // Modo Convênio 16/2015 restritivo (ICMS sobre TUSD compensada)
  const tusdMode = compare(
    reference,
    { ...teresinaB1Scenario, icmsGdMode: "tusd_compensada" },
    target,
  ).current.rows[0];
  assert.equal(tusdMode.comSolar, 170.55);

  // GD I (direito adquirido, piso 30 kWh isento de ICMS em B1; trifásico 100 kWh tributado)
  const gd1 = compare(
    reference,
    { ...teresinaB1Scenario, gd: "I" },
    target,
  ).current.rows[0];
  assert.equal(gd1.com.isentoIcms, true);
  assert.equal(gd1.comSolar, 62.47);

  const gd1Trifasico = compare(
    reference,
    { ...teresinaB1Scenario, gd: "I", floor: 100 },
    target,
  ).current.rows[0];
  assert.equal(gd1Trifasico.com.isentoIcms, false);
  assert(gd1Trifasico.com.icms > 30);

  // Bandeira Vermelha Patamar 1
  const red1 = compare(
    reference,
    { ...teresinaB1Scenario, bandeira: "vermelha1" },
    target,
  ).current.rows[0];
  assert.equal(red1.semSolar, 601.02);
  assert.equal(red1.comSolar, 135.36);
});

test("regras B1 vs. B3 (isenção ICMS 50 kWh e teto COSIP 2.400 vs. 6.000 kWh)", () => {
  // 50 kWh: isento de ICMS em B1, tributado em B3
  const b1Low = estimateMonthlyBillNoSolar(reference, teresinaB1Scenario, 50);
  const b3Low = estimateMonthlyBillNoSolar(
    reference,
    { ...teresinaB1Scenario, consumerClass: "comercial" },
    50,
  );
  assert.equal(b1Low.icms, 0);
  assert.equal(b1Low.isentoIcms, true);
  assert(b3Low.icms > 15);
  assert.equal(b3Low.isentoIcms, false);

  // 30 kWh: isento de COSIP em ambas as classes
  assert.equal(
    estimateMonthlyBillNoSolar(reference, teresinaB1Scenario, 30).cosip,
    0,
  );

  // B1 Residencial trifásico (piso 100 kWh) consumindo 20 kWh: faturado em 100 kWh -> NÃO isento de ICMS
  const b1TriLow = estimateMonthlyBillNoSolar(
    reference,
    { ...teresinaB1Scenario, floor: 100 },
    20,
  );
  assert.equal(b1TriLow.isentoIcms, false);
  assert.equal(b1TriLow.total, 139.89);

  // 4.000 kWh: COSIP limitada a 2.400 kWh em B1 e sem corte até 6.000 kWh em B3
  const b1High = estimateMonthlyBillNoSolar(reference, teresinaB1Scenario, 4000);
  const b3High = estimateMonthlyBillNoSolar(
    reference,
    { ...teresinaB1Scenario, consumerClass: "comercial" },
    4000,
  );
  assert.equal(
    Math.round(b1High.cosip * 100) / 100,
    Math.round(0.12 * 2400 * 1.00533 * 100) / 100,
  );
  assert.equal(
    Math.round(b3High.cosip * 100) / 100,
    Math.round(0.12 * 4000 * 1.00533 * 100) / 100,
  );

  // Exemplo Comércio B3 (1.500 kWh, trifásico, 60% autoconsumo, dez/26)
  const b3Scenario = {
    ...teresinaB1Scenario,
    consumerClass: "comercial",
    demand: Array(12).fill(1500),
    floor: 100,
    selfUse: 60,
  };
  const b3Target = annualTarget(reference, b3Scenario);
  const b3Dez = compare(reference, b3Scenario, b3Target).current.rows[0];
  assert.equal(b3Dez.semSolar, 2279.31);
  assert.equal(b3Dez.comSolar, 336.42);
});

test("inversão do slider (R$ do talão real -> kWh) bate exatamente", () => {
  for (const kwh of [200, 380, 650, 1500, 3500]) {
    const bill = estimateMonthlyBillNoSolar(
      reference,
      teresinaB1Scenario,
      kwh,
    ).total;
    assert.equal(estimateKwhFromBill(reference, teresinaB1Scenario, bill), kwh);
  }
});

test("Nova Tarifa Social (CadÚnico): 80 kWh grátis + isenção ICMS até 80 kWh", () => {
  const socialScenario = {
    ...teresinaB1Scenario,
    consumerClass: "social",
    te: SOCIAL_TARIFFS.te,
    tusd: SOCIAL_TARIFFS.tusd,
    price: SOCIAL_TARIFFS.te + SOCIAL_TARIFFS.tusd,
  };
  // 75 kWh: energia 100% gratuita, ICMS isento, paga apenas COSIP (> 30 kWh)
  const b75 = estimateMonthlyBillNoSolar(reference, socialScenario, 75);
  assert.equal(b75.kwhGratuitoSocial, 75);
  assert.equal(b75.te, 0);
  assert.equal(b75.tusd, 0);
  assert.equal(b75.icms, 0);
  assert.equal(b75.isentoIcms, true);
  assert(b75.cosip > 0);
  assert.equal(b75.total, Math.round(b75.cosip * 100) / 100);

  // 25 kWh: tudo zerado (energia grátis, ICMS isento, COSIP isenta <= 30 kWh)
  const b25 = estimateMonthlyBillNoSolar(reference, socialScenario, 25);
  assert.equal(b25.total, 0);

  // 150 kWh: paga somente 70 kWh excedentes na tarifa Baixa Renda + tributos + COSIP
  const b150 = estimateMonthlyBillNoSolar(reference, socialScenario, 150);
  const b150Comum = estimateMonthlyBillNoSolar(reference, teresinaB1Scenario, 150);
  assert.equal(b150.kwhGratuitoSocial, 80);
  assert.equal(b150.kwhFaturado, 70);
  assert.equal(b150.isentoIcms, false);
  assert(b150.total < b150Comum.total * 0.6);
});

test("financiamento solar (Tabela Price) calcula parcela e saldo no bolso", () => {
  const fin = computeFinancing({
    investment: 11186.71,
    downPayment: 0,
    months: 60,
    monthlyRatePct: 1.49,
    monthlySavings: 408.89,
  });
  assert(fin.installment > 280 && fin.installment < 286);
  assert(fin.monthlyNetCashflow > 120);
  assert(fin.totalInterest > 5000);

  // Sem juros (0% a.m.)
  const zero = computeFinancing({
    investment: 12000,
    downPayment: 2000,
    months: 20,
    monthlyRatePct: 0,
    monthlySavings: 500,
  });
  assert.equal(zero.installment, 500);
  assert.equal(zero.totalInterest, 0);
  assert.equal(zero.monthlyNetCashflow, 0);
});

test("comparação não credita ao sistema a economia de saldo anterior", () => {
  const s = { ...teresinaB1Scenario, opening: 100, validity: 2 };
  const { suggestion, best, alternatives, current } = compare(reference, s, 2);
  assert.equal(
    suggestion,
    alternatives.find((r) => r.savings >= best * 0.95),
  );
  assert(
    Math.abs(
      current.rows.reduce((n, r) => n + r.economia, 0) - current.savings,
    ) < 1e-8,
  );
  const low = compare(reference, { ...s, demand: Array(12).fill(20) }, 1);
  assert.equal(low.suggestion, undefined);
  assert.equal(low.current.years, null);
  assert.equal(compare(reference, s, 6).suggestion.kwp, suggestion.kwp);
  assert.equal(compare(reference, s, 0.1).suggestion.kwp, suggestion.kwp);
});

test("CSV inclui BOM, delimitação e proteção contra fórmulas", () => {
  assert.equal(
    csv([{ nome: '=x;"', preco: 6.5 }]),
    '\uFEFFnome;preco\r\n"\'=x;""";6,5',
  );
});

test("recorte de controle dos boletins", () => {
  assert.equal(weeks.at(-1).postos[0].preco, 6.37);
  assert.equal(avg(weeks.at(-1).postos).toFixed(2), "6.56");
  assert.equal(stats(october).cancelados, 7);
  assert.equal(stats(october).atrasos, 24);
  assert.equal(stats(october).avaliados, 386);
});
