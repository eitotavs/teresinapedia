export interface MetricDoc {
  id: string;
  title: string;
  source: string;
  sourceUrl: string;
  tableCode: string;
  shortDefinition: string;
  formula: string;
  whatCounts: string;
  limitations: string;
}

export const METRIC_DOCS: Record<string, MetricDoc> = {
  indice_forno: {
    id: "indice_forno",
    title: "Índice de Forno (0–100)",
    source: "NASA/USGS Landsat 9 (ST_B10, 10/09/2025) + IBGE Censo 2022 (Tabela 10171)",
    sourceUrl: "https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2",
    tableCode: "ST_B10 (30m) × IBGE Agregado 10171 (Entorno Urbanístico)",
    shortDefinition:
      "Mede a intensidade do desconforto térmico urbano por bairro combinando calor real de superfície (satélite) com a falta de sombra arborizada nas ruas.",
    formula:
      "Forno = 0,45 × Norm(LST_mediana; 38–52°C) + 0,20 × Norm(LST_p90; 40–55°C) + 0,35 × (100 − (0,5 × Arborização + 0,5 × Arborização_5+))",
    whatCounts:
      "Participam do ranking os 120 bairros oficiais com pixel térmico válido na passagem limpa (0% nuvem) de 10/09/2025 e ao menos 50 domicílios no Censo 2022. A régua fixa (38–52°C e 40–55°C) permite acompanhar evoluções futuras sem distorção.",
    limitations:
      "Temperatura de superfície (LST, medida às ~10h15) reflete o aquecimento de telhados, asfalto e solo exposto — é sempre maior que a temperatura do ar à sombra. Santa Rosa (2 domicílios) e Redonda (22 domicílios) ficam fora do ranking por amostra reduzida; Árvores Verdes não teve pixel válido na cena.",
  },
  risco_duplo: {
    id: "risco_duplo",
    title: "Risco Térmico Duplo (Calor × Idosos 60+)",
    source: "NASA/USGS Landsat 9 + IBGE Censo 2022 (Tabelas 9923 e 10171)",
    sourceUrl: "https://servicodados.ibge.gov.br/api/v3/agregados/9923",
    tableCode: "Índice de Forno (60%) + % População 60+ anos (40%)",
    shortDefinition:
      "Identifica bairros onde calor urbano elevado coincide com maior concentração de moradores idosos (60 anos ou mais), grupo mais vulnerável a estresse térmico.",
    formula:
      "Risco Duplo = 0,60 × Índice_de_Forno + 0,40 × Norm(%_Idosos_60+; 0–30%)",
    whatCounts:
      "Cruza o Índice de Forno do bairro com a proporção real de residentes de 60+ anos no Censo 2022 (que varia de 3,5% a 30,1% em Teresina).",
    limitations:
      "Não incorpora renda domiciliar, acesso a ar-condicionado ou comorbidades individuais. É um indicador territorial de prioridade para sombreamento urbano e atenção básica.",
  },
  comparador_bairros: {
    id: "comparador_bairros",
    title: "Comparador térmico bairro a bairro",
    source: "NASA/USGS Landsat 9 (10/09/2025) + IBGE Censo 2022",
    sourceUrl: "https://servicodados.ibge.gov.br/api/v3/agregados/10171",
    tableCode: "Diferença direta (Bairro A − Bairro B) na mesma passagem orbital",
    shortDefinition:
      "Compara simultaneamente dois bairros de Teresina medidos no mesmo minuto pelo satélite Landsat 9 e no mesmo Censo Demográfico do IBGE.",
    formula: "Δ = Valor(Bairro A) − Valor(Bairro B)",
    whatCounts:
      "Índice de Forno, temperatura mediana e p90 de superfície, cobertura arborizada (1+ e 5+ árvores no entorno), déficit de sombra, % de idosos 60+ e Risco Duplo.",
    limitations:
      "Bairros com áreas extensas de solo exposto ou pista (ex.: Aeroporto) elevam a mediana térmica mesmo quando as quadras residenciais têm árvores.",
  },
  climatologia_bro: {
    id: "climatologia_bro",
    title: "Climatologia Mensal & B-R-O Bró",
    source: "Open-Meteo ERA5/Reanalysis — Teresina (-5.09, -42.80 · 2023–2026)",
    sourceUrl: "https://archive-api.open-meteo.com/v1/archive",
    tableCode: "Médias mensais diárias de Tmáx do ar (2m) e dias ≥ 36°C / ≥ 38°C",
    shortDefinition:
      "Mostra o ciclo térmico do ar ao longo do ano em Teresina, destacando os quatro meses do B-R-O Bró (setembro, outubro, novembro e dezembro).",
    formula:
      "Média mensal das máximas diárias (2023–2026) e contagem média anual de dias com Tmáx ≥ 36°C",
    whatCounts:
      "Série diária completa de temperatura máxima do ar a 2m, umidade relativa e precipitação acumulada.",
    limitations:
      "Grade de reanálise (~9 km) representa o clima da sede urbana, suavizando microclimas extremos de ruas asfaltadas ou margens de rio.",
  },
  wrapped_ambiental: {
    id: "wrapped_ambiental",
    title: "Card Wrapped Ambiental",
    source: "Landsat 9 + IBGE Censo 2022 + MapBiomas Coleção 11",
    sourceUrl: "https://www.teresinapedia.online/ambiente/data/manifest.json",
    tableCode: "Síntese compartilhável em PNG 2×",
    shortDefinition:
      "Resume em um cartão visual pronto para compartilhamento o perfil térmico e arbóreo do bairro selecionado comparado à mediana de Teresina.",
    formula: "Delta térmico = LST_bairro − Mediana_Teresina (45,9°C)",
    whatCounts:
      "Índice de Forno, temperatura de superfície, arborização no entorno, risco térmico para idosos 60+ e contexto de 41 anos de expansão urbana.",
    limitations:
      "Para bairros inelegíveis no ranking (< 50 domicílios ou sem pixel térmico), o cartão exibe explicitamente o aviso metodológico.",
  },
  focos_inpe: {
    id: "focos_inpe",
    title: "Focos de Calor — Satélite de Referência INPE",
    source: "INPE BDQueimadas (CSVs Anuais 2016–2025 + GeoServer WFS 2026)",
    sourceUrl: "https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/anual/",
    tableCode: "Satélite de Referência AQUA_M-T (eh_satelite_referencia = true)",
    shortDefinition:
      "Contabiliza focos ativos de fogo detectados pelo satélite de referência oficial do INPE em Teresina (PI), Timon (MA) e entorno imediato (bbox -5,55° a -4,75°; -43,25° a -42,45°).",
    formula:
      "Contagem anual/mensal de registros únicos do satélite de referência por município/escopo",
    whatCounts:
      "Todos os focos de calor do satélite de referência (AQUA_M-T) de 2016 até a última data disponível em 2026, garantindo comparabilidade exata entre anos.",
    limitations:
      "O satélite de referência (pixel nominal de ~1 km) é a régua padrão do INPE para comparar anos, mas subestima queimadas urbanas pequenas (< 30 m), queimadas rápidas fora do horário de passagem (~13h30 local) ou encobertas por nuvens densas.",
  },
  rosa_ventos: {
    id: "rosa_ventos",
    title: "Rosa dos Ventos Real de Teresina (16 setores)",
    source: "Open-Meteo Archive API (Vento diário a 10m · 2023–2026)",
    sourceUrl: "https://archive-api.open-meteo.com/v1/archive",
    tableCode: "wind_direction_10m_dominant & wind_speed_10m_max (1.450 dias)",
    shortDefinition:
      "Distribui a direção dominante de onde sopra o vento de superfície em Teresina nos 16 pontos cardeais, separando o regime anual do regime do B-R-O Bró (set–dez).",
    formula:
      "Frequência (%) = (Dias com vento dominante no setor / Dias válidos) × 100; Vetor de transporte = (Origem + 180°) mod 360°",
    whatCounts:
      "Série diária de 01/01/2023 a 20/12/2026 em Teresina (-5,0892, -42,8019), agrupando cada dia no setor de 22,5° correspondente.",
    limitations:
      "A convenção meteorológica indica de ONDE o vento vem (ex.: NE = sopra de Nordeste em direção a Sudoeste). Ventos de superfície a 10m podem divergir de plumas em altitudes mais elevadas.",
  },
  exposicao_fumaca: {
    id: "exposicao_fumaca",
    title: "Estimativa Direcional de Fumaça por Zona",
    source: "Cruzamento geométrico INPE BDQueimadas (2020–2026) × Vento Open-Meteo",
    sourceUrl: "https://terrabrasilis.dpi.inpe.br/queimadas/situacao-atual/",
    tableCode: "Score geométrico barlavento (raio ≤ 45 km, peso direcional B-R-O Bró)",
    shortDefinition:
      "Estima qual zona urbana de Teresina fica mais frequentemente a sotavento (na rota do vento) dos focos de queimadas registrados no B-R-O Bró.",
    formula:
      "Score(Zona) = Σ [ FreqVento(azimute Zona→Foco) / (1 + dist_km / 10) ], normalizado para 0–100 (máximo = 100)",
    whatCounts:
      "Focos reais do B-R-O Bró (2020–2026) em até 45 km do centroide populacional de cada zona, ponderados pela frequência real de vento do B-R-O Bró soprando daquela direção.",
    limitations:
      "IMPORTANTE: trata-se de estimativa direcional baseada em vento de superfície (10m) e posição dos focos — NÃO é um modelo atmosférico químico de dispersão de PM2,5 nem substitui estações de qualidade do ar.",
  },
  mapbiomas_cobertura: {
    id: "mapbiomas_cobertura",
    title: "Cobertura e Uso da Terra (MapBiomas Coleção 11)",
    source: "MapBiomas Brasil — Coleção 11 (1985–2025 · 30 metros)",
    sourceUrl: "https://brasil.mapbiomas.org/estatisticas/",
    tableCode: "Tabela Municipal Oficial COVERAGE_11 · IBGE 2211001 (Teresina - PI)",
    shortDefinition:
      "Mapeamento anual por satélite Landsat (30m) da evolução de toda a área municipal de Teresina (139,1 mil hectares) entre 1985 e 2025.",
    formula:
      "Área (ha) e participação (%) por macro-classe: Urbana, Vegetação Nativa (Floresta + Savana + Campo), Agropecuária (Pastagem + Lavoura + Mosaico), Corpos d'Água e Outras.",
    whatCounts:
      "Todos os 41 anos consecutivos da Coleção 11 para o polígono municipal oficial de Teresina (zona urbana + rural) e comparativo de Timon-MA (2112209). Equivalência em campos de futebol usa padrão FIFA (0,714 ha).",
    limitations:
      "Por abranger todo o município (incluindo zona rural), a área urbanizada representa ~14% do total em 2025, mas concentra >94% da população. Pequenas variações interanuais em água e vegetação podem refletir ciclos de seca ou cobertura de nuvens.",
  },
  mapbiomas_evolucao: {
    id: "mapbiomas_evolucao",
    title: "Comparador Histórico de 41 Anos (1985–2025)",
    source: "MapBiomas Brasil — Coleção 11 (IBGE 2211001 e 2112209)",
    sourceUrl: "https://plataforma.brasil.mapbiomas.org/",
    tableCode: "Variação absoluta (ha), pontos percentuais (p.p.) e fator multiplicador",
    shortDefinition:
      "Calcula quanto cada classe territorial cresceu ou encolheu entre quaisquer dois anos escolhidos no slider temporal.",
    formula:
      "Δha = Área(Ano B) − Área(Ano A) · Fator Urbano = Urbana(Ano B) / Urbana(Ano A)",
    whatCounts:
      "Comparação direta entre dois anos da série anual oficial de 1985 a 2025, além do detalhamento por subclasse (nível 3) e do comparativo metropolitano com Timon-MA.",
    limitations:
      "A série mede saldo líquido anual entre classes (estoque por ano), não matrizes de transição pixel a pixel de qual cobertura exata virou loteamento.",
  },
};
