export type Reference = {
  whMesDia: number[];
  fioB: number;
  te: number;
  tusd: number;
};
export type Scenario = {
  demand: number[];
  performance: number;
  selfUse: number;
  price: number;
  cost: number;
  opening: number;
  validity: number;
  floor: number;
  fixed: number;
  gd: "I" | "II";
};
export const periods = Array.from({ length: 12 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 11 + i, 1));
  const year = date.getUTCFullYear(),
    month = date.getUTCMonth();
  return {
    iso: date.toISOString().slice(0, 7),
    year,
    month,
    days: new Date(Date.UTC(year, month + 1, 0)).getUTCDate(),
  };
});
export function yieldByMonth(ref: Reference, performance: number) {
  return periods.map(
    ({ days, month }) =>
      (((days * ref.whMesDia[month]) / 1000) * performance) / 100,
  );
}
const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);
const cents = (v: number) => Math.round(v * 100) / 100;
export function annualTarget(ref: Reference, s: Scenario) {
  return sum(s.demand) / sum(yieldByMonth(ref, s.performance));
}

export function simulate(ref: Reference, s: Scenario, kwp: number) {
  const production = yieldByMonth(ref, s.performance);
  // Um único lote inicial, seguido pelos excedentes mensais em ordem de vencimento.
  const lots = [{ amount: s.opening, expires: s.validity }];
  const minimum = s.floor * s.price;
  const rows = periods.map(({ year, iso }, i) => {
    const consumption = s.demand[i];
    const generated = production[i] * kwp;
    const direct = Math.min(consumption, (generated * s.selfUse) / 100);
    const drawn = consumption - direct;
    const injected = generated - direct;
    const fraction = s.gd === "I" ? 0 : year === 2026 ? 0.6 : 0.75;
    const transport = (ref.fioB / 1000) * fraction;
    const start = sum(lots.map((l) => l.amount));
    let expired = 0;
    while (lots.length && lots[0].expires <= i) expired += lots.shift()!.amount;
    // REN 1000, art. 655-I: consumo líquido mais transporte deve respeitar o piso monetário.
    const limit = Math.min(
      drawn,
      Math.max(0, (drawn * s.price - minimum) / (s.price - transport)),
    );
    const sameCycle = Math.min(injected, limit);
    let used = 0;
    for (const lot of lots) {
      const take = Math.min(lot.amount, Math.max(0, limit - sameCycle - used));
      lot.amount -= take;
      used += take;
    }
    const saved = injected - sameCycle;
    if (saved > 0) lots.push({ amount: saved, expires: i + 60 });
    const compensated = sameCycle + used;
    const wire = compensated * transport;
    const net = (drawn - compensated) * s.price;
    const topup = Math.max(0, minimum - net - wire);
    const before = cents(Math.max(minimum, consumption * s.price) + s.fixed);
    const after = cents(net + wire + topup + s.fixed);
    return {
      mes: iso,
      consumo: consumption,
      geracao: generated,
      direto: direct,
      rede: drawn,
      injetado: injected,
      saldoInicial: start,
      expirado: expired,
      compensadoNoMes: sameCycle,
      usado: used,
      novo: saved,
      saldo: sum(lots.map((l) => l.amount)),
      fioPercentual: fraction * 100,
      fioReais: wire,
      energiaReais: net,
      complementoReais: topup,
      extras: s.fixed,
      semSolar: before,
      comSolar: after,
      economia: cents(before - after),
    };
  });
  return {
    rows,
    kwp,
    annual: sum(rows.map((r) => r.geracao)),
    bill: cents(sum(rows.map((r) => r.comSolar))),
    before: cents(sum(rows.map((r) => r.semSolar))),
    investment: cents(kwp * s.cost),
    balance: rows.at(-1)!.saldo,
  };
}
export function compare(ref: Reference, s: Scenario, kwp: number) {
  const target = annualTarget(ref, s);
  const baseline = simulate(ref, s, 0);
  function evaluate(power: number) {
    const result = simulate(ref, s, power);
    // Créditos preexistentes não podem inflar o retorno do investimento novo.
    const rows = result.rows.map((r, i) => {
      const semSolar = baseline.rows[i].comSolar;
      return { ...r, semSolar, economia: cents(semSolar - r.comSolar) };
    });
    const savings = cents(baseline.bill - result.bill);
    return {
      ...result,
      rows,
      savings,
      years: savings > 0 ? result.investment / savings : null,
    };
  }
  const current = evaluate(kwp);
  // A proposta manual é avaliada separadamente e não redefine a referência.
  const powers = new Set(
    [0.6, 0.7, 0.8, 0.9, 1].map((r) =>
      Math.max(0.01, cents(Math.min(target, 75) * r)),
    ),
  );
  const alternatives = Array.from(powers)
    .sort((a, b) => a - b)
    .map(evaluate);
  const best = Math.max(...alternatives.map((v) => v.savings));
  const suggestion =
    best > 0 ? alternatives.find((v) => v.savings >= best * 0.95) : undefined;
  return { current, suggestion, best, baseline, alternatives };
}
