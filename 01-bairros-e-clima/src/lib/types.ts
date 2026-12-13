export type DatasetStatus = "real" | "demo" | "planned";

export interface ManifestDataset {
  title: string;
  source: string;
  status: DatasetStatus;
  records: number;
  files: string[];
  notes?: string;
  updated_at: string;
}

export interface DataManifest {
  project: string;
  municipality: string;
  ibge_code: string;
  updated_at: string;
  datasets: Record<string, ManifestDataset>;
}

export type IqvFaixa = "Alto" | "Médio-Alto" | "Médio-Baixo" | "Crítico";

export interface BairroRecord {
  id: string;
  nome: string;
  zona: string;
  area_km2: number | null;
  centroid: [number, number];
  populacao: number;
  domicilios: number;
  media_moradores: number | null;
  domicilios_entorno: number;
  arborizacao_abs: number;
  arborizacao_pct: number | null;
  arborizacao_5plus_abs?: number;
  arborizacao_5plus_pct?: number | null;
  iluminacao_abs: number;
  iluminacao_pct: number | null;
  asfalto_abs: number;
  asfalto_pct: number | null;
  calcada_abs: number;
  calcada_pct: number | null;
  obstaculo_calcada_abs?: number;
  obstaculo_calcada_pct?: number | null;
  rampa_abs: number;
  rampa_pct: number | null;
  bueiro_abs: number;
  bueiro_pct: number | null;
  ponto_onibus_abs: number;
  ponto_onibus_pct: number | null;
  ciclovia_abs: number;
  ciclovia_pct: number | null;
  indice_urbano?: number | null;
  rank_indice_geral?: number | null;
  rank_indice_zona?: number | null;
  densidade_hab_km2: number | null;
  temp_superficie_c?: number | null;
  temp_superficie_p90_c?: number | null;
  delta_ilha_calor_c?: number | null;
  agua_rede_abs?: number | null;
  agua_rede_pct?: number | null;
  esgoto_rede_abs?: number | null;
  esgoto_rede_pct?: number | null;
  esgoto_adequado_pct?: number | null;
  lixo_coletado_abs?: number | null;
  lixo_coletado_pct?: number | null;
  alfabetizacao_pct?: number | null;
  alfabetizacao_resp_pct?: number | null;
  banheiro_exclusivo_pct?: number | null;
  pct_idosos_60plus?: number | null;
  calcada_livre_pct?: number | null;
  conforto_termico_score?: number | null;
  pilar_saneamento?: number | null;
  pilar_clima_verde?: number | null;
  pilar_caminhabilidade?: number | null;
  pilar_infra?: number | null;
  pilar_educacao?: number | null;
  qualidade_vida?: number | null;
  iqv_versao?: string;
  iqv_elegivel?: boolean;
  iqv_motivo_inelegivel?: string | null;
  iqv_cobertura_parcial?: boolean;
  iqv_faixa?: IqvFaixa | null;
}

export interface ZonaSummary {
  zona: string;
  bairros_count: number;
  populacao: number;
  domicilios: number;
  domicilios_entorno: number;
  arborizacao_abs: number;
  arborizacao_pct: number | null;
  iluminacao_abs: number;
  iluminacao_pct: number | null;
  asfalto_abs: number;
  asfalto_pct: number | null;
  calcada_abs: number;
  calcada_pct: number | null;
  rampa_abs: number;
  rampa_pct: number | null;
  bueiro_abs: number;
  bueiro_pct: number | null;
  bairros_elegiveis_count?: number;
  indice_urbano?: number | null;
  qualidade_vida?: number | null;
  iqv_faixa?: IqvFaixa | null;
  pilar_saneamento?: number | null;
  pilar_clima_verde?: number | null;
  pilar_caminhabilidade?: number | null;
  pilar_infra?: number | null;
  pilar_educacao?: number | null;
  temp_superficie_c?: number | null;
  agua_rede_pct?: number | null;
  esgoto_rede_pct?: number | null;
  esgoto_adequado_pct?: number | null;
  lixo_coletado_pct?: number | null;
  alfabetizacao_pct?: number | null;
}

export interface IbgeCensoDataset {
  source: string;
  source_urls: string[];
  status: DatasetStatus;
  updated_at: string;
  municipio: {
    ibge: string;
    nome: string;
    uf: string;
    populacao: number;
    domicilios: number;
    media_moradores: number | null;
    domicilios_entorno: number;
    arborizacao_pct: number | null;
    arborizacao_5plus_pct?: number | null;
    iluminacao_pct: number | null;
    asfalto_pct: number | null;
    calcada_pct: number | null;
    obstaculo_calcada_pct?: number | null;
    rampa_pct: number | null;
    bueiro_pct: number | null;
    ponto_onibus_pct: number | null;
    ciclovia_pct: number | null;
    indice_urbano?: number | null;
    qualidade_vida?: number | null;
    iqv_versao?: string;
    iqv_faixa?: IqvFaixa | null;
    bairros_elegiveis_count?: number;
    bairros_inelegiveis_count?: number;
    temp_superficie_c?: number | null;
    temp_superficie_data?: string | null;
    agua_rede_pct?: number | null;
    esgoto_rede_pct?: number | null;
    esgoto_adequado_pct?: number | null;
    lixo_coletado_pct?: number | null;
    banheiro_exclusivo_pct?: number | null;
    alfabetizacao_pct?: number | null;
    alfabetizacao_resp_pct?: number | null;
    pct_idosos_60plus?: number | null;
    calcada_livre_pct?: number | null;
    conforto_termico_score?: number | null;
    pilar_saneamento?: number | null;
    pilar_clima_verde?: number | null;
    pilar_caminhabilidade?: number | null;
    pilar_infra?: number | null;
    pilar_educacao?: number | null;
  };
  zonas: ZonaSummary[];
  bairros: BairroRecord[];
}

export interface GeoJsonFeature {
  type: "Feature";
  id?: string;
  properties: {
    id: string;
    nome: string;
    zona: string;
    area_km2?: number | null;
  };
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
}

export interface TeresinaGeoDataset {
  bairros: {
    type: "FeatureCollection";
    features: GeoJsonFeature[];
  };
  municipio: {
    type: "FeatureCollection";
    features: unknown[];
  };
}

export interface DengueWeekRecord {
  se: number;
  ano: number;
  semana: number;
  label: string;
  data_ini: string;
  casos: number;
  casos_est: number;
  casos_est_min: number;
  casos_est_max: number;
  incidencia_100k: number | null;
  rt: number | null;
  p_rt1: number | null;
  nivel: number;
  nivel_label: string;
  receptivo: number;
  transmissao: number;
  temp_med: number | null;
  temp_max: number | null;
  umid_med: number | null;
  chuva_mm: number | null;
  versao_modelo?: string;
}

export interface DengueYearSummary {
  ano: number;
  semanas: number;
  casos_notificados: number;
  casos_estimados: number;
  pico_se: number;
  pico_casos: number;
  semanas_alerta_alto: number;
  chuva_total_mm: number;
}

export interface MonthlyClimatology {
  mes: number;
  label: string;
  is_bro_bro: boolean;
  temp_max_media: number | null;
  temp_media: number | null;
  umid_media: number | null;
  chuva_media_mm: number | null;
  dias_acima_36_ano: number;
  dias_acima_38_ano: number;
}

export interface ClimateExtremes {
  periodo_inicio?: string;
  periodo_fim?: string;
  dia_mais_quente?: { date: string | null; temp_max: number };
  dia_mais_chuvoso?: { date: string | null; rain_mm: number };
  total_dias_acima_36?: number;
  total_dias_acima_38?: number;
}

export interface InfoDengueDataset {
  source: string;
  source_urls: string[];
  status: DatasetStatus;
  updated_at: string;
  municipio: {
    ibge: string;
    nome: string;
    uf: string;
    populacao_ref: number;
  };
  latest: DengueWeekRecord;
  previous: DengueWeekRecord;
  current_weather: {
    time: string;
    temperature_c: number | null;
    humidity_pct: number | null;
    precipitation_mm: number | null;
    wind_speed_kmh: number | null;
    wind_direction_deg: number | null;
  } | null;
  climatologia_mensal?: MonthlyClimatology[];
  extremos_clima?: ClimateExtremes;
  correlacao_chuva_lag2sem: number | null;
  resumo_anual: DengueYearSummary[];
  semanas: DengueWeekRecord[];
}
