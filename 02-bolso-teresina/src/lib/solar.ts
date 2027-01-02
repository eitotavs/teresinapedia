export type Reference = {
  whMesDia: number[];
  fioB: number;
  te: number;
  tusd: number;
};

export type ConsumerClass = "residencial" | "social" | "comercial";
export type BandeiraId = "verde" | "amarela" | "vermelha1" | "vermelha2";
export type IcmsGdMode =
  | "isento_compensada"
  | "tusd_compensada"
  | "isento_total_gd";
export type CosipMode = "rede" | "liquido" | "manual";

// Tarifas oficiais Baixa Renda / Tarifa Social — REH ANEEL nº 3.621/2026 (Equatorial PI)
export const SOCIAL_TARIFFS = {
  te: 0.19677, // R$/kWh (196,77 R$/MWh)
  tusd: 0.67594, // R$/kWh (675,94 R$/MWh)
  freeKwhLimit: 80, // Nova Tarifa Social 2025/2026: 100% de desconto nos primeiros 80 kWh/mês
};

export const BANDEIRAS: Record<
  BandeiraId,
  {
    id: BandeiraId;
    label: string;
    shortLabel: string;
    per100Kwh: number;
    perKwh: number;
  }
> = {
  verde: {
    id: "verde",
    label: "Verde (R$ 0,00 / 100 kWh)",
    shortLabel: "Verde",
    per100Kwh: 0,
    perKwh: 0,
  },
  amarela: {
    id: "amarela",
    label: "Amarela (+R$ 1,885 / 100 kWh)",
    shortLabel: "Amarela",
    per100Kwh: 1.885,
    perKwh: 0.01885,
  },
  vermelha1: {
    id: "vermelha1",
    label: "Vermelha P1 (+R$ 4,463 / 100 kWh)",
    shortLabel: "Vermelha P1",
    per100Kwh: 4.463,
    perKwh: 0.04463,
  },
  vermelha2: {
    id: "vermelha2",
    label: "Vermelha P2 (+R$ 7,877 / 100 kWh)",
    shortLabel: "Vermelha P2",
    per100Kwh: 7.877,
    perKwh: 0.07877,
  },
};

export const CONSUMER_CLASSES: Record<
  ConsumerClass,
  {
    id: ConsumerClass;
    label: string;
    shortLabel: string;
    subgroup: "B1" | "B1 Social" | "B3";
    icmsExemptionKwh: number;
    cosipCapKwh: number;
    defaultFloor: 30 | 50 | 100;
    defaultSelfUse: number;
    freeKwhLimit: number;
  }
> = {
  residencial: {
    id: "residencial",
    label: "Casa / Apto (B1)",
    shortLabel: "B1 Residencial",
    subgroup: "B1",
    icmsExemptionKwh: 50,
    cosipCapKwh: 2400,
    defaultFloor: 30,
    defaultSelfUse: 35,
    freeKwhLimit: 0,
  },
  social: {
    id: "social",
    label: "Tarifa Social (CadÚnico)",
    shortLabel: "B1 Tarifa Social",
    subgroup: "B1 Social",
    icmsExemptionKwh: 80, // Decreto PI nº 24.249/2025
    cosipCapKwh: 2400,
    defaultFloor: 30,
    defaultSelfUse: 35,
    freeKwhLimit: SOCIAL_TARIFFS.freeKwhLimit,
  },
  comercial: {
    id: "comercial",
    label: "Comércio / Loja (B3)",
    shortLabel: "B3 Comercial",
    subgroup: "B3",
    icmsExemptionKwh: 0,
    cosipCapKwh: 6000,
    defaultFloor: 100,
    defaultSelfUse: 60,
    freeKwhLimit: 0,
  },
};

// Perfil sazonal típico do B-R-O Bró em Teresina (multiplicadores por mês ISO MM)
export const BRO_BRO_MULTIPLIERS: Record<string, number> = {
  "08": 1.2, // Agosto (+20%)
  "09": 1.35, // Setembro (+35%)
  "10": 1.35, // Outubro (+35%)
  "11": 1.25, // Novembro (+25%)
};

export type TaxConfig = {
  consumerClass: ConsumerClass;
  pis: number; // % efetivo (ex.: 1.29)
  cofins: number; // % efetivo (ex.: 5.98)
  icms: number; // % estadual SEFAZ-PI (ex.: 22.5)
  icmsGdMode: IcmsGdMode;
  bandeira: BandeiraId;
  cosipMode: CosipMode;
  cosipRate: number; // % municipal Teresina (12)
  cosipManual: number; // R$/mês quando cosipMode === "manual"
};

export const DEFAULT_TAXES: TaxConfig = {
  consumerClass: "residencial",
  pis: 1.29,
  cofins: 5.98,
  icms: 22.5,
  icmsGdMode: "isento_compensada",
  bandeira: "verde",
  cosipMode: "rede",
  cosipRate: 12,
  cosipManual: 0,
};

export const ZERO_TAXES: TaxConfig = {
  consumerClass: "residencial",
  pis: 0,
  cofins: 0,
  icms: 0,
  icmsGdMode: "isento_compensada",
  bandeira: "verde",
  cosipMode: "manual",
  cosipRate: 0,
  cosipManual: 0,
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
  // Tarifas discriminadas opcionais (R$/kWh); se omitidas, derivam de price e ref
  te?: number;
  tusd?: number;
  fioB?: number;
  // Parâmetros tributários, bandeira, COSIP e classe do imóvel
  consumerClass?: ConsumerClass;
  pis?: number;
  cofins?: number;
  icms?: number;
  icmsGdMode?: IcmsGdMode;
  bandeira?: BandeiraId;
  cosipMode?: CosipMode;
  cosipRate?: number;
  cosipManual?: number;
};

export type BillBreakdown = {
  kwhFaturado: number;
  kwhGratuitoSocial: number;
  kwhCompensado: number;
  kwhRede: number;
  kwhCosip: number;
  te: number;
  tusd: number;
  fioB: number;
  complemento: number;
  bandeira: number;
  basePura: number;
  basePisCofins: number;
  pis: number;
  cofins: number;
  baseIcms: number;
  icmsBase: number;
  icmsTusdComp: number;
  icms: number;
  isentoIcms: boolean;
  cosip: number;
  extras: number;
  tributos: number;
  total: number;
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

export function resolveTariffs(ref: Reference, s: Scenario) {
  const cls = s.consumerClass ?? DEFAULT_TAXES.consumerClass;
  const refTotal = (ref.te + ref.tusd) / 1000;
  let te: number;
  let tusd: number;
  if (s.te !== undefined && s.tusd !== undefined) {
    te = s.te;
    tusd = s.tusd;
  } else if (cls === "social") {
    te = SOCIAL_TARIFFS.te;
    tusd = SOCIAL_TARIFFS.tusd;
  } else {
    const teShare = refTotal > 0 ? ref.te / (ref.te + ref.tusd) : 0.2114;
    te = s.price * teShare;
    tusd = s.price - te;
  }
  const tarifa = te + tusd;
  const fioB = s.fioB !== undefined ? s.fioB : ref.fioB / 1000;
  return { te, tusd, tarifa, fioB };
}

export function resolveTaxes(s: Scenario): TaxConfig {
  return {
    consumerClass: s.consumerClass ?? DEFAULT_TAXES.consumerClass,
    pis: s.pis ?? DEFAULT_TAXES.pis,
    cofins: s.cofins ?? DEFAULT_TAXES.cofins,
    icms: s.icms ?? DEFAULT_TAXES.icms,
    icmsGdMode: s.icmsGdMode ?? DEFAULT_TAXES.icmsGdMode,
    bandeira: s.bandeira ?? DEFAULT_TAXES.bandeira,
    cosipMode: s.cosipMode ?? DEFAULT_TAXES.cosipMode,
    cosipRate: s.cosipRate ?? DEFAULT_TAXES.cosipRate,
    cosipManual: s.cosipManual ?? DEFAULT_TAXES.cosipManual,
  };
}

/**
 * Calcula parcela mensal e juros de financiamento solar (Sistema Price).
 */
export function computeFinancing(params: {
  investment: number;
  downPayment: number;
  months: number;
  monthlyRatePct: number;
  monthlySavings: number;
}) {
  const principal = Math.max(0, params.investment - Math.max(0, params.downPayment));
  const n = Math.max(1, Math.round(params.months));
  const r = Math.max(0, params.monthlyRatePct) / 100;
  let installment = 0;
  if (principal > 0) {
    if (r === 0) {
      installment = principal / n;
    } else {
      const f = Math.pow(1 + r, n);
      installment = (principal * r * f) / (f - 1);
    }
  }
  const totalPaid = cents(installment * n + Math.max(0, params.downPayment));
  const totalInterest = cents(Math.max(0, totalPaid - params.investment));
  const monthlyNetCashflow = cents(params.monthlySavings - installment);
  const coveragePct =
    installment > 0 ? Math.min(999, (params.monthlySavings / installment) * 100) : 100;
  return {
    principal: cents(principal),
    installment: cents(installment),
    totalPaid,
    totalInterest,
    monthlyNetCashflow,
    coveragePct,
  };
}

/**
 * Calcula todas as linhas do talão Equatorial Piauí (Teresina - B1, B1 Social e B3),
 * aplicando Nova Tarifa Social (80 kWh 100% gratuitos), PIS/COFINS "por dentro"
 * (STF Tema 69), ICMS-PI "por dentro" (isenção ≤ 50 kWh B1 / ≤ 80 kWh Social)
 * e COSIP Teresina por fora.
 */
export function computeBillBreakdown(params: {
  consumption: number;
  drawn: number;
  compensated: number;
  netKwh: number;
  floor: number;
  fixed: number;
  gd: "I" | "II";
  fioUnit: number;
  te: number;
  tusd: number;
  tarifa: number;
  taxes: TaxConfig;
  hasSolarEffect: boolean;
}): BillBreakdown {
  const {
    consumption,
    drawn,
    compensated,
    netKwh,
    floor,
    fixed,
    gd,
    fioUnit,
    te,
    tusd,
    tarifa,
    taxes,
    hasSolarEffect,
  } = params;

  const cls = CONSUMER_CLASSES[taxes.consumerClass];
  const isSocial = taxes.consumerClass === "social";

  // Nova Tarifa Social (2025/2026): primeiros 80 kWh/mês de energia líquida são 100% gratuitos
  const kwhGratuitoSocial = isSocial ? Math.min(netKwh, cls.freeKwhLimit) : 0;
  const billableNetKwh = Math.max(0, netKwh - kwhGratuitoSocial);

  const tePuro = billableNetKwh * te;
  const tusdPuro = billableNetKwh * tusd;
  const fioPuro = compensated * fioUnit;

  // Na Tarifa Social, a gratuidade de até 80 kWh também zera a taxa mínima de disponibilidade
  const pisoPuro = isSocial ? 0 : floor * tarifa;
  const complemento = Math.max(0, pisoPuro - (tePuro + tusdPuro) - fioPuro);

  // Bandeira tarifária incide sobre energia líquida efetivamente cobrada
  const kwhBandeira =
    complemento > 0 && tarifa > 0
      ? billableNetKwh + complemento / tarifa
      : billableNetKwh;
  const bandeiraUnit = BANDEIRAS[taxes.bandeira].perKwh;
  const bandeira = kwhBandeira * bandeiraUnit;

  const basePura = tePuro + tusdPuro + fioPuro + complemento + bandeira;

  // PIS e COFINS "por dentro" (excluído o ICMS da base — STF Tema 69)
  const pisRate = Math.max(0, taxes.pis) / 100;
  const cofinsRate = Math.max(0, taxes.cofins) / 100;
  const pcRate = Math.min(0.95, pisRate + cofinsRate);
  const basePisCofins = pcRate > 0 ? basePura / (1 - pcRate) : basePura;
  const pis = basePisCofins * pisRate;
  const cofins = basePisCofins * cofinsRate;

  // ICMS-PI "por dentro" (PIS/COFINS integram a base do ICMS)
  const icmsRate = Math.min(0.95, Math.max(0, taxes.icms) / 100);
  let isentoIcms = false;
  if (icmsRate === 0) {
    isentoIcms = true;
  } else if (hasSolarEffect && taxes.icmsGdMode === "isento_total_gd") {
    isentoIcms = true;
  } else if (cls.icmsExemptionKwh > 0) {
    const effectiveFloor = isSocial ? 0 : floor;
    if (!hasSolarEffect) {
      isentoIcms = Math.max(consumption, effectiveFloor) <= cls.icmsExemptionKwh;
    } else if (gd === "I") {
      isentoIcms = Math.max(netKwh, effectiveFloor) <= cls.icmsExemptionKwh;
    } else {
      isentoIcms = Math.max(drawn, effectiveFloor) <= cls.icmsExemptionKwh;
    }
  }

  const baseIcms = isentoIcms ? basePisCofins : basePisCofins / (1 - icmsRate);
  const icmsBase = isentoIcms ? 0 : baseIcms * icmsRate;

  // Opcional: cobrança de ICMS sobre parcela da TUSD compensada (Convênio ICMS 16/2015 restritivo)
  let icmsTusdComp = 0;
  if (
    hasSolarEffect &&
    taxes.icmsGdMode === "tusd_compensada" &&
    !isentoIcms &&
    compensated > 0 &&
    icmsRate > 0
  ) {
    const tusdNaoFaturada = Math.max(0, tusd - fioUnit);
    icmsTusdComp =
      compensated * tusdNaoFaturada * (icmsRate / (1 - icmsRate));
  }

  const icms = icmsBase + icmsTusdComp;

  // COSIP Teresina (LC 4.974/2016 art. 310 + LC 5.139/2017): 12% sobre consumo sem tributos,
  // isenção 0-30 kWh, teto 2.400 kWh (B1 / Social) ou 6.000 kWh (B3). Somada "por fora".
  const kwhCosip =
    taxes.cosipMode === "liquido"
      ? complemento > 0 && tarifa > 0
        ? billableNetKwh + complemento / tarifa
        : billableNetKwh
      : drawn;

  let cosip = 0;
  if (taxes.cosipMode === "manual") {
    cosip = Math.max(0, taxes.cosipManual);
  } else if (kwhCosip > 30) {
    cosip =
      (Math.max(0, taxes.cosipRate) / 100) *
      Math.min(kwhCosip, cls.cosipCapKwh) *
      tarifa;
  }

  const tributos = pis + cofins + icms;
  const total = cents(basePura + tributos + cosip + fixed);

  return {
    kwhFaturado: billableNetKwh,
    kwhGratuitoSocial,
    kwhCompensado: compensated,
    kwhRede: drawn,
    kwhCosip,
    te: tePuro,
    tusd: tusdPuro,
    fioB: fioPuro,
    complemento,
    bandeira,
    basePura,
    basePisCofins,
    pis,
    cofins,
    baseIcms,
    icmsBase,
    icmsTusdComp,
    icms,
    isentoIcms,
    cosip,
    extras: fixed,
    tributos,
    total,
  };
}

export function averageBreakdown(items: BillBreakdown[]): BillBreakdown {
  const n = Math.max(1, items.length);
  const avg = (fn: (b: BillBreakdown) => number) =>
    items.reduce((acc, it) => acc + fn(it), 0) / n;
  return {
    kwhFaturado: avg((b) => b.kwhFaturado),
    kwhGratuitoSocial: avg((b) => b.kwhGratuitoSocial),
    kwhCompensado: avg((b) => b.kwhCompensado),
    kwhRede: avg((b) => b.kwhRede),
    kwhCosip: avg((b) => b.kwhCosip),
    te: avg((b) => b.te),
    tusd: avg((b) => b.tusd),
    fioB: avg((b) => b.fioB),
    complemento: avg((b) => b.complemento),
    bandeira: avg((b) => b.bandeira),
    basePura: avg((b) => b.basePura),
    basePisCofins: avg((b) => b.basePisCofins),
    pis: avg((b) => b.pis),
    cofins: avg((b) => b.cofins),
    baseIcms: avg((b) => b.baseIcms),
    icmsBase: avg((b) => b.icmsBase),
    icmsTusdComp: avg((b) => b.icmsTusdComp),
    icms: avg((b) => b.icms),
    isentoIcms: items.every((b) => b.isentoIcms),
    cosip: avg((b) => b.cosip),
    extras: avg((b) => b.extras),
    tributos: avg((b) => b.tributos),
    total: cents(avg((b) => b.total)),
  };
}

export function effectiveTariffWithTaxes(ref: Reference, s: Scenario) {
  const { tarifa } = resolveTariffs(ref, s);
  const taxes = resolveTaxes(s);
  const pc = Math.min(0.95, (taxes.pis + taxes.cofins) / 100);
  const icms = Math.min(0.95, taxes.icms / 100);
  return tarifa / ((1 - pc) * (1 - icms));
}

/**
 * Estima o talão mensal completo (Sem Solar, sem créditos anteriores) para um consumo em kWh.
 */
export function estimateMonthlyBillNoSolar(
  ref: Reference,
  s: Scenario,
  kwh: number,
): BillBreakdown {
  const { te, tusd, tarifa } = resolveTariffs(ref, s);
  const taxes = resolveTaxes(s);
  const c = Math.max(0, kwh);
  return computeBillBreakdown({
    consumption: c,
    drawn: c,
    compensated: 0,
    netKwh: c,
    floor: s.floor,
    fixed: s.fixed,
    gd: s.gd,
    fioUnit: 0,
    te,
    tusd,
    tarifa,
    taxes,
    hasSolarEffect: false,
  });
}

/**
 * Inverte o valor do talão real em R$ (com tributos, bandeira e COSIP) para o consumo equivalente em kWh.
 */
export function estimateKwhFromBill(
  ref: Reference,
  s: Scenario,
  billReais: number,
): number {
  const target = Math.max(0, billReais);
  if (estimateMonthlyBillNoSolar(ref, s, 1).total >= target) return 1;
  let lo = 1;
  let hi = 100000;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    if (estimateMonthlyBillNoSolar(ref, s, mid).total < target) lo = mid;
    else hi = mid;
  }
  return Math.max(1, Math.round((lo + hi) / 2));
}

export type SimulationRow = {
  mes: string;
  consumo: number;
  geracao: number;
  direto: number;
  rede: number;
  injetado: number;
  saldoInicial: number;
  expirado: number;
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
  sem: BillBreakdown;
  com: BillBreakdown;
};

export function simulate(ref: Reference, s: Scenario, kwp: number) {
  const production = yieldByMonth(ref, s.performance);
  const { te, tusd, tarifa, fioB } = resolveTariffs(ref, s);
  const taxes = resolveTaxes(s);
  const isSocial = taxes.consumerClass === "social";
  // Um único lote inicial, seguido pelos excedentes mensais em ordem de vencimento.
  const lots = [{ amount: s.opening, expires: s.validity }];
  const minimum = isSocial ? 0 : s.floor * tarifa;

  const rows: SimulationRow[] = periods.map(({ year, iso }, i) => {
    const consumption = s.demand[i];
    const generated = production[i] * kwp;
    const direct = Math.min(consumption, (generated * s.selfUse) / 100);
    const drawn = consumption - direct;
    const injected = generated - direct;
    const fraction = s.gd === "I" ? 0 : year === 2026 ? 0.6 : 0.75;
    const transport = fioB * fraction;
    const start = sum(lots.map((l) => l.amount));
    let expired = 0;
    while (lots.length && lots[0].expires <= i) expired += lots.shift()!.amount;

    // REN 1000, art. 655-I: consumo líquido mais transporte deve respeitar o piso monetário.
    const limit =
      tarifa > transport
        ? Math.min(
            drawn,
            Math.max(0, (drawn * tarifa - minimum) / (tarifa - transport)),
          )
        : 0;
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
    const netKwh = drawn - compensated;

    const sem = computeBillBreakdown({
      consumption,
      drawn: consumption,
      compensated: 0,
      netKwh: consumption,
      floor: s.floor,
      fixed: s.fixed,
      gd: s.gd,
      fioUnit: 0,
      te,
      tusd,
      tarifa,
      taxes,
      hasSolarEffect: false,
    });

    const com = computeBillBreakdown({
      consumption,
      drawn,
      compensated,
      netKwh,
      floor: s.floor,
      fixed: s.fixed,
      gd: s.gd,
      fioUnit: transport,
      te,
      tusd,
      tarifa,
      taxes,
      hasSolarEffect: kwp > 0 || compensated > 0,
    });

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
      fioReais: com.fioB,
      energiaReais: com.te + com.tusd,
      complementoReais: com.complemento,
      bandeiraReais: com.bandeira,
      pisReais: com.pis,
      cofinsReais: com.cofins,
      icmsReais: com.icms,
      tributosReais: com.tributos,
      cosipReais: com.cosip,
      extras: com.extras,
      semSolar: sem.total,
      comSolar: com.total,
      economia: cents(sem.total - com.total),
      sem,
      com,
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
      const semBreakdown = baseline.rows[i].com;
      const semSolar = semBreakdown.total;
      return {
        ...r,
        sem: semBreakdown,
        semSolar,
        economia: cents(semSolar - r.comSolar),
      };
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
