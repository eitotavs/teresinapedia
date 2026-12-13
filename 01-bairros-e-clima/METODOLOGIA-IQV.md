# Metodologia Oficial — Índice de Qualidade de Vida de Teresina (`IQV-THE v1.0`)

> **Projeto:** Teresinapédia (`THE em Dados`) · Módulo `01-bairros-e-clima`  
> **Município:** Teresina – PI (IBGE `2211001`)  
> **Cobertura territorial:** 123 bairros oficiais (Malha IBGE CD2022) · **121 elegíveis** ao ranking oficial  
> **Versão:** `v1.0` (Base Censitária + Satélite 100% Auditada)  
> **Status:** Especificação metodológica validada em dados reais (pronta para revisão antes da atualização do pipeline e da interface)

---

## 1. Resumo Executivo

O **Índice de Qualidade de Vida de Teresina (`IQV-THE v1.0`)** é um indicador composto intraurbano (escala `0–100`) concebido sob medida para a realidade socioambiental e climática de Teresina, utilizando **exclusivamente dados públicos abertos, auditáveis e com cobertura territorial consistente por bairro**.

Ao contrário de índices genéricos que replicam fórmulas municipais sem disponibilidade de dados na escala de bairro, o `IQV-THE v1.0`:
- Segue o protocolo estatístico do **Manual OCDE/JRC (2008)** (*Handbook on Constructing Composite Indicators*);
- Incorpora a lente de equidade intraurbana do **IQVU-BH** e a disciplina matemática não-compensatória do **IDH (PNUD)**;
- **Elimina distorções identificadas na auditoria do protótipo anterior** (em especial o viés do recorte incompleto de 17 pontos do CNES, a dupla contagem de água/esgoto, a conversão indevida de sigilo estatístico `X` em `0` e o efeito-teto em variáveis saturadas);
- Dá protagonismo quantitativo aos dois maiores determinantes estruturais da qualidade de vida teresinense: o **déficit histórico de esgotamento sanitário em rede** (41,1% na cidade) e o **estresse térmico extremo no período B-R-O Bró** (superfícies entre 38,8 °C e 51,4 °C medidas por satélite Landsat 9).

### Síntese dos Resultados Validados (121 Bairros Elegíveis)

| Estatística | IQV-THE v1.0 | P1 Saneamento (30%) | P2 Clima (25%) | P3 Acessib. (15%) | P4 Infra (15%) | P5 Educação (15%) |
|---|---:|---:|---:|---:|---:|---:|
| **Média ponderada (população)** | **51,6** | 75,6 | 39,1 | 29,3 | 52,8 | 71,1 |
| **Mediana dos bairros** | **52,5** | 75,8 | 40,8 | 26,6 | 52,8 | 74,4 |
| **Mínimo** | **32,9** | 52,8 | 13,9 | 20,0 | 26,1 | 24,9 |
| **Máximo** | **73,5** | 97,8 | 88,6 | 87,2 | 99,2 | 100,0 |
| **Desvio-padrão (bairros)** | **7,54** | 11,42 | 11,59 | 10,62 | 11,22 | 16,65 |

---

## 2. Auditoria de Dados Públicos Abertos por Bairro em Teresina

### 2.1. Diagnóstico do Protótipo Anterior (Por que reformular?)

A auditoria técnica de `public/data/manifest.json`, `public/data/ibge_censo_2022.json` e dos pipelines `fetch_ibge_qualidade_vida.py` e `fetch_osm_equipamentos.py` revelou **cinco problemas metodológicos críticos** na fórmula anterior de 6 pilares:

1. **Viés severo no recorte do CNES (`cnes_teresina.json`)**: a consulta anterior à API DataSUS retornou apenas **17 estabelecimentos geolocalizados** para toda Teresina — em sua maioria clínicas privadas (odontologia, fisioterapia, otorrino), hospitais de campanha da Covid-19 desativados, o Serviço de Verificação de Óbitos (SVO) e a Rede de Frio, com 4 registros ancorados no centroide genérico do município (`-5,089; -42,802`), e **ausência das UBSs, UPAs e hospitais públicos reais** das zonas Leste, Sul, Sudeste e Norte. Com peso de 20%, esse pilar media na prática *"distância ao Centro"*, inflando artificialmente bairros centrais sem saneamento ou acessibilidade.
2. **Dupla contagem entre pilares**: `agua_rede_pct` e `esgoto` eram contabilizados simultaneamente em *Saúde* e em *Saneamento & Moradia*, violando a independência conceitual dos pilares.
3. **Sigilo estatístico (`X`) convertido em zero**: o bairro **Santa Rosa** (Zona Norte, 9 habitantes e 2 domicílios) possui células suprimidas por sigilo estatístico do IBGE (`X`), que foram convertidas em `0` pelo parser (`parse_num`), produzindo uma nota artificial de `5,7` (#123).
4. **Efeito-teto (*ceiling effect*) sem normalização**: variáveis próximas à universalização — água na rede (mediana 99,1%), coleta de lixo (99,5%), iluminação pública (99,9%), banheiro exclusivo (99,5%) e alfabetização 15+ (amplitude de apenas 84,2% a 100%) — comprimiam a variância e mascaravam gargalos dramáticos como esgoto na rede (0% a 99,3%) e rampas (0% a 90,8%).
5. **Definição incorreta em variável demográfica auxiliar**: o campo `pct_idosos_60plus` somava `V01039 + V01040 + V01041` do arquivo de demografia do Censo 2022; contudo, `V01039` corresponde à faixa de **50 a 59 anos** (resultando em 25,6% em Teresina, quando 60+ é `V01040 + V01041`). Essa variável não entra no `IQV-THE v1.0` e deverá ser corrigida no pipeline de dados.

### 2.2. Inventário Real de Fontes Abertas por Bairro no Piauí

| Dimensão | Fonte Pública Aberta | Granularidade Real em Teresina | Entra no `IQV-THE v1.0`? | Observação Técnica |
|---|---|---|---|---|
| **População e Domicílios** | IBGE Censo 2022 (Tabelas `9923`, `9922` + Malha `PI_bairros_CD2022.gpkg`) | 123 bairros oficiais (100%) | **Sim** | Base de ponderação populacional, elegibilidade e conforto habitacional (`media_moradores`). |
| **Saneamento e Moradia** | IBGE Censo 2022 — Agregados por Bairro (`caracteristicas_domicilio2`) | 123 bairros (122 sem sigilo) | **Sim** | Variáveis `V00111` (água), `V00309/V00310` (esgoto rede), `V00311` (fossa séptica), `V00397/V00398` (lixo), `V00232..V00238` (banheiro exclusivo). |
| **Entorno Urbano e Acessibilidade** | IBGE Censo 2022 — Pesquisa Urbanística do Entorno (Tabela `10171`) | 123 bairros (100%) | **Sim** | Arborização (`50653`, `72281`), asfalto (`72246`), iluminação (`72254`), bueiro (`72250`), calçada (`72266`), obstáculo (`72270`), rampa (`72274`), ônibus (`72258`), ciclovia (`72262`). |
| **Educação Básica (Censo)** | IBGE Censo 2022 — Agregados por Bairro (`alfabetizacao`) | 122 bairros (1 sigilo: Santa Rosa) | **Sim** | `V00900/V00901` (alfabetização 15+ geral) e `V00984/V00985` (alfabetização dos responsáveis pelo domicílio). |
| **Calor Real de Superfície (B-R-O Bró)** | NASA/USGS Landsat 9 C2L2 (`lwir11` / `ST_B10`, Planetary Computer STAC) | 122/123 bairros (falta Árvores Verdes) | **Sim** | Cenas 0% nuvem `LC09_L2SP_219063/219064` (10/09/2025, ~10h15 local), resolução 30 m reamostrada, mediana por polígono IBGE. |
| **Saúde Assistencial (Equipamentos)** | Ministério da Saúde / DataSUS — CNES | Nacional (requer base completa FTP/Base dos Dados + auditoria de coordenadas) | **Roadmap v2.0** | Removido da v1.0 pelo viés dos 17 registros atuais. Na v1.0, Saúde é representada por seus **determinantes ambientais/sanitários** no Pilar 1. |
| **Educação (Escolas / IDEB)** | INEP — Censo Escolar + IDEB georreferenciado | Por escola (requer spatial join por polígono de bairro) | **Roadmap v2.0** | Permitirá adicionar oferta escolar e desempenho (IDEB) ao Pilar 5. |
| **Renda / Trabalho por Bairro** | IBGE Censo 2022 (Setores/Áreas de Ponderação) | Indisponível em Agregados por Bairro no acervo atual | **Roadmap v2.0** | Requer publicação/agregação de rendimento nominal por setor censitário cruzado com polígonos de bairro. |
| **Segurança / Homicídios por Bairro** | SSP-PI | Sem API/base aberta georreferenciada consolidada por bairro | **Fora de escopo** | Só incorporar se houver série pública oficial padronizada e auditável. |
| **Dengue / Clima Diário** | InfoDengue (Fiocruz/FGV) + Open-Meteo | Apenas escala municipal (`2211001`) | **Não (módulo próprio)** | Excelente para monitoramento temporal da cidade, mas sem desagregação oficial por bairro. |

---

## 3. Framework Metodológico: Adaptar um Índice Existente ou Criar um Índice Próprio?

### 3.1. Análise Comparativa de Frameworks Consagrados

| Framework | Escala Original | Dimensões Principais | Por que NÃO adotar 1:1 em Teresina? | O que aproveitamos no `IQV-THE` |
|---|---|---|---|---|
| **IDH / IDHM (PNUD)** | País / Município | Longevidade, Educação (anos de estudo/fluxo), Renda per capita | Não há esperança de vida ao nascer nem PIB/renda per capita oficial por bairro em Teresina; ignora infraestrutura urbana e clima. | **Normalização por balizas normativas fixas (*goalposts*)** e **média geométrica** entre pilares para penalizar desequilíbrios. |
| **IQVU (Belo Horizonte)** | Unidades de Planejamento / Bairros | 10 dimensões (inclui abastecimento, cultura, esportes, segurança, serviços urbanos) | Depende fortemente de cadastros administrativos municipais georreferenciados (Prodabel, IPTU, BHTrans, PMMG) inexistentes em dados abertos em Teresina. | **Enfoque intraurbano orientado à equidade territorial** entre bairros e leitura da infraestrutura de rua. |
| **IPS (Índice de Progresso Social / Imazon)** | País / Município / Território | 3 dimensões, 12 componentes, ~50 indicadores de resultados sociais | Exige dezenas de séries (mortalidade materna, homicídios, ensino superior, direitos individuais) sem cobertura por bairro no Piauí; forçar 50 proxies criaria ruído. | **Separação rigorosa entre insumos redundantes** e foco no bem-estar efetivo do morador. |
| **OCDE Better Life Index** | País / Região | 11 tópicos (renda, emprego, satisfação de vida, balanço trabalho-vida, segurança) | Baseado em pesquisas amostrais de percepção subjetiva (Gallup/PNAD), inviáveis na escala de 123 bairros. | **Manual metodológico OCDE/JRC (2008)** como padrão-ouro de construção estatística (sem dupla contagem, testes de correlação e análise de sensibilidade). |

### 3.2. Decisão Metodológica

Adota-se um **Índice Próprio Territorializado (`IQV-THE v1.0`)**, estruturado segundo os **10 passos do Manual OCDE/JRC (2008)** (*Handbook on Constructing Composite Indicators*), com enfoque intraurbano inspirado no **IQVU-BH** e disciplina matemática inspirada no **IDH**.

Essa escolha evita o "teatro metodológico" de chamar de *IDH* ou *IPS* um índice que não possui renda nem mortalidade por bairro, ao mesmo tempo em que coloca **calor extremo do B-R-O Bró**, **esgotamento sanitário em rede** e **acessibilidade real das calçadas** no centro do diagnóstico urbano de Teresina.

---

## 4. Arquitetura dos 5 Pilares, Indicadores e Justificativa dos Pesos

O `IQV-THE v1.0` organiza **16 indicadores reais e não-redundantes** em **5 pilares independentes** (nenhuma variável entra em mais de um pilar).

### 4.1. Pesos Inter-Pilares e Justificativa Territorial

| # | Pilar | Peso | Papel no `IQV-THE v1.0` e Justificativa para Teresina |
|---|---|---:|---|
| **P1** | **Saneamento & Saúde Ambiental** | **30%** | Maior peso do índice. O saneamento básico é o principal determinante ambiental de saúde pública (OMS/OPAS) — reduzindo doenças de veiculação hídrica, vetores (arboviroses) e insalubridade domiciliar. Em Teresina, apenas **41,1%** dos domicílios têm esgoto ligado à rede geral (variando de 0% a 99,3% entre bairros), sendo o eixo de maior desigualdade estrutural. Na v1.0, assume a dimensão sanitária de saúde até a entrada do CNES completo na v2.0. |
| **P2** | **Clima & Conforto Térmico (B-R-O Bró)** | **25%** | Segundo maior peso — assinatura territorial de Teresina. Capital mais quente do Brasil no quadrimestre setembro–dezembro (B-R-O Bró), apresenta amplitude térmica de **12,6 °C** na superfície medida por satélite Landsat 9 entre bairros (38,8 °C a 51,4 °C) e apenas **20,4%** dos domicílios com arborização densa (5+ árvores). Estatisticamente, é o pilar mais ortogonal aos demais ($r = 0{,}11\text{–}0{,}15$), capturando vulnerabilidade climática invisível em índices tradicionais. |
| **P3** | **Acessibilidade & Caminhabilidade** | **15%** | Embora 93,3% dos domicílios tenham calçada "no papel", **85,9%** convivem com obstáculos no passeio (degraus, buracos, postes) e apenas **12,6%** têm rampa para cadeirante. Sob calor extremo, caminhar em calçadas bloqueadas e sem acessibilidade exclui idosos, crianças, pessoas com deficiência e trabalhadores que dependem do deslocamento a pé. |
| **P4** | **Infraestrutura & Mobilidade Urbana** | **15%** | Avalia a funcionalidade básica da rua e a conexão urbana: drenagem pluvial (bueiros em apenas 20,1% das faces, crítico para alagamentos no período chuvoso jan–mai), pavimentação, iluminação pública e acesso a corredores de transporte coletivo e ciclovias. |
| **P5** | **Educação & Capital Humano** | **15%** | Mede a base educacional e atua como proxy censitária de capital humano e vulnerabilidade socioeconômica familiar (via alfabetização geral 15+ e alfabetização dos responsáveis pelo domicílio). Mantém peso contido em **15%** na v1.0 por refletir apenas alfabetização (sem escolaridade completa nem IDEB), devendo ganhar peso ou profundidade na v2.0. |

### 4.2. Composição Intra-Pilar e Balizas Normativas Fixas (*Goalposts*)

Para neutralizar o **efeito-teto** em variáveis quase universalizadas e evitar distorções em variáveis estruturalmente limitadas a avenidas (ônibus e ciclovias), aplicam-se **balizas normativas fixas** (estilo IDH) — estáveis no tempo e independentes do desempenho momentâneo de outros bairros:

| Pilar (Peso) | Indicador | Fonte / Campo JSON | Peso Intra-Pilar | Regra de Normalização (0–100) | Justificativa da Baliza / Peso Interno |
|---|---|---|---:|---|---|
| **P1. Saneamento & Saúde Ambiental (30%)** | Esgotamento sanitário escalonado | `esgoto_rede_pct` e `esgoto_adequado_pct` | **45%** | $0{,}65 \cdot \text{Esg}_{\text{rede}} + 0{,}35 \cdot \text{Esg}_{\text{adeq}}$ | Equivale a **100 pts** para rede geral, **35 pts** para fossa séptica não ligada à rede e **0 pt** para fossa rudimentar/vala. Impede que água/lixo ~99% mascarem a falta de rede coletora. |
| | Água encanada (rede geral) | `agua_rede_pct` | **20%** | Direta `0–100%` | Cobertura essencial de abastecimento público. |
| | Coleta regular de lixo | `lixo_coletado_pct` | **15%** | Direta `0–100%` | Prevenção de vetores (dengue/chikungunya) e salubridade da rua. |
| | Banheiro de uso exclusivo | `banheiro_exclusivo_pct` | **10%** | Direta `0–100%` | Indicador censitário de dignidade sanitária intradomiciliar. |
| | Conforto / adensamento habitacional | `media_moradores` | **10%** | Invertida: $\le 2{,}5 \to 100$; $\ge 4{,}5 \to 0$ | Menor superlotação domiciliar reduz risco epidemiológico e térmico interno. |
| **P2. Clima & Conforto Térmico (25%)** | Conforto térmico real (Landsat 9 LST) | `temp_superficie_c` | **50%** | Invertida: $\le 38{,}0\text{ °C} \to 100$; $\ge 52{,}0\text{ °C} \to 0$ | Medição física direta da ilha de calor urbana no B-R-O Bró (faixa real de Teresina: 38,8 °C a 51,4 °C). |
| | Arborização densa (5+ árvores/face) | `arborizacao_5plus_pct` | **30%** | Direta `0–100%` | Proxy fiel de corredor contínuo de sombra na rua (mediana 18,0%). |
| | Arborização viária (1+ árvore/face) | `arborizacao_pct` | **20%** | Direta `0–100%` | Cobertura arbórea básica na face de quadra. |
| **P3. Acessibilidade & Caminhabilidade (15%)** | Calçada livre de obstáculos | `calcada_livre_pct` | **45%** | Direta `0–100%` ($100 - \text{obstáculo}$) | Principal gargalo de caminhabilidade em Teresina (mediana de apenas 8,2% livre!). |
| | Rampa para cadeirante | `rampa_pct` | **35%** | Direta `0–100%` | Acessibilidade universal na travessia (mediana 7,0%). |
| | Existência de calçada / passeio | `calcada_pct` | **20%** | Direta `0–100%` | Pré-condição física (já em 93,3% na cidade; peso menor evita "calçada ilusória"). |
| **P4. Infraestrutura & Mobilidade (15%)** | Drenagem pluvial (bueiro/boca de lobo) | `bueiro_pct` | **35%** | Direta `0–100%` | Mitigação de alagamentos e enxurradas (alta variância: mediana 18,5%, DP 21,2 pp). |
| | Via pavimentada / asfalto | `asfalto_pct` | **25%** | Direta `0–100%` | Trafegabilidade e controle de poeira/lama. |
| | Iluminação pública | `iluminacao_pct` | **15%** | Direta `0–100%` | Segurança viária e uso noturno do espaço urbano (peso menor pela saturação em 98,6%). |
| | Acesso a ponto de ônibus/van | `ponto_onibus_pct` | **15%** | Meta urbana: $0\% \to 0$; $\ge 25\% \to 100$ | Paradas ficam em corredores/avenidas (mediana 8,2%; P75 14,6%); teto de 25% representa cobertura excelente de quadras. |
| | Malha cicloviária (ciclovia/ciclofaixa) | `ciclovia_pct` | **10%** | Meta urbana: $0\% \to 0$; $\ge 15\% \to 100$ | Mobilidade ativa estruturada em corredores (mediana 0,5%; P75 4,0%); teto realista de 15%. |
| **P5. Educação & Capital Humano (15%)** | Alfabetização geral (15+ anos) | `alfabetizacao_pct` | **50%** | Piso normativo: $\le 75\% \to 0$; $100\% \to 100$ | Remove a compressão artificial (faixa real 84,2%–100%) mantendo escala fixa comparável no tempo. |
| | Alfabetização dos responsáveis | `alfabetizacao_resp_pct` | **50%** | Piso normativo: $\le 75\% \to 0$; $100\% \to 100$ | Captura vulnerabilidade socioeducacional dos chefes de domicílio (faixa real 78,2%–100%). |

---

## 5. Formulação Matemática, Elegibilidade e Faixas de Classificação

### 5.1. Normalização Linear com Balizas Fixas (*Clipping* em $[0, 100]$)

Para um indicador $x$ de polaridade positiva ("quanto maior, melhor") com balizas $[L, U]$:

$$s(x) = \text{clip}_{[0,100]}\!\left(\frac{x - L}{U - L} \times 100\right)$$

Para um indicador $x$ de polaridade negativa ("quanto menor, melhor" — `temp_superficie_c` e `media_moradores`):

$$s(x) = \text{clip}_{[0,100]}\!\left(\frac{U - x}{U - L} \times 100\right)$$

### 5.2. Agregação Híbrida (Estilo IDH)

1. **Intra-pilar (média aritmética ponderada):** permite compensação técnica entre indicadores complementares do mesmo domínio (reponderando proporcionalmente caso algum subindicador esteja ausente):
   $$P_k = \frac{\sum_{j \in k} \alpha_{k,j} \, s_{k,j}}{\sum_{j \in k} \alpha_{k,j}}$$

2. **Inter-pilares (média geométrica ponderada com piso suave $\epsilon = 1{,}0$):** penaliza desequilíbrios graves entre dimensões distintas (ex.: bairro saneado, porém excessivamente quente e inacessível), sem colapsar o índice inteiro para zero:
   $$\text{IQV-THE} = \prod_{k=1}^{5} \max(1{,}0,\ P_k)^{w_k}, \quad \text{com } w = (0{,}30;\ 0{,}25;\ 0{,}15;\ 0{,}15;\ 0{,}15)$$

3. **Agregação por Zona Administrativa e Município:** média ponderada pela **população residente** dos bairros elegíveis ($\sum \text{pop}_i \cdot \text{IQV}_i / \sum \text{pop}_i$), evitando que um bairro com 400 moradores pese o mesmo que Angelim (43.092) ou Itararé (31.857).

### 5.3. Regras de Elegibilidade e Dados Faltantes

- **Sigilo estatístico do IBGE (`X`, `..`, `...`, `-`)**: deve ser tratado **sempre como `null`**, jamais convertido em `0`.
- **Critério de elegibilidade ao ranking competitivo**:
  1. Mínimo de **50 domicílios particulares permanentes ocupados**; **e**
  2. Cobertura válida em **todos os 5 pilares** ($P_1$ a $P_5$ não-nulos).
- **Aplicação prática em Teresina (123 bairros oficiais $\to$ 121 elegíveis):**
  - **Santa Rosa (Norte — 9 hab., 2 domicílios):** inelegível por amostra minúscula e sigilo estatístico IBGE (`alfabetizacao_pct = null` e variáveis de domicílio suprimidas). Permanece no mapa com selo *"Amostra insuficiente / Sigilo IBGE"*.
  - **Redonda (Sudeste — 72 hab., 22 domicílios):** inelegível pelo critério mínimo de 50 domicílios (alta instabilidade amostral). Permanece no mapa com nota informativa.
  - **Árvores Verdes (Leste — 2.258 hab., 654 domicílios):** elegível, com cobertura completa nos dados do IBGE e ausência pontual de pixel válido no Landsat 9 (`temp_superficie_c = null`). Seu Pilar 2 é calculado por reponderação proporcional de `arborizacao_5plus_pct` (60%) e `arborizacao_pct` (40%), exibindo selo explícito de *"Cobertura parcial no Pilar Clima"*. *(Na Seção 7, demonstra-se que mesmo imputando a temperatura mediana dos 5 bairros vizinhos — 46,2 °C — o bairro permanece na mesma 121ª posição.)*

### 5.4. Faixas Interpretativas do `IQV-THE v1.0`

| Faixa | Intervalo | Bairros Elegíveis | % Bairros | População Residente | % População | Leitura Urbana |
|---|---|---:|---:|---:|---:|---|
| **Alto** | $\ge 65{,}0$ | 8 | 6,6% | 40.721 | 5,2% | Alta cobertura de esgoto na rede, arborização/conforto térmico acima da média e boa caminhabilidade. |
| **Médio-Alto** | $55{,}0\text{–}64{,}9$ | 34 | 28,1% | 142.907 | 18,1% | Infraestrutura consolidada com 1 ou 2 gargalos específicos (geralmente calor B-R-O Bró ou acessibilidade). |
| **Médio-Baixo** | $45{,}0\text{–}54{,}9$ | 68 | 56,2% | 554.987 | 70,4% | Maioria da população teresinense: déficit relevante de esgoto em rede, pouca sombra densa e calçadas obstruídas. |
| **Crítico** | $< 45{,}0$ | 11 | 9,1% | 50.022 | 6,3% | Sobreposição severa de vulnerabilidades: quase sem rede de esgoto, ilhas de calor intensas, baixa acessibilidade e/ou déficit educacional. |

---

## 6. Validação Empírica nos Dados Reais de Teresina

### 6.1. Desempenho por Zona Administrativa (Média Ponderada pela População)

| Zona | Bairros Elegíveis | População | IQV-THE v1.0 | Índice Antigo | P1 Saneam. | P2 Clima | P3 Acessib. | P4 Infra | P5 Educ. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Centro** | 23 | 95.857 | **56,1** | 68,4 | 82,4 | 39,8 | 30,7 | 60,9 | 81,1 |
| **Leste** | 29 | 191.022 | **55,2** | 63,3 | 80,9 | 43,8 | 34,2 | 49,0 | 72,9 |
| **Norte** | 27 | 189.514 | **51,1** | 61,1 | 75,5 | 39,0 | 27,4 | 57,5 | 66,3 |
| **Sudeste** | 18 | 133.009 | **49,3** | 58,1 | 75,2 | 35,9 | 27,6 | 48,5 | 69,6 |
| **Sul** | 24 | 179.235 | **47,7** | 59,3 | 66,9 | 36,3 | 26,5 | 50,6 | 70,1 |
| **Teresina (Total Elegível)** | **121** | **788.637** | **51,6** | **61,6** | **75,6** | **39,1** | **29,3** | **52,8** | **71,1** |

**Leitura territorial:** Ao eliminar o viés do CNES centralizado, a vantagem artificial de 5,1 pontos do Centro sobre a Zona Leste cai para apenas **0,9 ponto** (`56,1` vs. `55,2`), refletindo a realidade urbana: o Centro lidera em infraestrutura antiga (bueiros/asfalto) e educação, enquanto a Zona Leste lidera em conforto térmico (`P2 = 43,8`) e acessibilidade (`P3 = 34,2`). Já a **Zona Sul** aparece como a região mais vulnerável (`47,7`), puxada principalmente pelo menor índice de saneamento em rede (`P1 = 66,9`, apenas 20,4% de esgoto na rede).

### 6.2. Validação dos 10 Melhores Bairros (Top 10 · `IQV-THE v1.0`)

| Rank | Antigo | $\Delta$ | Bairro | Zona | Pop. | **IQV-THE** | P1 San. | P2 Cli. | P3 Ace. | P4 Inf. | P5 Edu. | Esg. Rede | LST (°C) |
|---:|---:|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **1** | 1 | `0` | **Jóquei** | Leste | 6.827 | **73,5** | 95,8 | 56,5 | 63,2 | 57,8 | 99,3 | 99,2% | 45,1 |
| **2** | 13 | `+11` | **Tabajaras** | Leste | 1.152 | **73,0** | 89,2 | 72,0 | 53,8 | 53,3 | 93,0 | 89,2% | 44,7 |
| **3** | 29 | `+26` | **Recanto das Palmeiras** | Leste | 2.337 | **70,9** | 94,2 | 61,3 | 64,8 | 41,1 | 96,7 | 83,4% | 42,9 |
| **4** | 2 | `-2` | **Frei Serafim** | Centro | 2.214 | **70,8** | 96,0 | 46,3 | 54,9 | 73,0 | 98,2 | 98,0% | 45,2 |
| **5** | 3 | `-2` | **São Cristóvão** | Leste | 4.982 | **70,3** | 94,8 | 50,9 | 56,2 | 60,8 | 95,5 | 94,6% | 45,5 |
| **6** | 5 | `-1` | **Fátima** | Leste | 8.236 | **67,7** | 96,2 | 52,7 | 47,2 | 51,8 | 95,7 | 97,4% | 44,9 |
| **7** | 24 | `+17` | **Uruguai** | Leste | 7.581 | **67,0** | 90,6 | 66,7 | 39,0 | 50,3 | 85,0 | 74,0% | 43,3 |
| **8** | 16 | `+8` | **Horto** | Leste | 7.392 | **65,7** | 96,3 | 49,2 | 50,9 | 45,8 | 91,7 | 95,4% | 44,7 |
| **9** | 12 | `+3` | **Acarapé** | Norte | 2.499 | **64,3** | 94,5 | 47,1 | 31,1 | 72,1 | 91,8 | 91,3% | 45,5 |
| **10** | 27 | `+17` | **Santa Isabel** | Leste | 8.337 | **64,1** | 97,8 | 40,8 | 48,4 | 52,2 | 95,3 | 97,6% | 46,0 |

**Análise qualitativa do Top 10:**
- **Coerência urbanística elevada**: o Top 10 reúne o eixo nobre e mais bem dotado da Zona Leste (**Jóquei, Tabajaras, Recanto das Palmeiras, São Cristóvão, Fátima, Uruguai, Horto, Santa Isabel**), o bairro consolidado do Centro (**Frei Serafim**) e o polo bem estruturado da Zona Norte (**Acarapé**). Logo na sequência (#11 a #15) surgem **Noivos (63,9)**, **Matinha (63,8)**, **Cristo Rei (63,5)**, **Embrapa (63,3)** e **Morada do Sol (62,8)**.
- **Correção real do viés do CNES**: **Recanto das Palmeiras** (+26 posições: 83,4% esgoto, 42,9 °C — um dos microclimas mais amenos da cidade — e 79,0% de calçada livre), **Uruguai** (+17: 43,3 °C e 65,1% de sombra densa), **Santa Isabel** (+17: maior saneamento do Top 10, `P1 = 97,8`) e **Tabajaras** (+11: 90,8% de sombra densa e 90,8% de rampas) assumem posições compatíveis com sua qualidade urbanística real, antes reprimidas por estarem longe do centroide do CNES.
- **Teto realista (73,5/100)**: mesmo o #1 (**Jóquei**) não chega a 90+ porque ainda enfrenta desafios reais de Teresina (superfície de 45,1 °C no B-R-O Bró, metade das calçadas com algum obstáculo e 85,9% de água em rede geral em razão de condomínios com poço tubular profundo). Isso demonstra ausência de inflação artificial nas notas.

### 6.3. Validação dos 10 Piores Bairros (Bottom 10 · `IQV-THE v1.0`)

| Rank | Antigo | $\Delta$ | Bairro | Zona | Pop. | **IQV-THE** | P1 San. | P2 Cli. | P3 Ace. | P4 Inf. | P5 Edu. | Esg. Rede | LST (°C) |
|---:|---:|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **112** | 112 | `0` | **Vila São Francisco** | Norte | 4.542 | **44,6** | 75,4 | 25,0 | 21,5 | 60,0 | 63,0 | 41,4% | 46,7 |
| **113** | 104 | `-9` | **São Raimundo** | Sudeste | 703 | **44,6** | 78,5 | 42,8 | 38,9 | 31,4 | 24,9 | 55,9% | 46,1 |
| **114** | 108 | `-6` | **Satélite** | Leste | 10.090 | **44,3** | 70,5 | 37,1 | 22,5 | 44,8 | 45,9 | 31,0% | 45,2 |
| **115** | 111 | `-4` | **Parque Poti** | Sudeste | 4.656 | **43,3** | 68,7 | 30,5 | 21,4 | 42,2 | 64,2 | 8,7% | 46,4 |
| **116** | 88 | `-28` | **Santo Antônio** | Sul | 14.021 | **42,8** | 66,4 | 32,2 | 25,5 | 43,6 | 47,3 | 16,1% | 46,7 |
| **117** | 90 | `-27` | **Santa Cruz** | Sul | 8.899 | **41,8** | 56,8 | 30,0 | 22,1 | 52,5 | 59,0 | 6,5% | 46,6 |
| **118** | 120 | `+2` | **Redenção** | Centro | 2.667 | **40,2** | 67,0 | 18,8 | 39,3 | 41,4 | 51,3 | 11,5% | 47,8 |
| **119** | 113 | `-6` | **Parque Jacinta** | Sul | 1.056 | **39,9** | 53,0 | 25,8 | 21,2 | 57,2 | 61,7 | 1,4% | 49,3 |
| **120** | 118 | `-2` | **Monte Verde** | Norte | 791 | **39,7** | 64,2 | 35,4 | 21,7 | 50,0 | 26,6 | 18,1% | 45,5 |
| **121** | 121 | `0` | **Árvores Verdes**\* | Leste | 2.258 | **32,9**\* | 65,2 | 13,9\* | 21,6 | 51,1 | 34,8 | 12,8% | N/A |

*\*Árvores Verdes possui cobertura parcial no Pilar 2 (`temp_superficie_c = null`). Mesmo imputando a mediana térmica dos 5 bairros vizinhos (46,2 °C), seu `P2` sobe para 27,7 e o `IQV-THE` para **39,1**, mantendo exatamente a **121ª posição**.*

**Análise qualitativa do Bottom 10:**
- **Fim da distorção de Santa Rosa**: excluído do ranking competitivo por possuir apenas 2 domicílios (sigilo IBGE), o fundo da tabela passa a refletir exclusivamente **bairros reais com vulnerabilidades severas e mensuráveis**, somando quase **50 mil moradores** em situação crítica.
- **Diagnósticos acionáveis por bairro**:
  - **Parque Jacinta (#119, Sul)** e **Santa Cruz (#117, Sul)**: colapso combinado de saneamento (1,4% e 6,5% de esgoto em rede; apenas 2,6% e 22,6% de esgoto adequado) e calor extremo (**49,3 °C** em Parque Jacinta — um dos maiores fornos urbanos da capital).
  - **Santo Antônio (#116, 14.021 hab.)** e **Satélite (#114, 10.090 hab.)**: bairros populosos que acumulam baixo esgoto em rede (16,1% e 31,0%), quase zero rampas (0,9% e 0,2%) e forte defasagem educacional (`P5 = 47,3` e `45,9`).
  - **Redenção (#118, Centro)**: comprova que estar na Zona Centro não garante qualidade de vida — apresenta ilha de calor severa (**47,8 °C**, apenas 1,7% de sombra densa) e apenas 11,5% de esgoto em rede.
  - **São Raimundo (#113)** e **Monte Verde (#120)**: penalizados pela média geométrica por apresentarem as menores taxas de alfabetização de Teresina (`84,2%` e `84,4%` geral; `P5 = 24,9` e `26,6`).

### 6.4. Checagem de Bairros Populosos de Referência e Maiores Mudanças

| Bairro | Zona | Pop. | Rank v1.0 | Antigo | $\Delta$ | IQV-THE | Principal Explicação da Posição / Mudança |
|---|---|---:|---:|---:|---:|---:|---|
| **Centro** | Centro | 8.223 | **#18** | #6 | `-12` | **62,2** | Sai do Top 10 ao perder o viés do CNES central; mantém excelente P1 (93,7) e P5 (93,7), mas sofre no calor (`P2 = 37,9`) e obstáculos (`6,2%` calçada livre). |
| **Iningá** | Leste | 7.699 | **#24** | #25 | `+1` | **59,0** | Bom saneamento (`80,7%` esgoto) e educação (`P5 = 94,3`), mas heterogeneidade interna puxa acessibilidade (`P3 = 32,6`) e clima (`P2 = 41,3`). |
| **Mocambinho** | Norte | 24.132 | **#76** | #87 | `+11` | **49,8** | Sobe com o fim do viés CNES; educação forte (`P5 = 85,3`), porém penalizado por `1,4%` de calçada livre e `46,2 °C`. |
| **Itararé (Dirceu)** | Sudeste | 31.857 | **#98** | #101 | `+3` | **46,7** | Calor intenso (`47,5 °C`, `6,5%` sombra densa -> `P2 = 26,5`) e esgoto em rede baixo (`29,2%`). |
| **Angelim** | Sul | 43.092 | **#101** | #97 | `-4` | **46,2** | Bairro mais populoso de Teresina: apenas `10,7%` de esgoto em rede (`32,3%` adequado -> `P1 = 58,7`) e `6,9%` de rampas. |
| **Promorar** | Sul | 15.281 | **#102** | #59 | `-43` | **46,2** | Antes inflado por ficar perto do antigo Hospital de Campanha Covid (1 dos 17 pontos CNES). Na realidade tem `11,8%` esgoto, `47,6 °C` e `0,5%` calçada livre. |
| **Morro da Esperança** | Centro | 2.767 | **#96** | #39 | `-57` | **47,0** | Maior queda ao remover o viés CNES: tinha `29,9%` esgoto, `0,0%` rampa, `4,2%` calçada livre e `P5 = 51,1`, mas estava em #39 só pela vizinhança ao Centro. |

---

## 7. Validação Estatística e Análise de Sensibilidade (Padrão OCDE/JRC)

### 7.1. Matriz de Correlação entre Pilares (Pearson $r$, $n = 121$)

| Pilar | P1 Saneam. | P2 Clima | P3 Acessib. | P4 Infra | P5 Educ. | **IQV-THE v1.0** |
|---|---:|---:|---:|---:|---:|---:|
| **P1 Saneamento** | `1,00` | `0,14` | `0,44` | `0,17` | `0,57` | **`0,74`** |
| **P2 Clima (B-R-O Bró)** | `0,14` | `1,00` | `0,14` | `0,11` | `0,15` | **`0,61`** |
| **P3 Acessibilidade** | `0,44` | `0,14` | `1,00` | `0,02` | `0,35` | **`0,61`** |
| **P4 Infraestrutura** | `0,17` | `0,11` | `0,02` | `1,00` | `0,24` | **`0,38`** |
| **P5 Educação** | `0,57` | `0,15` | `0,35` | `0,24` | `1,00` | **`0,69`** |

**Conclusões estatísticas:**
1. **Ausência de multicolinearidade**: nenhuma correlação entre pilares excede $r = 0{,}57$ (muito abaixo do limiar crítico de redundância $r > 0{,}85$ da OCDE/JRC). Cada pilar acrescenta informação própria.
2. **Prova empírica da relevância do Pilar Clima**: $P_2$ apresenta correlação quase nula ($r = 0{,}11\text{ a }0{,}15$) com saneamento, infraestrutura e educação, mas forte contribuição para o índice final ($r = 0{,}61$). Ou seja, o calor do B-R-O Bró revela desigualdades reais que um índice puramente socioeconômico esconderia.
3. **Contribuição equilibrada**: todos os cinco pilares se correlacionam positivamente e de forma substantiva com o `IQV-THE` ($r$ entre `0,38` e `0,74`), sem que nenhum pilar domine isoladamente o ranking.

### 7.2. Testes de Sensibilidade (Correlação de Postos de Spearman $\rho$)

Para verificar se o ranking depende artificialmente de escolhas subjetivas de peso ou fórmula, o `IQV-THE v1.0` foi testado contra quatro especificações alternativas nos 121 bairros elegíveis:

| Cenário Alternativo Testado | Spearman $\rho$ | Interpretação |
|---|---:|---|
| **Pesos iguais entre os 5 pilares** (20% cada, geométrica) | **`0,9841`** | Altíssima estabilidade estrutural: a ordenação geral não é artefato dos pesos territorializados, mas estes refinam com precisão a fronteira entre bairros com déficit térmico/sanitário. |
| **Agregação aritmética linear** (mesmos pesos 30/25/15/15/15) | **`0,9795`** | Estabilidade muito elevada; a média geométrica atua cirurgicamente onde deve — penalizando bairros com gargalo extremo em um pilar (ex.: São Raimundo, Monte Verde, Embrapa). |
| **Imputação espacial de LST em Árvores Verdes** (mediana 5 vizinhos = 46,2 °C) | **`1,0000`** | Impacto zero no ordenamento geral; Árvores Verdes permanece em #121 em ambos os cenários. |
| **Índice anterior** (6 pilares com CNES de 17 pontos e dupla contagem) | **`0,8994`** | Divergência explicada exatamente pela remoção do viés geográfico do CNES no Centro (`Δ` de até -57 posições em Morro da Esperança e +26 em Recanto das Palmeiras). |

---

## 8. Limitações Transparentes e Roadmap `IQV-THE v2.0`

### 8.1. Limitações Declaradas da `v1.0`
- **Defasagem censitária**: os dados do IBGE retratam a coleta de 2022; obras recentes de esgotamento, pavimentação ou arborização posteriores a 2022 não aparecem nesta fotografia.
- **Instantâneo térmico orbital**: o Landsat 9 captura temperatura de superfície (LST) em passagem limpa de manhã (~10h15 local em 10/09/2025). Embora seja excelente retrato espacial das ilhas de calor, LST não equivale à temperatura do ar à sombra e pode ser refinada com mediana multi-passagem (2023–2026) no B-R-O Bró.
- **Condomínios com poço tubular profundo**: bairros de alto padrão com poços próprios (ex.: Jóquei com 85,9% de água em rede geral) podem ter leve desconto no indicador `agua_rede_pct` por não dependerem exclusivamente da rede pública.
- **Ausência temporária de renda, saúde assistencial e qualidade escolar**: o `IQV-THE v1.0` mede **qualidade de vida urbano-ambiental e capital humano básico**, não substituindo um índice de renda domiciliar ou de resolutividade clínica do SUS.

### 8.2. Roadmap `IQV-THE v2.0` (Expansão Auditada)

Quando as fontes abaixo passarem por ingestão completa e validação espacial (100% auditada sem viés de centroide), a metodologia evoluirá para **6 pilares** com rebalanceamento versionado (`v2.0`, mantendo a série `v1.0` arquivada para comparabilidade):

1. **Saúde Assistencial Real (CNES Completo — FTP DataSUS / Base dos Dados)**: ingerir 100% das UBSs, UPAs, policlínicas e hospitais públicos/SUS ativos de Teresina com validação de coordenadas (rejeitando centroides municipais genéricos), calculando distância real à atenção primária (UBS) e urgência/emergência (UPA/Hospital).
2. **Educação Completa (INEP — Censo Escolar + IDEB)**: spatial join das escolas públicas e privadas georreferenciadas por bairro, adicionando oferta de creches/ensino fundamental e IDEB médio do território.
3. **Renda Domiciliar por Bairro (IBGE Censo 2022)**: incorporação da renda nominal média/mediana dos responsáveis quando consolidada por setor censitário/bairro.
4. **Série Térmica Multi-Passagem Landsat 8/9 (B-R-O Bró 2023–2026)**: substituir a cena única de 10/09/2025 pela mediana de 3–5 passagens limpas no B-R-O Bró, resolvendo definitivamente o pixel ausente de **Árvores Verdes**.

---

## 9. Checklist Técnico para Implementação Futura (após aprovação)

Quando esta metodologia for aprovada para ir a produção na aplicação `01-bairros-e-clima`:
1. Unificar o cálculo oficial do `IQV-THE v1.0` no pipeline Python (`pipelines/fetch_ibge_qualidade_vida.py`), removendo a sobrescrita pelo CNES incompleto de `fetch_osm_equipamentos.py`.
2. Corrigir `parse_num` para retornar `None` em células suprimidas (`X`, `..`, `...`, `-`) e corrigir `pct_idosos_60plus` (`V01040 + V01041`).
3. Adicionar flags explícitas por bairro no `ibge_censo_2022.json`: `iqv_elegivel` (`bool`), `iqv_motivo_inelegivel` (`string | null`), `iqv_cobertura_parcial` (`bool`) e `iqv_versao: "1.0"`.
4. Atualizar `public/data/manifest.json` e a documentação interativa em `src/lib/metrics-docs.ts` refletindo os 5 pilares, pesos e fórmulas da `v1.0`.
