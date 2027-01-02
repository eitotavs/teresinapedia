import type {
  ApagoesDataset,
  BairroOnibus,
  ConjuntoEletrico,
  ConjuntoSerieAnual,
  OnibusDataset,
  ParadaOsm,
} from "./types";

/** Formatação numérica brasileira com proteção contra null/NaN */
export function fmtNum(value: number | null | undefined, digits = 2): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtInt(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString("pt-BR");
}

export function fmtPct(value: number | null | undefined, digits = 1): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return `${fmtNum(value, digits)}%`;
}

export function fmtHours(value: number | null | undefined, digits = 2): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return `${fmtNum(value, digits)} h`;
}

export function fmtBRL(value: number | null | undefined, compact = false): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  if (compact && Math.abs(value) >= 1_000_000) {
    return `R$ ${fmtNum(value / 1_000_000, 2)} mi`;
  }
  if (compact && Math.abs(value) >= 1_000) {
    return `R$ ${fmtNum(value / 1_000, 1)} mil`;
  }
  return `R$ ${fmtNum(value, 2)}`;
}

export function fmtDateBR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = iso.slice(0, 10);
  const parts = d.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function fmtYmBR(ym: string | null | undefined): string {
  if (!ym || !ym.includes("-")) return "—";
  const [y, m] = ym.split("-");
  const meses = [
    "jan",
    "fev",
    "mar",
    "abr",
    "mai",
    "jun",
    "jul",
    "ago",
    "set",
    "out",
    "nov",
    "dez",
  ];
  const idx = Number(m) - 1;
  return idx >= 0 && idx < 12 ? `${meses[idx]}/${y}` : ym;
}

/** Pluralização correta em pt-BR (n=0, n=1, n>1) */
export function pluralize(
  count: number,
  singular: string,
  plural: string,
  includeNumber = true,
): string {
  const n = Math.max(0, Math.round(count));
  const word = n === 1 ? singular : plural;
  return includeNumber ? `${fmtInt(n)} ${word}` : word;
}

export function normalizeText(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

/* ============================================================================
 * 3.1 — Lógica do Mapa dos Apagões (ANEEL · Equatorial Piauí)
 * ========================================================================== */

export type EscopoConjunto = "exclusivo_teresina" | "todos" | "compartilhado";

export interface ConjuntoSnapshot {
  conjunto: ConjuntoEletrico;
  serie: ConjuntoSerieAnual;
}

/**
 * Injeção controlada de entidade de stress (`?stress=1`, princípios break-ui):
 * testa truncamento, nomes longos reais plausíveis, n=1, campo null e valores altos
 * sem alterar os dados oficiais quando desativado.
 */
export function buildStressConjunto(ano: number): ConjuntoEletrico {
  return {
    id: "99999",
    slug: "99999-stress-subestacao-experimental",
    nome: "Subestação Experimental Integrada Santa Bárbara do Poti & Loteamento Industrial Norte (Teste UI)",
    nome_oficial: "STRESS TESTE UI",
    escopo: "exclusivo_teresina",
    municipios: ["Teresina"],
    regiao_referencia:
      "Registro sintético de validação de layout (?stress=1) · nome longo, 1 UC, limite ausente",
    ativo_atual: true,
    anos: [ano],
    limites_ciclo: {},
    isStressSynthetic: true,
    serie_anual: [
      {
        ano,
        meses_apurados: 1,
        completo: false,
        dec: 142.87,
        fec: 38.5,
        limite_dec: null,
        limite_fec: null,
        limite_dec_proporcional: null,
        limite_fec_proporcional: null,
        violou_dec: false,
        violou_fec: false,
        razao_dec_limite: null,
        razao_fec_limite: null,
        ucs_media: 1,
        dec_programada: 12.1,
        dec_nao_programada: 120.4,
        dec_dia_critico: 10.37,
        compensacao_rs: 1234567.89,
        compensacao_ucs: 1,
        mensal: [
          {
            mes: 1,
            dec: 142.87,
            fec: 38.5,
            ucs: 1,
            dec_programada: 12.1,
            dec_nao_programada: 120.4,
            dec_dia_critico: 10.37,
            comp_rs: 1234567.89,
            comp_ucs: 1,
          },
        ],
      },
    ],
  };
}

export function filterConjuntos(
  data: ApagoesDataset,
  opts: {
    ano: number;
    escopo: EscopoConjunto;
    busca: string;
    somenteViolacao: boolean;
    stress?: boolean;
  },
): ConjuntoSnapshot[] {
  const baseList = opts.stress
    ? [buildStressConjunto(opts.ano), ...data.conjuntos]
    : data.conjuntos;
  const q = normalizeText(opts.busca);

  const out: ConjuntoSnapshot[] = [];
  for (const conjunto of baseList) {
    if (opts.escopo === "exclusivo_teresina" && conjunto.escopo !== "exclusivo_teresina") {
      continue;
    }
    if (opts.escopo === "compartilhado" && conjunto.escopo !== "compartilhado") {
      continue;
    }
    const serie = conjunto.serie_anual.find((s) => s.ano === opts.ano);
    if (!serie) continue;
    if (opts.somenteViolacao && !serie.violou_dec && !serie.violou_fec) {
      continue;
    }
    if (q) {
      const hay = normalizeText(
        `${conjunto.nome} ${conjunto.regiao_referencia} ${conjunto.municipios.join(" ")} ${conjunto.id}`,
      );
      if (!hay.includes(q)) continue;
    }
    out.push({ conjunto, serie });
  }

  out.sort((a, b) => b.serie.dec - a.serie.dec || a.conjunto.nome.localeCompare(b.conjunto.nome, "pt-BR"));
  return out;
}

export function summarizeConjuntos(items: ConjuntoSnapshot[]) {
  const realItems = items.filter((i) => !i.conjunto.isStressSynthetic);
  const pool = realItems.length ? realItems : items;
  const totalUcs = pool.reduce((acc, i) => acc + i.serie.ucs_media, 0);

  const wAvg = (pick: (s: ConjuntoSerieAnual) => number | null): number | null => {
    let num = 0;
    let den = 0;
    for (const item of pool) {
      const v = pick(item.serie);
      if (typeof v === "number" && Number.isFinite(v) && item.serie.ucs_media > 0) {
        num += v * item.serie.ucs_media;
        den += item.serie.ucs_media;
      }
    }
    return den > 0 ? Number((num / den).toFixed(2)) : null;
  };

  return {
    count: items.length,
    totalUcs,
    decMedio: wAvg((s) => s.dec),
    fecMedio: wAvg((s) => s.fec),
    limiteDecMedio: wAvg((s) => s.limite_dec),
    limiteFecMedio: wAvg((s) => s.limite_fec),
    violouDec: items.filter((i) => i.serie.violou_dec).length,
    violouFec: items.filter((i) => i.serie.violou_fec).length,
    compensacaoDisponivel: pool.some((i) => i.serie.compensacao_rs !== null),
    compensacaoRs: pool.some((i) => i.serie.compensacao_rs !== null)
      ? Number(
          pool
            .reduce((acc, i) => acc + (i.serie.compensacao_rs ?? 0), 0)
            .toFixed(2),
        )
      : null,
    compensacaoUcs: pool.some((i) => i.serie.compensacao_ucs !== null)
      ? pool.reduce((acc, i) => acc + (i.serie.compensacao_ucs ?? 0), 0)
      : null,
    mesesApurados: pool.reduce((m, i) => Math.max(m, i.serie.meses_apurados), 0),
  };
}

export function findConjuntoByFicha(
  data: ApagoesDataset,
  ficha: string,
  ano: number,
  stress = false,
): ConjuntoEletrico | null {
  if (!ficha) return null;
  if (stress && (ficha === "99999" || ficha === "99999-stress-subestacao-experimental")) {
    return buildStressConjunto(ano);
  }
  return (
    data.conjuntos.find((c) => c.id === ficha || c.slug === ficha) ?? null
  );
}

/* ============================================================================
 * 3.2 — Lógica de Cadê o Ônibus? & Esperar Ônibus no Sol
 * ========================================================================== */

export type OnibusMapMetric =
  | "indice_espera_sol"
  | "densidade_paradas_km2"
  | "ponto_onibus_pct"
  | "temp_superficie_c"
  | "calcada_livre_pct"
  | "rampa_pct";

export function buildStressBairro(): BairroOnibus {
  return {
    id: "2211001999",
    nome: "Conjunto Habitacional São Francisco das Chagas do Loteamento Sul (Teste UI)",
    zona: "Sul",
    area_km2: 0.42,
    populacao: 1,
    domicilios: 1,
    domicilios_entorno: 1,
    ponto_onibus_pct: 0,
    ponto_onibus_abs: 0,
    arborizacao_pct: null,
    arborizacao_5plus_pct: null,
    calcada_pct: null,
    calcada_livre_pct: 4.2,
    rampa_pct: 1.5,
    iluminacao_pct: 100,
    pct_idosos_60plus: 19.4,
    temp_superficie_c: 53.4,
    temp_superficie_p90_c: 55.2,
    delta_ilha_calor_c: 7.5,
    paradas_osm: 1,
    terminais_osm: 0,
    densidade_paradas_km2: 2.38,
    paradas_por_10k_hab: 10000,
    abrigo_sim: 0,
    abrigo_nao: 1,
    abrigo_nao_informado: 0,
    sem_abrigo_registrado_pct: 100,
    sem_abrigo_avaliado_pct: 100,
    banco_sim: 0,
    iluminacao_sim: 0,
    elegivel_ranking: true,
    indice_espera_sol: 96.4,
    faixa_exposicao: "Crítica",
    isStressSynthetic: true,
  };
}

export function filterBairrosOnibus(
  data: OnibusDataset,
  opts: {
    zona: string;
    busca: string;
    faixa: string;
    apenasSemParadaOsm: boolean;
    ordenarPor: OnibusMapMetric;
    stress?: boolean;
  },
): BairroOnibus[] {
  const baseList = opts.stress
    ? [buildStressBairro(), ...data.bairros]
    : data.bairros;
  const q = normalizeText(opts.busca);

  const filtered = baseList.filter((b) => {
    if (opts.zona && b.zona !== opts.zona) return false;
    if (opts.faixa && b.faixa_exposicao !== opts.faixa) return false;
    if (opts.apenasSemParadaOsm && b.paradas_osm > 0) return false;
    if (q) {
      const hay = normalizeText(`${b.nome} ${b.zona} ${b.id}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (opts.ordenarPor === "densidade_paradas_km2") {
      return a.densidade_paradas_km2 - b.densidade_paradas_km2 || b.populacao - a.populacao;
    }
    if (opts.ordenarPor === "ponto_onibus_pct") {
      const va = a.ponto_onibus_pct ?? 999;
      const vb = b.ponto_onibus_pct ?? 999;
      return va - vb || b.populacao - a.populacao;
    }
    if (opts.ordenarPor === "calcada_livre_pct") {
      const va = a.calcada_livre_pct ?? 999;
      const vb = b.calcada_livre_pct ?? 999;
      return va - vb || b.populacao - a.populacao;
    }
    if (opts.ordenarPor === "rampa_pct") {
      const va = a.rampa_pct ?? 999;
      const vb = b.rampa_pct ?? 999;
      return va - vb || b.populacao - a.populacao;
    }
    if (opts.ordenarPor === "temp_superficie_c") {
      const va = a.temp_superficie_c ?? -999;
      const vb = b.temp_superficie_c ?? -999;
      return vb - va || a.nome.localeCompare(b.nome, "pt-BR");
    }
    const va = a.indice_espera_sol ?? -1;
    const vb = b.indice_espera_sol ?? -1;
    return vb - va || a.nome.localeCompare(b.nome, "pt-BR");
  });

  return filtered;
}

export function findBairroByFicha(
  data: OnibusDataset,
  ficha: string,
  stress = false,
): BairroOnibus | null {
  if (!ficha) return null;
  if (stress && ficha === "2211001999") return buildStressBairro();
  return (
    data.bairros.find(
      (b) => b.id === ficha || normalizeText(b.nome) === normalizeText(ficha),
    ) ?? null
  );
}

/* ============================================================================
 * Helpers puros — Pacote 1 (geolocalização, OSM, REN 1000/2021, percentis)
 * ========================================================================== */

/** Distância em linha reta (metros) entre duas coordenadas WGS84 (Haversine). */
export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Verifica se uma coordenada está dentro da área urbana aproximada de Teresina. */
export function isInsideTeresinaBounds(lat: number, lon: number): boolean {
  return lat >= -5.26 && lat <= -4.92 && lon >= -42.9 && lon <= -42.65;
}

function normalizeTerminalKey(raw: string): string {
  return normalizeText(raw)
    .replace(/\bde integracao\b/g, " ")
    .replace(/\bterminal\b/g, " ")
    .replace(/\bdo\b|\bda\b|\bdos\b|\bdas\b|\bde\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Filtra terminais OSM com nome preenchido e remove duplicatas node+way
 * próximas (<150 m) ou com nome equivalente dentro do mesmo bairro.
 */
export function dedupeNamedTerminals(terminais: ParadaOsm[]): ParadaOsm[] {
  const named = terminais
    .filter((t) => Boolean(t.nome && t.nome.trim()))
    .sort((a, b) => {
      // Prefere `way` (polígono real da estação) ou nome mais descritivo
      const aw = a.id.startsWith("w") ? 0 : 1;
      const bw = b.id.startsWith("w") ? 0 : 1;
      return aw - bw || (b.nome?.length ?? 0) - (a.nome?.length ?? 0);
    });

  const kept: ParadaOsm[] = [];
  for (const item of named) {
    const key = normalizeTerminalKey(item.nome ?? "");
    const duplicate = kept.some((existing) => {
      if (existing.bairro_id !== item.bairro_id) return false;
      const dist = haversineMeters(existing.lat, existing.lon, item.lat, item.lon);
      if (dist < 150) return true;
      return key.length > 0 && key === normalizeTerminalKey(existing.nome ?? "");
    });
    if (!duplicate) kept.push(item);
  }
  return kept.sort((a, b) =>
    (a.nome ?? "").localeCompare(b.nome ?? "", "pt-BR"),
  );
}

export interface NearestStopResult extends ParadaOsm {
  distanceM: number;
  walkMinutes: number;
}

/** Retorna as N paradas/terminais OSM mais próximos em linha reta. */
export function findNearestStops(
  lat: number,
  lon: number,
  paradas: ParadaOsm[],
  terminais: ParadaOsm[],
  limit = 5,
): NearestStopResult[] {
  const pool = [...paradas, ...dedupeNamedTerminals(terminais)];
  return pool
    .map((p) => {
      const distanceM = Math.round(haversineMeters(lat, lon, p.lat, p.lon));
      return {
        ...p,
        distanceM,
        walkMinutes: Math.max(1, Math.round(distanceM / 75)),
      };
    })
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, Math.max(1, limit));
}

/** Converte ID interno OSM ("n590494998" / "w489997236") para link compatível com celular. */
export function osmFeatureUrl(id: string): string {
  if (!id || id.length < 2) return "https://www.openstreetmap.org/";
  const prefix = id[0];
  const numeric = id.slice(1);
  if (!/^\d+$/.test(numeric)) return "https://www.openstreetmap.org/";
  if (prefix === "n") return `https://www.openstreetmap.org/node/${numeric}`;
  if (prefix === "w") return `https://www.openstreetmap.org/way/${numeric}`;
  return "https://www.openstreetmap.org/";
}

/**
 * Média real paga por fatura compensada (`comp_rs / comp_ucs`) excluindo o
 * outlier conhecido da base ANEEL em 2024-02 (onde `comp_ucs` veio quase igual a `comp_rs`).
 */
export function computeSafeAvgCompPerUc(serie: ConjuntoSerieAnual): {
  avgRs: number;
  totalRs: number;
  totalUcs: number;
  excludedOutlier: boolean;
} | null {
  let totalRs = 0;
  let totalUcs = 0;
  let excludedOutlier = false;

  for (const m of serie.mensal) {
    if (serie.ano === 2024 && m.mes === 2) {
      excludedOutlier = true;
      continue;
    }
    if (m.comp_rs > 0 && m.comp_ucs > 0) {
      totalRs += m.comp_rs;
      totalUcs += m.comp_ucs;
    }
  }

  if (totalUcs <= 0 || totalRs <= 0) return null;
  return {
    avgRs: Number((totalRs / totalUcs).toFixed(2)),
    totalRs: Number(totalRs.toFixed(2)),
    totalUcs: Math.round(totalUcs),
    excludedOutlier,
  };
}

export interface InvoiceCheckInput {
  dic?: number | null;
  dicLimit?: number | null;
  fic?: number | null;
  ficLimit?: number | null;
  dmic?: number | null;
  dmicLimit?: number | null;
  conjuntoNome: string;
  conjuntoId: string;
  ano: number;
  decConjunto: number;
  limiteDecConjunto: number | null;
}

export interface InvoiceCheckResult {
  evaluated: number;
  violated: string[];
  status: "empty" | "violated" | "ok";
  protocolText: string;
}

/**
 * Avalia os indicadores individuais (DIC/FIC/DMIC) informados pelo morador
 * frente aos limites impressos na própria fatura. Não estima reembolso em R$
 * (que depende do EUSDm individual, conforme REN 1000/2021 ANEEL).
 */
export function evaluateInvoiceCompliance(
  input: InvoiceCheckInput,
): InvoiceCheckResult {
  const checks: { code: string; label: string; real?: number | null; lim?: number | null; unit: string }[] = [
    { code: "DIC", label: "DIC", real: input.dic, lim: input.dicLimit, unit: "h" },
    { code: "FIC", label: "FIC", real: input.fic, lim: input.ficLimit, unit: "x" },
    { code: "DMIC", label: "DMIC", real: input.dmic, lim: input.dmicLimit, unit: "h" },
  ];

  let evaluated = 0;
  const violated: string[] = [];
  const lines: string[] = [];

  for (const c of checks) {
    if (
      typeof c.real === "number" &&
      Number.isFinite(c.real) &&
      typeof c.lim === "number" &&
      Number.isFinite(c.lim) &&
      c.lim > 0
    ) {
      evaluated += 1;
      const isOver = c.real > c.lim;
      lines.push(
        `- ${c.label}: ${fmtNum(c.real, 2)}${c.unit} (limite na fatura: ${fmtNum(c.lim, 2)}${c.unit})${isOver ? " — ACIMA DO LIMITE" : ""}`,
      );
      if (isOver) violated.push(c.code);
    }
  }

  const status: InvoiceCheckResult["status"] =
    evaluated === 0 ? "empty" : violated.length > 0 ? "violated" : "ok";

  const limConjTxt =
    input.limiteDecConjunto !== null
      ? `${fmtHours(input.limiteDecConjunto, 1)}`
      : "não informado";

  const headerLine =
    status === "violated"
      ? `Solicitação de verificação de compensação automática na fatura (REN ANEEL nº 1.000/2021 — PRODIST Módulo 8).`
      : `Pedido de informação sobre indicadores de continuidade na fatura (REN ANEEL nº 1.000/2021).`;

  const bodyLines = [
    headerLine,
    `Conjunto elétrico de referência: ${input.conjuntoNome} (código ANEEL ${input.conjuntoId}).`,
    `Referência coletiva oficial ANEEL (${input.ano}): DEC ${fmtHours(input.decConjunto)} (teto do conjunto: ${limConjTxt}).`,
    ...(lines.length > 0
      ? ["Indicadores individuais informados da fatura:", ...lines]
      : []),
    ...(status === "violated"
      ? [
          `Como houve violação em ${violated.join(", ")}, solicito o crédito automático devido em fatura no prazo regulatório (até 2 ciclos de faturamento), com detalhamento do cálculo sobre o EUSDm e registro de número de protocolo.`,
        ]
      : [
          "Solicito confirmação dos limites e apurações individuais (DIC, FIC, DMIC e DICRI) desta unidade consumidora e o respectivo número de protocolo.",
        ]),
    "Canais oficiais: Equatorial Piauí (0800 086 0800) · ANEEL (167) · consumidor.gov.br",
  ];

  return {
    evaluated,
    violated,
    status,
    protocolText: bodyLines.join("\n"),
  };
}

/**
 * Calcula em que faixa percentual ("entre os X% mais críticos") o valor alvo cai
 * dentro de um conjunto de referência. Ex.: maior valor com higherIsWorse=true → ~1..5%.
 */
export function computePercentileRank(
  values: number[],
  target: number | null | undefined,
  higherIsWorse = true,
): number | null {
  const valid = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (!valid.length || typeof target !== "number" || !Number.isFinite(target)) {
    return null;
  }
  const asBadOrWorse = valid.filter((v) =>
    higherIsWorse ? v >= target : v <= target,
  ).length;
  const pct = Math.round((asBadOrWorse / valid.length) * 100);
  return Math.max(1, Math.min(100, pct));
}

/** Explica exatamente por que um bairro está fora do ranking (corrige Árvores Verdes). */
export function bairroMotivoSemRanking(b: BairroOnibus): string | null {
  if (b.elegivel_ranking) return null;
  if (b.populacao >= 500 && b.temp_superficie_c === null) {
    return "Sem dado térmico Landsat";
  }
  if (b.populacao < 500) {
    return "Baixa amostra urbana (<500 hab)";
  }
  return "Dados incompletos";
}
