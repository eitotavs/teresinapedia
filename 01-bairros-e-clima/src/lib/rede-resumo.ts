export interface RedePosto {
  nome: string;
  bairro: string | null;
  bandeira: string | null;
  preco: number;
  coleta: string | null;
}

export interface RedeCombustivelItem {
  produto: string;
  unidade: string;
  precoMedio: number;
  n: number;
}

export interface RedeInfraResumo {
  apagoes: {
    anoCompleto: number;
    ultimoMes: string;
    conjuntosAtivos: number;
    conjuntosExclusivos: number;
    conjuntosAcimaLimite: number;
    decMedioExclusivos: number;
    limiteDecExclusivos: number;
    fecMedioExclusivos: number;
    piorExclusivo: { id: string; nome: string; dec: number; limite_dec: number; fec: number };
    melhorExclusivo: { id: string; nome: string; dec: number; limite_dec: number; fec: number };
    piorGeral: { id: string; nome: string; escopo: string; dec: number; limite_dec: number; fec: number };
    compensacaoAcumuladaTodosRs: number;
    compensacaoAnoCompletoTodosRs: number;
    decChuvosoMes: number;
    decBroBroMes: number;
    decTransicaoMes: number;
    correlacaoChuva: number;
    piorMes: { mes: number; label: string; dec: number };
    melhorMes: { mes: number; label: string; dec: number };
    topExclusivos: {
      id: string;
      nome: string;
      dec: number;
      limiteDec: number | null;
      fec: number | null;
      ucs: number | null;
    }[];
  };
  onibus: {
    paradasOsm: number;
    terminaisOsm: number;
    rotasOsm: number;
    abrigoSimPct: number;
    semAbrigoRegistradoPct: number;
    bairrosSemParadaOsm: number;
    pontoOnibusIbgePct: number;
    bairrosCriticosSol: number;
    populacaoCriticaSol: number;
    piorBairroSol: string;
    piorScoreSol: number;
    topEsperaSol: {
      id: string;
      nome: string;
      zona: string;
      score: number;
      tempC: number | null;
      arborizacaoPct: number | null;
      pontoOnibusIbgePct: number | null;
      paradasOsm: number;
    }[];
  };
}

export interface RedeAmbienteResumo {
  ilhasCalor: {
    bairrosElegiveis: number;
    medianaC: number;
    amplitudeTotalC: number;
    amplitudeElegivelC: number;
    indiceFornoMedio: number;
    maisCriticoForno: {
      id: string;
      nome: string;
      zona: string;
      indice_forno: number;
      temp_superficie_c: number;
      arborizacao_pct: number;
    };
    maisAmenoForno: {
      id: string;
      nome: string;
      zona: string;
      indice_forno: number;
      temp_superficie_c: number;
      arborizacao_pct: number;
    };
    maisQuenteElegivel: { id: string; nome: string; zona: string; temp_superficie_c: number };
    maisAmenoElegivel: { id: string; nome: string; zona: string; temp_superficie_c: number };
    maiorRiscoDuplo: {
      id: string;
      nome: string;
      zona: string;
      risco_duplo_60plus: number;
      pct_idosos_60plus: number;
      temp_superficie_c: number;
    };
    broBroDiasAcima36: number;
    topForno: {
      id: string;
      nome: string;
      zona: string;
      indiceForno: number;
      tempC: number | null;
      arborizacaoPct: number | null;
      riscoDuplo60: number | null;
    }[];
    topRiscoDuplo: {
      id: string;
      nome: string;
      zona: string;
      indiceForno: number;
      tempC: number | null;
      arborizacaoPct: number | null;
      riscoDuplo60: number | null;
    }[];
  };
  queimadas: {
    periodo: [number, number];
    ultimaData: string;
    totalSerie: number;
    teresinaSerie: number;
    timonSerie: number;
    entornoSerie: number;
    pctBroBro: number;
    pctForaTeresina: number;
    ultimoAnoCompleto: { ano: number; teresina: number; timon: number; entorno: number; total_regiao: number };
    anoMaisRecente: { ano: number; teresina: number; timon: number; entorno: number; total_regiao: number; parcial: boolean };
    picoMes: { mes: number; label: string; pct_do_ano: number; total_regiao: number };
    ventoBroOrigem: string;
    ventoBroEmpurraPara: string;
    ventoBroVelMediaKmh: number;
    zonaMaisExposta: { zona: string; indice_direcional: number; nivel_exposicao: string; focos_barlavento_bro: number };
  };
  mapbiomas: {
    colecao: string;
    periodo: [number, number];
    anosTotal: number;
    urbanaInicioHa: number;
    urbanaFimHa: number;
    urbanaInicioPct: number;
    urbanaFimPct: number;
    urbanaDeltaHa: number;
    urbanaFator: number;
    urbanaCamposFutebol: number;
    vegetacaoInicioHa: number;
    vegetacaoFimHa: number;
    vegetacaoDeltaHa: number;
    vegetacaoDeltaPct: number;
    vegetacaoCamposPerdidos: number;
    aguaInicioHa: number;
    aguaFimHa: number;
    aguaDeltaHa: number;
    agroInicioHa: number;
    agroFimHa: number;
    picoExpansaoUrbana: { ano: number; delta_ha: number };
  };
}

export interface RedeResumo {
  geradoEm: string;
  gasolina: {
    inicio: string;
    fim: string;
    semanasTotal: number;
    n: number;
    media: number | null;
    min: number | null;
    max: number | null;
    baratos: RedePosto[];
    caros: RedePosto[];
  };
  combustiveis: {
    fim: string;
    itens: RedeCombustivelItem[];
  };
  voos: {
    periodo: [string, string];
    totalMovimentos: number;
    piorHora: { hora: string; riscoPct: number; riscoN: number; n: number } | null;
    melhorHora: { hora: string; riscoPct: number; riscoN: number; n: number } | null;
    pioresHoras: { hora: string; riscoPct: number; riscoN: number; n: number }[];
    companhias: { codigo: string; nome: string; riscoPct: number; n: number }[];
  };
  solar: {
    mediaWhDia: number;
    picoMes: string;
    picoWhDia: number;
    minMes: string;
    minWhDia: number;
    te: number;
    tusd: number;
    fioB: number;
    tarifaKwh: number;
    resolucao: string;
    inicio: string;
    fim: string;
  };
  infra?: RedeInfraResumo;
  ambiente?: RedeAmbienteResumo;
  inflacao: {
    ultimaRef: string;
    br: { m: number | null; ano: number | null; a12: number | null };
    regioes: Record<string, { m: number | null; ano: number | null; a12: number | null }>;
    gruposAlta: { nome: string; m: number | null; ano: number | null; a12: number | null }[];
    gruposQueda: { nome: string; m: number | null; ano: number | null; a12: number | null }[];
    cestaBasica: {
      mes: string;
      valor: number;
      anteriorValor: number | null;
      varMesPct: number | null;
      pctSalarioMin: number;
      horasTrabalho: string;
    };
    sinapiPi: {
      mes: string;
      custoComDeson: number;
      varMesComDeson: number;
    };
  };
}
