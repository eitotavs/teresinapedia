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
