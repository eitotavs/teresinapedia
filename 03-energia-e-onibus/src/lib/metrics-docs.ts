export interface MetricDoc {
  title: string;
  formula: string;
  whatCounts: string;
  source: string;
  sourceUrl: string;
  limitations: string;
}

export const METRICS_DOCS = {
  dec_fec: {
    title: "DEC, FEC e Limites Regulatórios (ANEEL)",
    formula:
      "DEC anual = soma das horas sem energia (interrupções ≥ 3 min) por unidade consumidora no ano. FEC anual = soma do número de interrupções ≥ 3 min por UC. Média de Teresina = média ponderada pelo número de consumidores (NumCon) de cada conjunto.",
    whatCounts:
      "Conjuntos elétricos da Equatorial Piauí (CNPJ 06.840.748/0001-89) oficialmente vinculados ao código IBGE 2211001 (Teresina) na tabela ANEEL IndQual Município. O recorte 'Exclusivos de Teresina' isola os conjuntos que atendem apenas a capital; 'Todos' inclui conjuntos compartilhados com municípios vizinhos.",
    source: "ANEEL Dados Abertos — Indicadores Coletivos de Continuidade, Limites e IndQual Município",
    sourceUrl:
      "https://dadosabertos.aneel.gov.br/dataset/indicadores-coletivos-de-continuidade-dec-e-fec",
    limitations:
      "Conjuntos elétricos correspondem a áreas de subestações e não coincidem 1:1 com bairros do IBGE. Em 2024 a ANEEL reconfigurou códigos de conjuntos para o ciclo 2024–2028; séries de IDs diferentes não são fundidas. Além do DEC regular (não programada + programada), a ANEEL contabiliza à parte as horas em Dia Crítico (DECINC), expurgadas do indicador oficial — exibidas separadamente na timeline para transparência. Anos parciais mostram o acumulado dos meses já apurados.",
  },
  apagao_calor: {
    title: "Sazonalidade: Apagão × Clima (B-R-O Bró vs Chuvas)",
    formula:
      "Média mensal de DEC (horas/mês) nos anos completos (2020–2025) ponderada por consumidores nos conjuntos exclusivos de Teresina, pareada mês a mês com temperatura máxima média (°C) e chuva média mensal (mm) do Open-Meteo (2023–2026). Correlação linear de Pearson (r) calculada sobre os 12 meses.",
    whatCounts:
      "Todas as interrupções coletivas apuradas pela ANEEL (programadas, não programadas internas/externas e dias críticos), comparando quadrimestre chuvoso (Jan–Abr), transição (Mai–Ago) e B-R-O Bró (Set–Dez).",
    source: "ANEEL Dados Abertos (DEC mensal) + Open-Meteo Archive (Teresina - PI)",
    sourceUrl: "https://dadosabertos.aneel.gov.br/dataset/indicadores-coletivos-de-continuidade-dec-e-fec",
    limitations:
      "Correlação sazonal mensal (n = 12 meses) mostra associação climática e não prova causa isolada por circuito. Descargas atmosféricas, ventos fortes e quedas de árvores nas chuvas podem coexistir com sobrecarga térmica nos meses mais quentes.",
  },
  compensacao_aneel: {
    title: "Compensações Pagas e Direito na Fatura (REN 1000/2021)",
    formula:
      "Soma mensal dos créditos efetivamente pagos pela Equatorial Piauí aos consumidores (BT, MT e AT, urbano e rural) por transgressão de DIC, FIC, DMIC e DICRI registrados na base de Compensações da ANEEL.",
    whatCounts:
      "Valores em reais (R$) e quantidade de unidades consumidoras-mês compensadas em cada conjunto elétrico vinculado a Teresina.",
    source: "ANEEL Dados Abertos — Compensações de Continuidade (2020–2029) · REN ANEEL nº 1.000/2021",
    sourceUrl:
      "https://dadosabertos.aneel.gov.br/dataset/indicadores-coletivos-de-continuidade-dec-e-fec",
    limitations:
      "O direito à compensação automática na fatura depende dos indicadores individuais (DIC, FIC, DMIC e DICRI) e do EUSDm da sua unidade consumidora, impressos na conta de luz — não apenas do DEC coletivo do conjunto. No cálculo da média real devolvida por fatura compensada, excluímos o mês anômalo 2024-02 (outlier de contagem de UCs na base ANEEL). Este guia é estritamente informativo e não constitui aconselhamento jurídico.",
  },
  espera_sol: {
    title: "Índice Esperar Ônibus no Sol (0–100)",
    formula:
      "Score = 100 × [0,40 × norm(Temp. Superfície Landsat 9) + 0,30 × norm(100 − Arborização IBGE) + 0,20 × norm(100 − Ponto de Ônibus IBGE) + 0,10 × (1 − norm(ln(1 + Paradas OSM/km²)))]. Normalização min-max sobre bairros urbanos elegíveis (população ≥ 500 e dados térmicos/censitários válidos).",
    whatCounts:
      "90% do peso vem de fontes censitárias e satelitais universais (Landsat 9 ST_B10 em 10/09/2025 e IBGE Censo 2022 Tabela 10171); 10% incorpora a densidade espacial de paradas mapeadas no OpenStreetMap. Quanto maior o índice, pior a exposição solar na espera.",
    source: "NASA/USGS Landsat 9 + IBGE Censo 2022 (Tabela 10171) + OpenStreetMap (Overpass API)",
    sourceUrl: "https://servicodados.ibge.gov.br/api/v3/agregados/10171",
    limitations:
      "A temperatura de superfície (LST) mede o calor do chão/asfalto/telhado (~10h15 em dia sem nuvens no B-R-O Bró), superior à temperatura do ar na sombra. Paradas do OSM têm completude colaborativa desigual; por isso, a tag shelter=yes é exibida em separado e NÃO entra no cálculo do índice.",
  },
  cobertura_onibus: {
    title: "Paradas Mapeadas (OSM) & Entorno com Ponto de Ônibus (IBGE)",
    formula:
      "Paradas OSM = contagem de nós/vias com highway=bus_stop ou public_transport=platform (bus=yes/designated), excluindo plataformas ferroviárias, vinculadas aos 123 polígonos IBGE por spatial join (ray-casting). Densidade = paradas / área_km² e paradas por 10 mil habitantes. IBGE = % de domicílios cujo logradouro tem ponto de ônibus identificado no Censo 2022.",
    whatCounts:
      "Infraestrutura física mapeada em Teresina (paradas e terminais dentro dos 123 bairros oficiais do IBGE; pontos fora dos limites urbanos, como Timon-MA, são descartados) e rotas relation[route=bus].",
    source: "OpenStreetMap (Overpass API) + IBGE Censo Demográfico 2022 (Malha CD2022 & Tabela 10171)",
    sourceUrl: "https://www.openstreetmap.org/",
    limitations:
      "Teresina não disponibiliza API pública aberta de GPS em tempo real do Inthegra nem GTFS aberto sem autenticação. Paradas e abrigos do OSM dependem de contribuidores voluntários: 'sem abrigo registrado' significa ausência de tag shelter=yes, não prova de ausência física de cobertura.",
  },
  caminhada_ponto: {
    title: "Caminhada até o Ponto — Calçada Livre, Obstáculos e Rampas (IBGE 2022)",
    formula:
      "Percentual de domicílios cujo logradouro possui calçada (calcada_pct), calçada livre de obstáculos (calcada_livre_pct = 100 − obstaculo_calcada_pct) e rampa de acessibilidade para cadeirantes (rampa_pct) na Tabela 10171 do Censo Demográfico 2022.",
    whatCounts:
      "Características físicas observadas pelos recenseadores do IBGE na face de quadra dos domicílios em todos os 123 bairros oficiais de Teresina, complementadas pela proporção de moradores com 60 anos ou mais (maior vulnerabilidade térmica na espera).",
    source: "IBGE Censo Demográfico 2022 — Tabela 10171 (Características Urbanísticas do Entorno)",
    sourceUrl: "https://servicodados.ibge.gov.br/api/v3/agregados/10171",
    limitations:
      "O Censo mede a presença na face de quadra do domicílio (retrato de 2022), não o trajeto contínuo passo a passo até cada parada. Em Teresina, ter calçada (93,3%) não garante passagem desobstruída: apenas 14,1% das quadras têm calçada livre de obstáculos.",
  },
} as const satisfies Record<string, MetricDoc>;

export type MetricDocKey = keyof typeof METRICS_DOCS;
