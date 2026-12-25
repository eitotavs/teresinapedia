export type ZonaName = "Centro" | "Norte" | "Sul" | "Leste" | "Sudeste";

export interface BairroCalor {
  id: string;
  nome: string;
  zona: string;
  populacao: number;
  domicilios: number;
  area_km2: number | null;
  densidade_hab_km2: number | null;
  centroid: [number, number] | null;
  arborizacao_pct: number | null;
  arborizacao_5plus_pct: number | null;
  asfalto_pct: number | null;
  pct_idosos_60plus: number | null;
  temp_superficie_c: number | null;
  temp_superficie_p90_c: number | null;
  temp_superficie_p10_c: number | null;
  delta_ilha_calor_c: number | null;
  pixels_validos: number;
  calor_mediano_score: number | null;
  pico_p90_score: number | null;
  deficit_sombra: number | null;
  indice_forno: number | null;
  faixa_forno: string;
  risco_duplo_60plus: number | null;
  elegivel: boolean;
  motivo_inelegivel: string | null;
  rank_forno: number | null;
  rank_temp: number | null;
  rank_risco_duplo: number | null;
}

export interface ZonaCalor {
  zona: string;
  bairros_count: number;
  elegiveis_count: number;
  populacao: number;
  indice_forno_medio: number | null;
  temp_superficie_media_c: number | null;
  pico_p90_medio_c: number | null;
  arborizacao_media_pct: number | null;
  deficit_sombra_medio: number | null;
  risco_duplo_medio: number | null;
  top_bairro: string | null;
}

export interface ClimatologiaMes {
  mes: number;
  label: string;
  is_bro_bro: boolean;
  temp_max_media: number;
  temp_media: number;
  umid_media: number;
  chuva_media_mm: number;
  dias_acima_36_ano: number;
  dias_acima_38_ano: number;
}

export interface IlhasCalorDataset {
  source: string;
  source_urls: string[];
  status: string;
  updated_at: string;
  overpass_date: string;
  overpass_local_time: string;
  cloud_cover_pct: number;
  scenes: Array<{
    id: string;
    datetime: string;
    platform: string;
    cloud_cover_pct: number;
    wrs_path: string;
    wrs_row: string;
  }>;
  metodologia: {
    pesos: {
      calor_mediano_pct: number;
      pico_p90_pct: number;
      deficit_sombra_pct: number;
    };
    reguas: {
      temp_mediana_min_c: number;
      temp_mediana_max_c: number;
      temp_p90_min_c: number;
      temp_p90_max_c: number;
      idosos_60plus_ref_pct: number;
      min_domicilios_elegivel: number;
    };
    formula_forno: string;
    formula_risco_duplo: string;
  };
  resumo: {
    total_bairros: number;
    bairros_cobertos_landsat: number;
    bairros_elegiveis: number;
    bairros_inelegiveis: number;
    mediana_teresina_c: number;
    min_all_c: number;
    max_all_c: number;
    amplitude_total_c: number;
    min_elegivel_c: number;
    max_elegivel_c: number;
    amplitude_elegivel_c: number;
    indice_forno_medio_ponderado: number;
    arborizacao_teresina_pct: number;
    arborizacao_5plus_teresina_pct: number;
    pct_idosos_teresina: number;
    correlacao_sombra_temp: number | null;
    correlacao_arborizacao_temp: number | null;
    mais_critico_forno: {
      id: string;
      nome: string;
      zona: string;
      indice_forno: number;
      temp_superficie_c: number;
      arborizacao_pct: number;
    };
    mais_ameno_forno: {
      id: string;
      nome: string;
      zona: string;
      indice_forno: number;
      temp_superficie_c: number;
      arborizacao_pct: number;
    };
    mais_quente_elegivel: {
      id: string;
      nome: string;
      zona: string;
      temp_superficie_c: number;
    };
    mais_ameno_elegivel: {
      id: string;
      nome: string;
      zona: string;
      temp_superficie_c: number;
    };
    maior_risco_duplo: {
      id: string;
      nome: string;
      zona: string;
      risco_duplo_60plus: number;
      pct_idosos_60plus: number;
      temp_superficie_c: number;
    };
    bro_bro_dias_acima_36: number;
    pico_mensal_ar: ClimatologiaMes | null;
  };
  inelegiveis: Array<{
    id: string;
    nome: string;
    zona: string;
    populacao: number;
    domicilios: number;
    temp_superficie_c: number | null;
    motivo: string;
  }>;
  zonas: ZonaCalor[];
  climatologia_mensal: ClimatologiaMes[];
  bairros: BairroCalor[];
}

export interface GeoFeatureBairro {
  type: "Feature";
  properties: {
    id: string;
    nome: string;
    zona: string;
  };
  geometry: GeoJSON.Geometry;
}

export interface TeresinaGeoDataset {
  bairros: {
    type: "FeatureCollection";
    features: GeoFeatureBairro[];
  };
}

export interface FocoMapa {
  id: string;
  lat: number;
  lon: number;
  data: string;
  ano: number;
  mes: number;
  municipio: string;
  estado: string;
  bioma: string;
  satelite: string;
  escopo: "teresina" | "timon" | "entorno";
}

export interface WindSector {
  setor: string;
  nome: string;
  angulo_deg: number;
  dias: number;
  pct: number;
  vel_media_kmh: number;
}

export interface WindRoseSummary {
  dias_analisados: number;
  setor_predominante: string;
  setor_predominante_nome: string;
  direcao_media_origem_deg: number;
  direcao_transporte_deg: number;
  transporte_para_setor: string;
  transporte_para_nome: string;
  concentracao_setor_central_pct: number;
  vel_max_media_kmh: number;
  temp_max_media_c: number | null;
  setores: WindSector[];
}

export interface ExposicaoZona {
  zona: string;
  lat: number;
  lon: number;
  indice_direcional: number;
  nivel_exposicao: string;
  focos_barlavento_bro: number;
  focos_ate_15km_bro: number;
  barlavento_teresina: number;
  barlavento_entorno: number;
  barlavento_timon: number;
}

export interface QueimadasAno {
  ano: number;
  teresina: number;
  timon: number;
  entorno: number;
  total_regiao: number;
  bro_bro_regiao: number;
  pct_bro_bro: number;
  parcial: boolean;
}

export interface QueimadasMes {
  mes: number;
  label: string;
  is_bro_bro: boolean;
  teresina_total: number;
  timon_total: number;
  entorno_total: number;
  total_regiao: number;
  media_anual_teresina: number;
  media_anual_regiao: number;
  pct_do_ano: number;
}

export interface QueimadasDataset {
  source: string;
  source_urls: string[];
  status: string;
  updated_at: string;
  satelite_referencia: string;
  periodo_focos: [number, number];
  ultima_data_foco: string;
  periodo_vento: [string, string];
  bbox_entorno: {
    lat_min: number;
    lat_max: number;
    lon_min: number;
    lon_max: number;
  };
  resumo: {
    total_focos_serie: number;
    focos_teresina_serie: number;
    focos_timon_serie: number;
    focos_entorno_serie: number;
    pct_focos_bro_bro: number;
    pct_focos_fora_teresina: number;
    pico_ano_teresina: QueimadasAno;
    pico_ano_regiao: QueimadasAno;
    pico_mes: QueimadasMes;
    ultimo_ano_completo: QueimadasAno;
    ano_mais_recente: QueimadasAno;
    focos_plotados_mapa: number;
    vento_predominante_geral: string;
    vento_predominante_bro: string;
    vento_bro_concentracao_pct: number;
    vento_bro_vel_media_kmh: number;
    vento_bro_empurra_para: string;
    zona_mais_exposta_direcional: ExposicaoZona | null;
  };
  nota_metodologica_fumaca: string;
  serie_anual: QueimadasAno[];
  serie_mensal: QueimadasMes[];
  municipios_bbox: Array<{
    municipio: string;
    estado: string;
    escopo: string;
    focos_total: number;
    media_anual: number;
  }>;
  rosa_ventos: {
    geral: WindRoseSummary;
    bro_bro: WindRoseSummary;
  };
  exposicao_direcional_zonas: ExposicaoZona[];
  focos_mapa: FocoMapa[];
}

export interface MapBiomasAno {
  ano: number;
  total_ha: number;
  urbana_ha: number;
  vegetacao_nativa_ha: number;
  agropecuaria_ha: number;
  agua_ha: number;
  outras_ha: number;
  urbana_pct: number;
  vegetacao_nativa_pct: number;
  agropecuaria_pct: number;
  agua_pct: number;
  outras_pct: number;
  detalhe: {
    floresta_ha: number;
    savana_ha: number;
    pastagem_ha: number;
    agricultura_ha: number;
    mosaico_ha: number;
    usina_solar_ha: number;
  };
}

export interface MapBiomasSubclasse {
  classe: string;
  macro: string;
  macro_label: string;
  ha_inicio: number;
  ha_fim: number;
  delta_ha: number;
  delta_pct: number | null;
}

export interface MapBiomasDataset {
  source: string;
  source_urls: string[];
  status: string;
  updated_at: string;
  colecao: string;
  resolucao_m: number;
  municipio: {
    ibge: string;
    nome: string;
    uf: string;
    biomas: string[];
    area_total_ha: number;
    area_total_km2: number;
  };
  periodo: [number, number];
  anos_total: number;
  resumo: {
    urbana_inicio_ha: number;
    urbana_fim_ha: number;
    urbana_inicio_pct: number;
    urbana_fim_pct: number;
    urbana_delta_ha: number;
    urbana_fator: number | null;
    urbana_campos_futebol: number;
    vegetacao_inicio_ha: number;
    vegetacao_fim_ha: number;
    vegetacao_inicio_pct: number;
    vegetacao_fim_pct: number;
    vegetacao_delta_ha: number;
    vegetacao_delta_pct: number | null;
    vegetacao_campos_futebol_perdidos: number;
    agropecuaria_inicio_ha: number;
    agropecuaria_fim_ha: number;
    agropecuaria_delta_ha: number;
    agua_inicio_ha: number;
    agua_fim_ha: number;
    agua_delta_ha: number;
    pico_expansao_urbana_anual: { ano: number; delta_ha: number };
    usina_solar_fim_ha: number;
  };
  decadas: Array<{
    periodo: string;
    ano_ini: number;
    ano_fim: number;
    delta_urbana_ha: number;
    delta_vegetacao_ha: number;
    delta_agro_ha: number;
    delta_agua_ha: number;
  }>;
  subclasses: MapBiomasSubclasse[];
  timon_comparativo: {
    municipio: string;
    ibge: string;
    area_total_ha: number;
    urbana_inicio_ha: number;
    urbana_fim_ha: number;
    urbana_fator: number | null;
    vegetacao_inicio_ha: number;
    vegetacao_fim_ha: number;
    delta_vegetacao_ha: number;
    serie_urbana: Array<{ ano: number; urbana_ha: number; urbana_pct: number }>;
  } | null;
  serie_anual: MapBiomasAno[];
}
