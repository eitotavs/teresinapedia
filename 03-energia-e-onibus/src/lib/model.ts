import type {
  ApagoesDataset,
  BairroOnibus,
  ConjuntoEletrico,
  ConjuntoSerieAnual,
  OnibusDataset,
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
  | "temp_superficie_c";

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
    iluminacao_pct: 100,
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
