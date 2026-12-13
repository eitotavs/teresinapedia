export interface MetricDoc {
  id: string;
  title: string;
  shortDefinition: string;
  formula: string;
  source: string;
  tableCode: string;
  whatCounts: string;
  limitations: string;
  sourceUrl?: string;
}

const IBGE_10171_URL = "https://servicodados.ibge.gov.br/api/v3/agregados/10171";
const IBGE_9923_URL = "https://servicodados.ibge.gov.br/api/v3/agregados/9923";
const INFODENGUE_URL = "https://info.dengue.mat.br/alerta/2211001/dengue";
const OPEN_METEO_URL = "https://open-meteo.com/en/docs";

export const METRIC_DOCS: Record<string, MetricDoc> = {
  indice_urbano: {
    id: "indice_urbano",
    title: "IQV-THE v1.0 — Qualidade de Vida de Teresina (0–100 · 5 Pilares)",
    shortDefinition:
      "Índice territorializado construído pelo protocolo OCDE/JRC (2008) com 16 indicadores reais e não-redundantes em 5 pilares independentes: Saneamento & Saúde Ambiental (30%), Clima B-R-O Bró (25%), Acessibilidade (15%), Infra & Mobilidade (15%) e Educação (15%). Faixas: Alto (≥ 65), Médio-Alto (55–64,9), Médio-Baixo (45–54,9) e Crítico (< 45).",
    formula:
      "Intra-pilar: média aritmética ponderada com balizas fixas (goalposts: esgoto 0,65×rede+0,35×adequado; LST 38–52 °C inv.; moradores 2,5–4,5 inv.; ônibus 0–25%; ciclovia 0–15%; alfabetização 75–100%). Inter-pilares: média geométrica ponderada P1^0,30 × P2^0,25 × P3^0,15 × P4^0,15 × P5^0,15 (piso ε = 1,0).",
    source: "IBGE Censo 2022 (Domicílios, Alfabetização, Entorno 10171) + NASA/USGS Landsat 9",
    tableCode: "IQV-THE v1.0 · 121 bairros elegíveis (≥ 50 domicílios e 5 pilares sem sigilo IBGE)",
    whatCounts:
      "1) Saneamento & Saúde Ambiental (30%): esgoto escalonado (45%), água rede (20%), coleta de lixo (15%), banheiro exclusivo (10%) e conforto habitacional (10%). 2) Clima B-R-O Bró (25%): calor de superfície Landsat 9 (50%), sombra densa 5+ árvores (30%) e arborização 1+ (20%). 3) Acessibilidade (15%): calçada livre (45%), rampa (35%) e calçada (20%). 4) Infra & Mobilidade (15%): bueiro (35%), asfalto (25%), iluminação (15%), ônibus (15%) e ciclovia (10%). 5) Educação (15%): alfabetização 15+ (50%) e responsáveis (50%) na régua 75–100%.",
    limitations:
      "Santa Rosa (2 domicílios / sigilo IBGE) e Redonda (22 domicílios) ficam fora do ranking competitivo por amostra insuficiente; Árvores Verdes é elegível com selo de clima parcial (sem pixel Landsat). A régua 75–100% em Educação dá contraste entre bairros (84%–100%), logo a nota do pilar difere do % bruto. Renda, CNES completo auditado e IDEB entram na v2.0.",
    sourceUrl: IBGE_10171_URL,
  },

  esgoto_rede_pct: {
    id: "esgoto_rede_pct",
    title: "Esgoto ligado à rede geral (%)",
    shortDefinition:
      "Percentual de domicílios ocupados com esgotamento sanitário ligado à rede geral, rede pluvial ou fossa ligada à rede.",
    formula: "(V00309 + V00310) ÷ domicílios ocupados × 100",
    source: "IBGE — Censo Demográfico 2022 (Agregados por Bairro)",
    tableCode: "Domicílios Parte 2 · Variáveis V00309 + V00310",
    whatCounts:
      "Domicílios atendidos efetivamente por rede coletora pública de esgoto. Com média de 41,1% em Teresina, é um dos maiores indicadores de desigualdade entre bairros.",
    limitations:
      "Não soma fossas sépticas não ligadas à rede nem fossas rudimentares.",
    sourceUrl: "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/",
  },

  agua_rede_pct: {
    id: "agua_rede_pct",
    title: "Água encanada · Rede geral (%)",
    shortDefinition:
      "Percentual de domicílios particulares permanentes ocupados abastecidos principalmente pela rede geral de distribuição de água.",
    formula: "V00111 ÷ domicílios ocupados × 100",
    source: "IBGE — Censo Demográfico 2022 (Agregados por Bairro)",
    tableCode: "Domicílios Parte 2 · Variável V00111",
    whatCounts:
      "Domicílios cuja fonte principal de abastecimento é a rede pública geral de água.",
    limitations:
      "Mede conexão à rede, mas não capta intermitência ou faltas pontuais de água.",
    sourceUrl: "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/",
  },

  lixo_coletado_pct: {
    id: "lixo_coletado_pct",
    title: "Coleta regular de lixo (%)",
    shortDefinition:
      "Percentual de domicílios cujo lixo é coletado diretamente no imóvel ou em caçamba de serviço de limpeza.",
    formula: "(V00397 + V00398) ÷ domicílios ocupados × 100",
    source: "IBGE — Censo Demográfico 2022 (Agregados por Bairro)",
    tableCode: "Domicílios Parte 2 · Variáveis V00397 + V00398",
    whatCounts:
      "Domicílios atendidos por coleta regular pública ou contratada.",
    limitations:
      "Não mede frequência semanal da coleta nem coleta seletiva.",
    sourceUrl: "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/",
  },

  alfabetizacao_pct: {
    id: "alfabetizacao_pct",
    title: "Taxa de Alfabetização — 15 anos ou mais (%)",
    shortDefinition:
      "Percentual de moradores com 15 anos ou mais que declararam saber ler e escrever no Censo 2022.",
    formula: "V00900 ÷ (V00900 + V00901) × 100",
    source: "IBGE — Censo Demográfico 2022 (Agregados por Bairro · Alfabetização)",
    tableCode: "Alfabetização · V00900 (sabe ler/escrever) e V00901 (não sabe)",
    whatCounts:
      "População residente de 15 anos ou mais capaz de ler e escrever pelo menos um bilhete simples.",
    limitations:
      "Não mede escolaridade completa; em bairros muito pequenos o dado pode ser suprimido por sigilo estatístico do IBGE.",
    sourceUrl: "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/",
  },

  calcada_livre_pct: {
    id: "calcada_livre_pct",
    title: "Calçada livre de obstáculos (%)",
    shortDefinition:
      "Percentual de domicílios cuja face de quadra NÃO apresenta obstáculos na calçada (degraus, postes no meio, buracos ou barreiras).",
    formula: "100% − obstaculo_calcada_pct (IBGE Tabela 10171 · cat. 72270)",
    source: "IBGE — Censo Demográfico 2022 (Entorno dos Domicílios)",
    tableCode: "Tabela 10171 · inverso da categoria 72270",
    whatCounts:
      "Mede a caminhabilidade real do passeio — diferenciando bairros com calçada utilizável daqueles tomados por barreiras.",
    limitations:
      "Baseado na observação visual do recenseador em 2022 na face da quadra.",
    sourceUrl: IBGE_10171_URL,
  },

  arborizacao_pct: {
    id: "arborizacao_pct",
    title: "Arborização na face de quadra (%)",
    shortDefinition:
      "Percentual de domicílios ocupados cuja face de quadra possui pelo menos uma árvore.",
    formula:
      "(domicílios com 1+ árvore na face de quadra ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 50653 / cat. 200",
    whatCounts:
      "Qualquer árvore existente na calçada, canteiro central ou beira da via na mesma face de quadra do domicílio (ou na face confrontante), registrada em campo pelo recenseador.",
    limitations:
      "Conta uma única muda pequena da mesma forma que uma rua sombreada. Por isso, vale cruzar com o indicador de Arborização densa (5+ árvores).",
    sourceUrl: IBGE_10171_URL,
  },

  arborizacao_5plus_pct: {
    id: "arborizacao_5plus_pct",
    title: "Arborização densa — 5 ou mais árvores (%)",
    shortDefinition:
      "Percentual de domicílios situados em faces de quadra com cinco ou mais árvores — proxy mais fiel de corredor de sombra real no B-R-O Bró.",
    formula:
      "(domicílios em face com 5+ árvores ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72281 / cat. 200",
    whatCounts:
      "Domicílios particulares permanentes ocupados cuja face de quadra concentra 5 ou mais árvores registradas no levantamento urbanístico de 2022.",
    limitations:
      "Não mede espécie, altura da copa nem área foliar; ainda assim, separa ruas com arborização contínua de ruas com árvores isoladas.",
    sourceUrl: IBGE_10171_URL,
  },

  iluminacao_pct: {
    id: "iluminacao_pct",
    title: "Iluminação pública (%)",
    shortDefinition:
      "Percentual de domicílios em trechos de via com ao menos um ponto de iluminação pública.",
    formula:
      "(domicílios com iluminação pública na face de quadra ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72254 / cat. 200",
    whatCounts:
      "Existência física de poste ou luminária pública voltada para a via na face da quadra ou na face oposta.",
    limitations:
      "O levantamento é diurno e observa existência de estrutura, não verificando se a lâmpada está acesa à noite ou se a luminosidade é suficiente.",
    sourceUrl: IBGE_10171_URL,
  },

  asfalto_pct: {
    id: "asfalto_pct",
    title: "Via pavimentada / asfalto (%)",
    shortDefinition:
      "Percentual de domicílios em vias com pavimentação (asfalto, paralelepípedo, concreto ou calçamento).",
    formula:
      "(domicílios em via pavimentada ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72246 / cat. 200",
    whatCounts:
      "Cobertura da via por revestimento asfáltico, concreto, paralelepípedo ou bloco intertravado na frente do domicílio.",
    limitations:
      "Não diferencia asfalto novo de pavimento esburacado ou calçamento irregular, nem capta obras entregues após 2022.",
    sourceUrl: IBGE_10171_URL,
  },

  calcada_pct: {
    id: "calcada_pct",
    title: "Calçada / passeio (%)",
    shortDefinition:
      "Percentual de domicílios em faces de quadra com calçada ou passeio para pedestres.",
    formula:
      "(domicílios com calçada na face de quadra ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72266 / cat. 200",
    whatCounts:
      "Presença de caminho pavimentado reservado à circulação de pedestres junto aos lotes da face de quadra.",
    limitations:
      "Existir calçada não significa que ela seja transitável: em Teresina, 85,9% dos domicílios têm obstáculos na calçada (degraus, postes, buracos ou rampas irregulares).",
    sourceUrl: IBGE_10171_URL,
  },

  obstaculo_calcada_pct: {
    id: "obstaculo_calcada_pct",
    title: "Obstáculo na calçada (%)",
    shortDefinition:
      "Percentual de domicílios cuja calçada possui barreiras que comprometem a circulação livre (quanto maior, pior).",
    formula:
      "(domicílios com calçada com obstáculo ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72270 / cat. 200",
    whatCounts:
      "Degraus abruptos, buracos, postes no meio do passeio, raízes levantadas, rampas de garagem muito inclinadas ou mobiliário bloqueando a passagem livre.",
    limitations:
      "Indica existência de obstáculo na face de quadra, sem classificar gravidade nem distinguir responsabilidade pública e privada do passeio.",
    sourceUrl: IBGE_10171_URL,
  },

  rampa_pct: {
    id: "rampa_pct",
    title: "Rampa para cadeirante (%)",
    shortDefinition:
      "Percentual de domicílios em faces de quadra que dispõem de rampa de acessibilidade na calçada ou esquina.",
    formula:
      "(domicílios com rampa para cadeirante ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72274 / cat. 200",
    whatCounts:
      "Rebaixamento de meio-fio destinado à travessia de pessoas com deficiência ou mobilidade reduzida na face da quadra.",
    limitations:
      "Não audita inclinação máxima ou piso tátil segundo a NBR 9050; registra apenas a presença física da rampa.",
    sourceUrl: IBGE_10171_URL,
  },

  bueiro_pct: {
    id: "bueiro_pct",
    title: "Bueiro / boca de lobo (%)",
    shortDefinition:
      "Percentual de domicílios cuja face de quadra conta com bueiro ou boca de lobo para escoamento de água da chuva.",
    formula:
      "(domicílios com bueiro/boca de lobo ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72250 / cat. 200",
    whatCounts:
      "Abertura na sarjeta ou calçada conectada à rede de drenagem pluvial observada na face de quadra do domicílio.",
    limitations:
      "Drenagem também depende de topografia, galerias na quadra vizinha e limpeza dos bueiros — um bueiro entupido ainda alaga, e uma rua alta pode escoar para outra.",
    sourceUrl: IBGE_10171_URL,
  },

  ponto_onibus_pct: {
    id: "ponto_onibus_pct",
    title: "Ponto de ônibus / van (%)",
    shortDefinition:
      "Percentual de domicílios com parada sinalizada de transporte coletivo na mesma face de quadra.",
    formula:
      "(domicílios com ponto de ônibus na face de quadra ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72258 / cat. 200",
    whatCounts:
      "Placa, abrigo ou sinalização oficial de parada de ônibus ou transporte complementar exatamente na face de quadra.",
    limitations:
      "Percentuais naturalmente baixos (média de 9,2% em Teresina), pois paradas ficam em avenidas e corredores principais — não mede frequência de linhas nem distância a pé.",
    sourceUrl: IBGE_10171_URL,
  },

  ciclovia_pct: {
    id: "ciclovia_pct",
    title: "Ciclovia / ciclofaixa (%)",
    shortDefinition:
      "Percentual de domicílios localizados em face de quadra atendida por ciclovia ou ciclofaixa sinalizada.",
    formula:
      "(domicílios com via sinalizada para bicicletas ÷ total de domicílios no entorno) × 100",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cat. 72262 / cat. 200",
    whatCounts:
      "Faixa exclusiva ou ciclovia fisicamente segregada e sinalizada para bicicletas na via em frente à quadra.",
    limitations:
      "Reflete a malha existente durante a coleta do Censo 2022 (2,6% dos domicílios em Teresina) e não avalia continuidade nem segurança das conexões.",
    sourceUrl: IBGE_10171_URL,
  },

  populacao: {
    id: "populacao",
    title: "População residente (Censo 2022)",
    shortDefinition:
      "Total de moradores residentes em cada um dos 123 bairros oficiais de Teresina segundo a contagem censitária de 2022.",
    formula:
      "Soma direta de pessoas residentes por polígono oficial de bairro (N102) e total municipal (N6[2211001])",
    source: "IBGE — Censo Demográfico 2022 (População e Domicílios)",
    tableCode: "Tabelas 9923 (var. 93, class. 1[6795]) e 9922 (vars. 381 e 5930)",
    whatCounts:
      "Todos os moradores recenseados nos 123 bairros oficiais da malha territorial CD2022 (866.300 habitantes no município, 279.882 domicílios ocupados, média de 3,08 moradores/domicílio).",
    limitations:
      "Fotografia oficial de referência de agosto de 2022; não inclui expansão imobiliária recente nem áreas rurais fora do perímetro dos 123 bairros na soma por bairro.",
    sourceUrl: IBGE_9923_URL,
  },

  deficit_sombra: {
    id: "deficit_sombra",
    title: "Déficit de Sombra & Calor no B-R-O Bró",
    shortDefinition:
      "Recorte analítico que identifica bairros populosos (>= 2.000 habitantes) com menor presença de árvores e de arborização densa (5+ árvores), cruzados com a temperatura real de superfície (Landsat 9).",
    formula:
      "Filtro: população >= 2.000 hab. · Ordenação pela menor arborizacao_pct, cruzando com arborizacao_5plus_pct (Tabela 10171) e temp_superficie_c (Landsat 9)",
    source: "Cruzamento Teresinapédia sobre IBGE Censo 2022 + NASA/USGS Landsat 9",
    tableCode: "Tabelas 9923 + 10171 (cats. 50653 e 72281) + Landsat 9 ST_B10",
    whatCounts:
      "Bairros onde o calor extremo de setembro a dezembro atinge um grande contingente de moradores sem cobertura arbórea na rua.",
    limitations:
      "Combina arborização viária de 2022 com passagem orbital térmica limpa de 10/09/2025 (~10h15 local).",
    sourceUrl: IBGE_10171_URL,
  },

  abismo_esgoto: {
    id: "abismo_esgoto",
    title: "Abismo do Esgoto na Rede (Saneamento)",
    shortDefinition:
      "Bairros populosos (>= 2.000 habitantes) que já têm água encanada quase universal (>= 85%), mas menos de 20% dos domicílios ligados à rede pública de esgoto.",
    formula:
      "Filtro: população >= 2.000 hab. E agua_rede_pct >= 85% E esgoto_rede_pct < 20% · Ordenado pelo menor esgoto_rede_pct",
    source: "IBGE — Censo Demográfico 2022 (Agregados por Bairro · Domicílios Parte 2)",
    tableCode: "Domicílios Parte 2 · V00111 (água), V00309+V00310 (esgoto rede) e V00311 (fossa séptica)",
    whatCounts:
      "Evidencia o contraste estrutural de Teresina: a água chega a 97,5% da cidade, enquanto a rede coletora de esgoto ainda cobre apenas 41,1% dos domicílios.",
    limitations:
      "A coluna 'Adequado' inclui fossas sépticas não ligadas à rede; obras de ampliação do esgotamento posteriores a 2022 não entram nesta foto.",
    sourceUrl: "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/",
  },

  desigualdade_iqv_educacao: {
    id: "desigualdade_iqv_educacao",
    title: "IQV-THE Crítico & Defasagem Educacional",
    shortDefinition:
      "Bairros elegíveis (>= 50 domicílios) na ponta mais vulnerável do IQV-THE v1.0, cruzando a nota global com o Pilar Educação (alfabetização 15+ e responsáveis).",
    formula:
      "Filtro: iqv_elegivel = true · Ordenação crescente pelo IQV-THE v1.0 (destaque para faixa Crítico < 45 e defasagem em P5 Educação)",
    source: "IBGE Censo 2022 (Domicílios, Alfabetização, Entorno 10171) + NASA/USGS Landsat 9",
    tableCode: "IQV-THE v1.0 (5 pilares · 121 bairros elegíveis) + Alfabetização V00900/V00901 e V00984/V00985",
    whatCounts:
      "Mostra onde a vulnerabilidade urbana e a menor taxa de alfabetização se sobrepõem, permitindo priorização territorial objetiva.",
    limitations:
      "Bairros com menos de 50 domicílios (Santa Rosa e Redonda) ficam de fora por critério estatístico. Na v2.0 este recorte incorporará escolas e IDEB do INEP.",
    sourceUrl: IBGE_10171_URL,
  },

  deserto_mobilidade: {
    id: "deserto_mobilidade",
    title: "Deserto de Transporte & Bicicleta (Mobilidade)",
    shortDefinition:
      "Bairros populosos (>= 2.000 habitantes) com menor presença simultânea de pontos de ônibus/van e vias sinalizadas para bicicleta na face de quadra.",
    formula:
      "Filtro: população >= 2.000 hab. · Ordenação crescente por (ponto_onibus_pct + ciclovia_pct), desempatado pela maior população",
    source: "IBGE — Pesquisa Urbanística do Entorno dos Domicílios (Censo 2022)",
    tableCode: "Tabela 10171 · vars. 13544 + 13545 · cats. 72258 (ônibus), 72262 (ciclovia) e 72270 (obstáculo)",
    whatCounts:
      "Identifica bairros onde o morador percorre maiores distâncias a pé (muitas vezes em calçadas obstruídas e sob calor forte) até alcançar um corredor de transporte público ou ciclofaixa.",
    limitations:
      "O Censo mede presença na própria face de quadra — não mede frequência de ônibus, tempo de espera nem número de linhas.",
    sourceUrl: IBGE_10171_URL,
  },

  asfalto_sem_bueiro: {
    id: "asfalto_sem_bueiro",
    title: "Risco de Alagamento (Asfalto sem Bueiro)",
    shortDefinition:
      "Bairros altamente impermeabilizados (asfalto >= 85%) com drenagem quase inexistente (bueiro/boca de lobo <= 10%).",
    formula:
      "Filtro: asfalto_pct >= 85% E bueiro_pct <= 10% · Gap = asfalto_pct − bueiro_pct",
    source: "Cruzamento Teresinapédia sobre IBGE Censo 2022",
    tableCode: "Tabela 10171 (vars. 13544 + 13545 · cats. 72246 e 72250)",
    whatCounts:
      "Bairros onde a chuva intensa encontra solo pavimentado sem captação pluvial visível na quadra, elevando enxurrada e pontos de acúmulo.",
    limitations:
      "Indicador estrutural de infraestrutura, não um mapa hidrológico de cotas de inundação ou ocorrências da Defesa Civil.",
    sourceUrl: IBGE_10171_URL,
  },

  calcada_ilusoria: {
    id: "calcada_ilusoria",
    title: "Calçada Ilusória (Acessibilidade)",
    shortDefinition:
      "Bairros com alta cobertura de calçada (>= 85%), mas dominados por obstáculos no passeio e quase sem rampas para cadeirante (<= 5%).",
    formula:
      "Filtro: calcada_pct >= 85% E rampa_pct <= 5% · Cruzamento com obstaculo_calcada_pct",
    source: "Cruzamento Teresinapédia sobre IBGE Censo 2022",
    tableCode: "Tabela 10171 (vars. 13544 + 13545 · cats. 72266, 72270 e 72274)",
    whatCounts:
      "Mostra a distância entre 'ter calçada no papel' e poder caminhar com segurança com carrinho de bebê, cadeira de rodas ou mobilidade reduzida.",
    limitations:
      "Retrata o levantamento censitário de 2022 na face de quadra; obras pontuais de acessibilidade posteriores não entram nesta foto.",
    sourceUrl: IBGE_10171_URL,
  },

  bro_bro: {
    id: "bro_bro",
    title: "Climatologia & Janela do B-R-O Bró",
    shortDefinition:
      "Perfil mensal de temperatura máxima, umidade relativa e volume de chuva em Teresina, destacando os meses mais quentes (setembro a dezembro).",
    formula:
      "Médias mensais de temp_max, umidade e chuva acumulada + contagem de dias >= 36 °C e >= 38 °C na série 2023–2026",
    source: "Open-Meteo Archive / Forecast + série meteorológica InfoDengue",
    tableCode: "Coordenadas de Teresina: lat -5.0892, lon -42.8019 (IBGE 2211001)",
    whatCounts:
      "Série histórica diária e semanal de temperatura máxima, temperatura média, umidade e precipitação agregadas por mês do calendário.",
    limitations:
      "Representa a malha meteorológica central do município (grade ERA5/Open-Meteo), podendo diferir em 1 °C a 2 °C de microclimas locais ou estações pontuais do INMET.",
    sourceUrl: OPEN_METEO_URL,
  },

  dengue_nowcast: {
    id: "dengue_nowcast",
    title: "Casos Estimados de Dengue (Nowcast)",
    shortDefinition:
      "Estimativa estatística de casos prováveis na semana epidemiológica, corrigindo o atraso natural de digitação das notificações no SINAN.",
    formula:
      "Modelo bayesiano InfoDengue (casos_est com intervalo de credibilidade casos_est_min – casos_est_max) por Semana Epidemiológica",
    source: "InfoDengue (Fiocruz / FGV) — geocode 2211001",
    tableCode: "API alertcity · geocode=2211001 · disease=dengue",
    whatCounts:
      "Combina casos já notificados na semana com o padrão histórico de atraso de notificação de Teresina para antecipar o volume real antes da consolidação final.",
    limitations:
      "Nas 2 a 3 semanas mais recentes o intervalo de incerteza é mais largo e os valores podem ser revisados para cima ou para baixo conforme chegam novas fichas.",
    sourceUrl: INFODENGUE_URL,
  },

  dengue_rt: {
    id: "dengue_rt",
    title: "Número Reprodutivo Efetivo (Rt)",
    shortDefinition:
      "Mede a velocidade instantânea de transmissão da dengue: acima de 1,0 indica aceleração; abaixo de 1,0 indica desaceleração.",
    formula:
      "Razão estimada de novos casos gerados por cada caso ativo (rt) e probabilidade p(Rt > 1) calculadas semanalmente pelo InfoDengue",
    source: "InfoDengue (Fiocruz / FGV) — geocode 2211001",
    tableCode: "API alertcity · campos rt, p_rt1 e nivel (1=Verde a 4=Vermelho)",
    whatCounts:
      "Sinal epidemiológico usado junto com receptividade climática (temperatura e umidade) para definir os níveis de alerta Verde, Amarelo, Laranja e Vermelho.",
    limitations:
      "Em semanas com número absoluto muito baixo de casos, pequenas oscilações podem fazer o Rt variar abruptamente; leia sempre junto com casos estimados e p(Rt > 1).",
    sourceUrl: INFODENGUE_URL,
  },

  tempo_real: {
    id: "tempo_real",
    title: "Clima ao Vivo em Teresina (5 Zonas)",
    shortDefinition:
      "Leitura meteorológica atualizada automaticamente a cada 10 minutos para o centro e as 5 zonas de Teresina.",
    formula:
      "Consulta em lote à API Open-Meteo (temperature_2m, apparent_temperature, relative_humidity_2m, precipitation, wind_speed_10m) com cache de 600s",
    source: "Open-Meteo Forecast API (fallback para último snapshot local)",
    tableCode: "GET /api/live-weather · 5 pontos (Centro, Norte, Sul, Leste, Sudeste) · revalidate=600s",
    whatCounts:
      "Temperatura do ar a 2 m, sensação térmica, umidade relativa, precipitação imediata e velocidade do vento em km/h.",
    limitations:
      "O modelo meteorológico opera em grade regional (~9 km), então pequenas variações entre zonas vizinhas refletem o ar em escala regional — para diferenças rua a rua de solo/asfalto, veja o Mapa Térmico por Satélite (Landsat 9).",
    sourceUrl: OPEN_METEO_URL,
  },

  temp_superficie_c: {
    id: "temp_superficie_c",
    title: "Calor de Superfície no B-R-O Bró (Satélite Landsat 9)",
    shortDefinition:
      "Temperatura real da superfície (asfalto, solo e telhados) medida por satélite em cada bairro de Teresina durante uma manhã limpa do B-R-O Bró.",
    formula:
      "LST (°C) = DN × 0,00341802 + 149,0 − 273,15 · Mediana dos pixels válidos (30 m) dentro do polígono IBGE de cada bairro, mascarando nuvens e rios via QA_PIXEL",
    source: "NASA / USGS Landsat 9 Collection 2 Level-2 (Microsoft Planetary Computer STAC)",
    tableCode: "Banda térmica lwir11 (ST_B10) · Cenas 0% nuvem LC09_L2SP_219063/219064 (10/09/2025, ~10h15 local)",
    whatCounts:
      "Radiação térmica infravermelha emitida diretamente pela superfície urbana (asfalto, telhados, solo exposto e copas de árvores) na mesma passagem orbital de 10/09/2025.",
    limitations:
      "Temperatura de superfície (LST) é sempre mais alta que a temperatura do ar à sombra (ex.: asfalto ao sol chega a 48–52 °C enquanto o ar marca 35–38 °C). Não é um termômetro ao vivo minuto a minuto, e sim o retrato espacial fiel das ilhas de calor de Teresina.",
    sourceUrl: "https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2",
  },
};

export function getMetricDoc(metricId: string): MetricDoc | undefined {
  return METRIC_DOCS[metricId];
}
