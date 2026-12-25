import type {
  BairroCalor,
  FocoMapa,
  IlhasCalorDataset,
  MapBiomasAno,
  MapBiomasDataset,
  QueimadasDataset,
} from "./types";

const TEMP_MED_MIN = 38.0;
const TEMP_MED_MAX = 52.0;
const TEMP_P90_MIN = 40.0;
const TEMP_P90_MAX = 55.0;
const IDOSOS_MAX_REF = 30.0;
export const FOOTBALL_FIELD_HA = 0.714;

function clamp(v: number, lo = 0, hi = 100): number {
  return Math.max(lo, Math.min(hi, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export function computeIndiceForno(params: {
  temp_superficie_c: number | null;
  temp_superficie_p90_c: number | null;
  arborizacao_pct: number | null;
  arborizacao_5plus_pct: number | null;
  pct_idosos_60plus: number | null;
}) {
  const arb = params.arborizacao_pct ?? 0;
  const arb5 = params.arborizacao_5plus_pct ?? 0;
  const deficit_sombra = round1(clamp(100 - (0.5 * arb + 0.5 * arb5)));

  if (
    params.temp_superficie_c === null ||
    params.temp_superficie_p90_c === null
  ) {
    return {
      calor_mediano_score: null,
      pico_p90_score: null,
      deficit_sombra,
      indice_forno: null,
      risco_duplo_60plus: null,
    };
  }

  const calor_mediano_score = round1(
    clamp(
      ((params.temp_superficie_c - TEMP_MED_MIN) /
        (TEMP_MED_MAX - TEMP_MED_MIN)) *
        100,
    ),
  );
  const pico_p90_score = round1(
    clamp(
      ((params.temp_superficie_p90_c - TEMP_P90_MIN) /
        (TEMP_P90_MAX - TEMP_P90_MIN)) *
        100,
    ),
  );
  const indice_forno = round1(
    0.45 * calor_mediano_score + 0.2 * pico_p90_score + 0.35 * deficit_sombra,
  );
  const risco_duplo_60plus =
    params.pct_idosos_60plus === null
      ? null
      : round1(
          0.6 * indice_forno +
            0.4 * clamp((params.pct_idosos_60plus / IDOSOS_MAX_REF) * 100),
        );

  return {
    calor_mediano_score,
    pico_p90_score,
    deficit_sombra,
    indice_forno,
    risco_duplo_60plus,
  };
}

export type CalorMetricKey =
  | "indice_forno"
  | "temp_superficie_c"
  | "temp_superficie_p90_c"
  | "deficit_sombra"
  | "risco_duplo_60plus";

export function filterBairros(
  bairros: BairroCalor[],
  opts: {
    zona: string;
    busca: string;
    metric: CalorMetricKey;
    incluirInelegiveis?: boolean;
  },
): BairroCalor[] {
  const q = normalizeText(opts.busca);
  const filtered = bairros.filter((b) => {
    if (opts.zona && opts.zona !== "Todas" && b.zona !== opts.zona) return false;
    if (opts.incluirInelegiveis === false && !b.elegivel) return false;
    if (q && !normalizeText(b.nome).includes(q) && !normalizeText(b.zona).includes(q)) {
      return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (a.elegivel !== b.elegivel) return a.elegivel ? -1 : 1;
    const va = a[opts.metric];
    const vb = b[opts.metric];
    if (va === null && vb === null) return a.nome.localeCompare(b.nome, "pt-BR");
    if (va === null) return 1;
    if (vb === null) return -1;
    if (vb !== va) return vb - va;
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
}

export function compareBairros(a: BairroCalor, b: BairroCalor) {
  const diff = (x: number | null, y: number | null) =>
    x === null || y === null ? null : round1(x - y);
  return {
    a,
    b,
    delta_forno: diff(a.indice_forno, b.indice_forno),
    delta_temp_c: diff(a.temp_superficie_c, b.temp_superficie_c),
    delta_p90_c: diff(a.temp_superficie_p90_c, b.temp_superficie_p90_c),
    delta_arborizacao_pp: diff(a.arborizacao_pct, b.arborizacao_pct),
    delta_arborizacao_5plus_pp: diff(
      a.arborizacao_5plus_pct,
      b.arborizacao_5plus_pct,
    ),
    delta_deficit_sombra: diff(a.deficit_sombra, b.deficit_sombra),
    delta_idosos_pp: diff(a.pct_idosos_60plus, b.pct_idosos_60plus),
    delta_risco_duplo: diff(a.risco_duplo_60plus, b.risco_duplo_60plus),
  };
}

export function filterFocos(
  focos: FocoMapa[],
  opts: { escopo: string; ano: string; periodo: string },
): FocoMapa[] {
  return focos.filter((f) => {
    if (opts.escopo && opts.escopo !== "todos" && f.escopo !== opts.escopo) {
      return false;
    }
    if (opts.ano && opts.ano !== "todos" && String(f.ano) !== opts.ano) {
      return false;
    }
    if (opts.periodo === "bro_bro" && ![9, 10, 11, 12].includes(f.mes)) {
      return false;
    }
    if (opts.periodo === "fora_bro" && [9, 10, 11, 12].includes(f.mes)) {
      return false;
    }
    return true;
  });
}

export function compareAnosMapBiomas(
  serie: MapBiomasAno[],
  anoA: number,
  anoB: number,
) {
  const first = serie.find((s) => s.ano === anoA) ?? serie[0];
  const second = serie.find((s) => s.ano === anoB) ?? serie[serie.length - 1];
  const d = (x: number, y: number) => round1(y - x);
  const urbanaDelta = d(first.urbana_ha, second.urbana_ha);
  const vegDelta = d(first.vegetacao_nativa_ha, second.vegetacao_nativa_ha);
  const agroDelta = d(first.agropecuaria_ha, second.agropecuaria_ha);
  const aguaDelta = d(first.agua_ha, second.agua_ha);
  const outrasDelta = d(first.outras_ha, second.outras_ha);

  return {
    de: first,
    para: second,
    anos_intervalo: second.ano - first.ano,
    urbana_delta_ha: urbanaDelta,
    urbana_delta_pp: round1(second.urbana_pct - first.urbana_pct),
    urbana_fator:
      first.urbana_ha > 0
        ? Math.round((second.urbana_ha / first.urbana_ha) * 100) / 100
        : null,
    urbana_campos: Math.round(urbanaDelta / FOOTBALL_FIELD_HA),
    vegetacao_delta_ha: vegDelta,
    vegetacao_delta_pp: round1(
      second.vegetacao_nativa_pct - first.vegetacao_nativa_pct,
    ),
    vegetacao_campos: Math.round(vegDelta / FOOTBALL_FIELD_HA),
    agropecuaria_delta_ha: agroDelta,
    agua_delta_ha: aguaDelta,
    outras_delta_ha: outrasDelta,
  };
}

/**
 * Modo stress (?stress=1 — princípios break-ui):
 * Injeta registros extremos realistas (nome longo, null, n=1, extremos numéricos)
 * para auditar resiliência de layout sem alterar dados oficiais em uso normal.
 */
export function applyIlhasStress(dataset: IlhasCalorDataset): IlhasCalorDataset {
  const stressLong: BairroCalor = {
    id: "stress-long",
    nome: "Loteamento Residencial Parque das Mangueiras do Alto da Ressurreição — Gleba Norte",
    zona: "Sudeste",
    populacao: 1,
    domicilios: 1,
    area_km2: 0.04,
    densidade_hab_km2: 25,
    centroid: [-42.74, -5.11],
    arborizacao_pct: 0.0,
    arborizacao_5plus_pct: 0.0,
    asfalto_pct: 100.0,
    pct_idosos_60plus: 35.0,
    temp_superficie_c: 54.9,
    temp_superficie_p90_c: 58.2,
    temp_superficie_p10_c: 51.0,
    delta_ilha_calor_c: 9.0,
    pixels_validos: 1,
    calor_mediano_score: 100,
    pico_p90_score: 100,
    deficit_sombra: 100,
    indice_forno: 100.0,
    faixa_forno: "Forno crítico",
    risco_duplo_60plus: 100.0,
    elegivel: false,
    motivo_inelegivel:
      "Registro sintético de teste de stress (?stress=1): 1 domicílio e nome de 84 caracteres.",
    rank_forno: null,
    rank_temp: null,
    rank_risco_duplo: null,
  };

  const stressNull: BairroCalor = {
    id: "stress-null",
    nome: "Vila J",
    zona: "Norte",
    populacao: 148920,
    domicilios: 48210,
    area_km2: null,
    densidade_hab_km2: null,
    centroid: null,
    arborizacao_pct: null,
    arborizacao_5plus_pct: null,
    asfalto_pct: null,
    pct_idosos_60plus: null,
    temp_superficie_c: null,
    temp_superficie_p90_c: null,
    temp_superficie_p10_c: null,
    delta_ilha_calor_c: null,
    pixels_validos: 0,
    calor_mediano_score: null,
    pico_p90_score: null,
    deficit_sombra: null,
    indice_forno: null,
    faixa_forno: "Sem medição térmica",
    risco_duplo_60plus: null,
    elegivel: false,
    motivo_inelegivel:
      "Registro sintético de teste de stress (?stress=1): campos nulos + população extrema.",
    rank_forno: null,
    rank_temp: null,
    rank_risco_duplo: null,
  };

  return {
    ...dataset,
    bairros: [stressLong, stressNull, ...dataset.bairros],
  };
}

export function applyQueimadasStress(
  dataset: QueimadasDataset,
): QueimadasDataset {
  return {
    ...dataset,
    municipios_bbox: [
      {
        municipio: "São Francisco do Maranhão — Zona Rural Fronteiriça Extensa",
        estado: "Maranhão",
        escopo: "entorno",
        focos_total: 1,
        media_anual: 0.1,
      },
      ...dataset.municipios_bbox,
    ],
    focos_mapa: [
      {
        id: "stress-foco-1",
        lat: -5.09,
        lon: -42.8,
        data: "2026-10-15",
        ano: 2026,
        mes: 10,
        municipio:
          "Assentamento Rural Comunitário de Santa Teresa do Vale do Rio Poti",
        estado: "Piauí",
        bioma: "Cerrado",
        satelite: "AQUA_M-T",
        escopo: "teresina",
      },
      ...dataset.focos_mapa,
    ],
  };
}

export function applyMapBiomasStress(
  dataset: MapBiomasDataset,
): MapBiomasDataset {
  return {
    ...dataset,
    subclasses: [
      {
        classe:
          "Infraestrutura Urbana Consolidada e Expansão Viária Perimetral de Alta Impermeabilização",
        macro: "urbana",
        macro_label: "Área Urbanizada",
        ha_inicio: 1.0,
        ha_fim: 99999.9,
        delta_ha: 99998.9,
        delta_pct: null,
      },
      ...dataset.subclasses,
    ],
  };
}
