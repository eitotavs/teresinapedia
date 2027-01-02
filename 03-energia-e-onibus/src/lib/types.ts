export interface ApagaoMesItem {
  mes: number;
  dec: number;
  fec: number;
  ucs: number;
  dec_programada: number;
  dec_nao_programada: number;
  dec_dia_critico: number;
  comp_rs: number;
  comp_ucs: number;
}

export interface ConjuntoSerieAnual {
  ano: number;
  meses_apurados: number;
  completo: boolean;
  dec: number;
  fec: number;
  limite_dec: number | null;
  limite_fec: number | null;
  limite_dec_proporcional: number | null;
  limite_fec_proporcional: number | null;
  violou_dec: boolean;
  violou_fec: boolean;
  razao_dec_limite: number | null;
  razao_fec_limite: number | null;
  ucs_media: number;
  dec_programada: number;
  dec_nao_programada: number;
  dec_dia_critico: number;
  compensacao_rs: number | null;
  compensacao_ucs: number | null;
  mensal: ApagaoMesItem[];
}

export interface ConjuntoEletrico {
  id: string;
  slug: string;
  nome: string;
  nome_oficial: string;
  escopo: "exclusivo_teresina" | "compartilhado";
  municipios: string[];
  regiao_referencia: string;
  ativo_atual: boolean;
  anos: number[];
  limites_ciclo: Record<string, { DEC?: number; FEC?: number }>;
  serie_anual: ConjuntoSerieAnual[];
  isStressSynthetic?: boolean;
}

export interface SerieAnualConsolidada {
  ano: number;
  meses_apurados: number;
  completo: boolean;
  conjuntos_ativos: number;
  ucs_total: number;
  dec_medio: number | null;
  fec_medio: number | null;
  limite_dec_medio: number | null;
  limite_fec_medio: number | null;
  conjuntos_acima_limite_dec: number;
  conjuntos_acima_limite_fec: number;
  compensacao_rs: number | null;
  compensacao_ucs: number | null;
}

export interface SerieMensalTeresina {
  ym: string;
  ano: number;
  mes: number;
  label: string;
  dec: number;
  fec: number;
  dec_nao_programada: number;
  dec_programada: number;
  dec_dia_critico: number;
  ucs: number;
  compensacao_rs: number;
  compensacao_ucs: number;
}

export interface SazonalidadeMes {
  mes: number;
  label: string;
  is_bro_bro: boolean;
  is_chuvoso: boolean;
  dec_medio_exclusivos: number;
  fec_medio_exclusivos: number;
  dec_medio_todos: number;
  fec_medio_todos: number;
  temp_max_media: number | null;
  temp_media: number | null;
  umid_media: number | null;
  chuva_media_mm: number | null;
  dias_acima_36_ano: number | null;
}

export interface ApagoesDataset {
  updated_at: string;
  aneel_data_geracao: string;
  distribuidora: {
    nome: string;
    sigla: string;
    cnpj: string;
  };
  criterio_filtro: string;
  reconfiguracao_2024: string;
  sources: string[];
  resumo: {
    ano_completo_mais_recente: number;
    ano_mais_recente: number;
    ultimo_mes_apurado: string;
    meses_ano_mais_recente: number;
    conjuntos_ativos_total: number;
    conjuntos_ativos_exclusivos: number;
    conjuntos_ativos_compartilhados: number;
    ucs_exclusivos_completo: number;
    ucs_todos_completo: number;
    dec_exclusivos_completo: number | null;
    fec_exclusivos_completo: number | null;
    limite_dec_exclusivos_completo: number | null;
    limite_fec_exclusivos_completo: number | null;
    dec_todos_completo: number | null;
    fec_todos_completo: number | null;
    conjuntos_acima_limite_dec_completo: number;
    conjuntos_acima_limite_fec_completo: number;
    dec_exclusivos_parcial: number | null;
    fec_exclusivos_parcial: number | null;
    pior_conjunto_exclusivo: {
      id: string;
      nome: string;
      dec: number;
      limite_dec: number | null;
      fec: number;
    };
    melhor_conjunto_exclusivo: {
      id: string;
      nome: string;
      dec: number;
      limite_dec: number | null;
      fec: number;
    };
    pior_conjunto_geral: {
      id: string;
      nome: string;
      escopo: string;
      dec: number;
      limite_dec: number | null;
      fec: number;
    };
    compensacao_serie_ano_inicio: number;
    compensacao_ano_completo_exclusivos_rs: number;
    compensacao_ano_completo_todos_rs: number;
    compensacao_acumulada_exclusivos_rs: number;
    compensacao_acumulada_todos_rs: number;
    compensacao_ucs_acumulada_exclusivos: number;
  };
  clima_cruzamento: {
    periodo_base_anos: number[];
    dec_medio_mensal_chuvoso_jan_abr: number;
    dec_medio_mensal_transicao_mai_ago: number;
    dec_medio_mensal_bro_bro_set_dez: number;
    correlacao_dec_chuva: number | null;
    correlacao_dec_temp_max: number | null;
    pior_mes: { mes: number; label: string; dec: number };
    melhor_mes: { mes: number; label: string; dec: number };
    sazonalidade: SazonalidadeMes[];
  };
  anos_disponiveis: number[];
  serie_anual_exclusivos: SerieAnualConsolidada[];
  serie_anual_todos: SerieAnualConsolidada[];
  serie_mensal_exclusivos: SerieMensalTeresina[];
  serie_mensal_todos: SerieMensalTeresina[];
  conjuntos: ConjuntoEletrico[];
}

export interface BairroOnibus {
  id: string;
  nome: string;
  zona: string;
  area_km2: number;
  populacao: number;
  domicilios: number;
  domicilios_entorno: number;
  ponto_onibus_pct: number | null;
  ponto_onibus_abs: number | null;
  arborizacao_pct: number | null;
  arborizacao_5plus_pct: number | null;
  calcada_pct: number | null;
  calcada_livre_pct: number | null;
  rampa_pct: number | null;
  iluminacao_pct: number | null;
  pct_idosos_60plus: number | null;
  temp_superficie_c: number | null;
  temp_superficie_p90_c: number | null;
  delta_ilha_calor_c: number | null;
  paradas_osm: number;
  terminais_osm: number;
  densidade_paradas_km2: number;
  paradas_por_10k_hab: number | null;
  abrigo_sim: number;
  abrigo_nao: number;
  abrigo_nao_informado: number;
  sem_abrigo_registrado_pct: number | null;
  sem_abrigo_avaliado_pct: number | null;
  banco_sim: number;
  iluminacao_sim: number;
  elegivel_ranking: boolean;
  indice_espera_sol: number | null;
  faixa_exposicao: string;
  isStressSynthetic?: boolean;
}

export interface ZonaOnibus {
  zona: string;
  bairros_count: number;
  bairros_sem_parada_osm: number;
  populacao: number;
  area_km2: number;
  paradas_osm: number;
  terminais_osm: number;
  densidade_paradas_km2: number;
  paradas_por_10k_hab: number;
  abrigo_sim: number;
  abrigo_nao: number;
  abrigo_nao_informado: number;
  sem_abrigo_registrado_pct: number | null;
  ponto_onibus_pct: number;
  arborizacao_pct: number;
  calcada_livre_pct: number | null;
  rampa_pct: number | null;
  pct_idosos_60plus: number | null;
  temp_superficie_c: number | null;
  indice_espera_sol: number | null;
}

export interface ParadaOsm {
  id: string;
  nome: string | null;
  lat: number;
  lon: number;
  bairro_id: string;
  bairro: string;
  zona: string;
  abrigo: "sim" | "nao" | "nao_informado";
  banco: "sim" | "nao" | "nao_informado";
  iluminacao: "sim" | "nao" | "nao_informado";
  tipo: "parada" | "terminal";
}

export interface RotaOsm {
  osm_id: number;
  tipo: string;
  ref: string | null;
  nome: string;
  operador: string | null;
  origem: string | null;
  destino: string | null;
  via: string | null;
  cor: string | null;
}

export interface OnibusDataset {
  updated_at: string;
  osm_fetched_at: string;
  osm_mirror: string;
  sources: string[];
  resumo: {
    total_bairros: number;
    bairros_elegiveis_ranking: number;
    total_paradas_osm: number;
    total_terminais_osm: number;
    fora_poligonos_urbanos_descartados: number;
    rotas_osm_mapeadas: number;
    abrigo_sim: number;
    abrigo_nao: number;
    abrigo_nao_informado: number;
    sem_abrigo_registrado_pct: number;
    abrigo_sim_pct: number;
    banco_sim: number;
    iluminacao_sim: number;
    bairros_sem_parada_osm: number;
    ponto_onibus_ibge_pct: number | null;
    arborizacao_ibge_pct: number | null;
    calcada_livre_ibge_pct: number | null;
    rampa_ibge_pct: number | null;
    pct_idosos_60plus_ibge: number | null;
    temp_superficie_mediana_c: number | null;
    indice_espera_sol_mediana: number | null;
    bairros_exposicao_critica: number;
    populacao_exposicao_critica: number;
    pior_bairro: string | null;
    pior_bairro_score: number | null;
  };
  transparencia: {
    gps_tempo_real_status: string;
    gps_tempo_real_resumo: string;
    subsidios_status: string;
    subsidios_resumo: string;
    osm_ressalva: string;
  };
  zonas: ZonaOnibus[];
  bairros: BairroOnibus[];
  paradas: ParadaOsm[];
  terminais: ParadaOsm[];
  rotas: RotaOsm[];
}

export interface GeoFeature {
  type: "Feature";
  id: string;
  properties: {
    id: string;
    nome: string;
    zona: string;
    area_km2: number | null;
  };
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
}

export interface TeresinaGeoDataset {
  bairros: {
    type: "FeatureCollection";
    features: GeoFeature[];
  };
}
