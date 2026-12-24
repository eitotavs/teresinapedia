# Fontes Oficiais e Dicionário de Dados — `IQV-THE v1.0`

> **Escopo:** Teresina – PI (IBGE `2211001`) · 123 bairros oficiais (Malha CD2022) · 121 bairros elegíveis  
> **Arquivos prontos nesta pasta:** [`dados/iqv_the_v1_bairros.csv`](./dados/iqv_the_v1_bairros.csv) · [`dados/iqv_the_v1_zonas.csv`](./dados/iqv_the_v1_zonas.csv) · [`dados/iqv_the_v1_bairros.json`](./dados/iqv_the_v1_bairros.json)  
> **Voltar:** [`README.md`](./README.md) · [`METODOLOGIA.md`](./METODOLOGIA.md) · [`INSTALACAO-E-USO.md`](./INSTALACAO-E-USO.md)

---

## 1. Origem Oficial dos Dados (100% Públicos e Auditáveis)

Todo número do `IQV-THE v1.0` é obtido diretamente de APIs e acervos públicos oficiais, sem imputação artificial nem dados fictícios.

### 1.1. IBGE — Censo Demográfico 2022

| Bloco | Origem / Endpoint Oficial | Códigos / Variáveis Extraídas | Pipeline |
| :--- | :--- | :--- | :--- |
| **Malha de Bairros (Geometria)** | GeoFTP IBGE: [`PI_bairros_CD2022.gpkg`](https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/bairros/gpkg/UF/PI/PI_bairros_CD2022.gpkg) | Polígonos oficiais dos 123 bairros de Teresina (`CD_BAIRRO` começando em `2211001`) | [`fetch_ibge_teresina.py`](../01-bairros-e-clima/pipelines/fetch_ibge_teresina.py) |
| **População Residente** | API Agregados IBGE — [Tabela `9923`](https://servicodados.ibge.gov.br/api/v3/agregados/9923) | Variável `93` · Classificação `1[6795]` (níveis `N102` bairro e `N6[2211001]` município) | [`fetch_ibge_teresina.py`](../01-bairros-e-clima/pipelines/fetch_ibge_teresina.py) |
| **Domicílios e Adensamento** | API Agregados IBGE — [Tabela `9922`](https://servicodados.ibge.gov.br/api/v3/agregados/9922) | Variáveis `381` (domicílios particulares permanentes ocupados) e `5930` (média de moradores/domicílio) | [`fetch_ibge_teresina.py`](../01-bairros-e-clima/pipelines/fetch_ibge_teresina.py) |
| **Entorno dos Domicílios** | API Agregados IBGE — [Tabela `10171`](https://servicodados.ibge.gov.br/api/v3/agregados/10171) | Vars. `13544 + 13545` · Classificação 14: `200` (total), `50653` (árvore 1+), `72281` (árvore 5+), `72254` (iluminação), `72246` (asfalto), `72266` (calçada), `72270` (obstáculo na calçada), `72274` (rampa), `72250` (bueiro), `72258` (ponto de ônibus), `72262` (ciclovia) | [`fetch_ibge_teresina.py`](../01-bairros-e-clima/pipelines/fetch_ibge_teresina.py) |
| **Saneamento & Moradia** | FTP IBGE — [Agregados por Bairro CSV](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/) (`caracteristicas_domicilio2`) | `V00111` (água rede geral), `V00309 + V00310` (esgoto rede geral/pluvial/fossa ligada), `V00311` (fossa séptica não ligada), `V00397 + V00398` (coleta regular de lixo), `V00232..V00238` (banheiro de uso exclusivo) | [`fetch_ibge_qualidade_vida.py`](../01-bairros-e-clima/pipelines/fetch_ibge_qualidade_vida.py) |
| **Alfabetização (Educação)** | FTP IBGE — [Agregados por Bairro CSV](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/) (`alfabetizacao`) | `V00900` / `V00901` (sabe / não sabe ler e escrever, 15+ anos) e `V00984` / `V00985` (alfabetização dos responsáveis pelo domicílio) | [`fetch_ibge_qualidade_vida.py`](../01-bairros-e-clima/pipelines/fetch_ibge_qualidade_vida.py) |

### 1.2. NASA / USGS — Satélite Landsat 9 (Temperatura de Superfície · B-R-O Bró)

| Parâmetro | Especificação Exata |
| :--- | :--- |
| **Catálogo público** | Microsoft Planetary Computer STAC — coleção [`landsat-c2-l2`](https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2) (USGS Collection 2 Level-2) |
| **Cenas orbitais utilizadas** | `LC09_L2SP_219063_20250910_02_T1` e `LC09_L2SP_219064_20250910_02_T1` |
| **Data / Hora / Nuvens** | `10/09/2025` (~10h15 horário local, início do B-R-O Bró) · **`0,00%` de cobertura de nuvens** |
| **Banda térmica** | `lwir11` (`ST_B10`, 30 m reamostrada / 100 m nativa) |
| **Conversão física** | $\text{LST}\,(^\circ\text{C}) = \text{DN} \times 0{,}00341802 + 149{,}0 - 273{,}15$ |
| **Máscara de qualidade (`QA_PIXEL`)** | Exclui bits `0` (Fill), `1` (Dilated Cloud), `2` (Cirrus), `3` (Cloud), `4` (Cloud Shadow) e `7` (Water — rios Poti e Parnaíba) |
| **Agregação espacial** | Mediana dos pixels válidos dentro do polígono oficial IBGE de cada bairro (`122/123` bairros cobertos; faixa `38,8 °C` a `51,4 °C`, mediana municipal `45,9 °C`) |
| **Pipeline oficial** | [`01-bairros-e-clima/pipelines/fetch_landsat_heat.py`](../01-bairros-e-clima/pipelines/fetch_landsat_heat.py) |

---

## 2. Regras de Integridade, Sigilo e Casos Especiais

1. **Sigilo estatístico do IBGE (`X`, `..`, `...`, `-`):** preservado sempre como vazio/`null` — **jamais** convertido em `0`.
2. **Elegibilidade mínima:** apenas bairros com **$\ge 50$ domicílios particulares permanentes ocupados** e cobertura válida nos **5 pilares** recebem nota e posição no ranking competitivo (`121` de `123` bairros).
3. **Os 3 casos especiais documentados em Teresina:**
   - **`Santa Rosa` (Zona Norte — 9 hab., 2 domicílios):** inelegível (`iqv_elegivel = false`) por amostra minúscula e supressão por sigilo estatístico do IBGE em domicílios e alfabetização.
   - **`Redonda` (Zona Sudeste — 72 hab., 22 domicílios):** inelegível (`iqv_elegivel = false`) por ficar abaixo do mínimo estatístico de 50 domicílios.
   - **`Árvores Verdes` (Zona Leste — 2.258 hab., 654 domicílios):** elegível (`iqv_elegivel = true`), com selo `iqv_cobertura_parcial = true` porque seu polígono não retornou pixel térmico válido na cena Landsat 9 de `10/09/2025`. O Pilar 2 é calculado por reponderação proporcional de `arborizacao_5plus_pct` (`60%`) e `arborizacao_pct` (`40%`). Na análise de sensibilidade, mesmo imputando a mediana dos 5 vizinhos (`46,2 °C`), o bairro permanece na `#121` posição.

---

## 3. Dicionário de Colunas — `dados/iqv_the_v1_bairros.csv` e `.json`

O arquivo [`dados/iqv_the_v1_bairros.csv`](./dados/iqv_the_v1_bairros.csv) usa codificação **UTF-8 com BOM**, separador vírgula (`,`) e ponto decimal (`.`), ordenado do `#1` ao `#121` seguido pelos 2 bairros inelegíveis.

### 3.1. Identificação, Elegibilidade e Notas Compostas

| Coluna | Tipo | Unidade / Faixa | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | string | 10 dígitos | Código oficial do bairro no IBGE (`CD_BAIRRO`, chave para join geográfico com GeoJSON/GPKG) |
| `nome` | string | — | Nome oficial do bairro segundo a malha IBGE CD2022 |
| `zona` | string | 5 categorias | Zona administrativa de Teresina (`Centro`, `Leste`, `Norte`, `Sul`, `Sudeste`) |
| `populacao` | inteiro | habitantes | População residente no bairro (IBGE Censo 2022, Tabela `9923`) |
| `domicilios` | inteiro | domicílios | Domicílios particulares permanentes ocupados (IBGE Censo 2022, Tabela `9922`) |
| `iqv_versao` | string | `"1.0"` | Versão metodológica do índice |
| `iqv_elegivel` | booleano | `True` / `False` | Indica se o bairro atende aos critérios de elegibilidade ao ranking competitivo |
| `iqv_motivo_inelegivel` | string / vazio | — | Justificativa explícita quando `iqv_elegivel = False` |
| `iqv_cobertura_parcial` | booleano | `True` / `False` | `True` quando algum subindicador não-obrigatório faltou e houve reponderação intra-pilar (caso de Árvores Verdes) |
| `rank_indice_geral` | inteiro / vazio | `1` a `121` | Posição oficial entre os 121 bairros elegíveis (desempate por maior população) |
| `rank_indice_zona` | inteiro / vazio | `1` a `N` | Posição do bairro dentro da sua zona administrativa |
| `qualidade_vida` | decimal / vazio | `0,0` a `100,0` | **Nota final `IQV-THE v1.0`** (média geométrica ponderada dos 5 pilares) |
| `iqv_faixa` | string / vazio | 4 faixas | Classificação interpretativa: `Alto` ($\ge 65$), `Médio-Alto` ($55\text{–}64{,}9$), `Médio-Baixo` ($45\text{–}54{,}9$), `Crítico` ($< 45$) |
| `pilar_saneamento` | decimal / vazio | `0,0` a `100,0` | Nota do **Pilar 1 — Saneamento & Saúde Ambiental** (peso `30%`) |
| `pilar_clima_verde` | decimal / vazio | `0,0` a `100,0` | Nota do **Pilar 2 — Clima & Conforto Térmico · B-R-O Bró** (peso `25%`) |
| `pilar_caminhabilidade` | decimal / vazio | `0,0` a `100,0` | Nota do **Pilar 3 — Acessibilidade & Caminhabilidade** (peso `15%`) |
| `pilar_infra` | decimal / vazio | `0,0` a `100,0` | Nota do **Pilar 4 — Infraestrutura & Mobilidade Urbana** (peso `15%`) |
| `pilar_educacao` | decimal / vazio | `0,0` a `100,0` | Nota do **Pilar 5 — Educação & Capital Humano** (peso `15%`, régua `75–100%`) |

### 3.2. As 19 Variáveis Oficiais de Entrada + 2 Derivadas Auditáveis

| Coluna | Pilar | Unidade | Baliza no IQV-THE | Descrição |
| :--- | :---: | :---: | :--- | :--- |
| `esgoto_rede_pct` | P1 | `%` | Parte do esgoto escalonado (`65%`) | Domicílios ligados à rede geral/pluvial de esgoto (`V00309 + V00310`) |
| `esgoto_adequado_pct` | P1 | `%` | Parte do esgoto escalonado (`35%`) | Rede geral + fossa séptica não ligada à rede (`V00309 + V00310 + V00311`) |
| `agua_rede_pct` | P1 | `%` | Direta `0–100%` | Abastecimento principal por rede geral de água (`V00111`) |
| `lixo_coletado_pct` | P1 | `%` | Direta `0–100%` | Coleta regular direta ou em caçamba (`V00397 + V00398`) |
| `banheiro_exclusivo_pct` | P1 | `%` | Direta `0–100%` | Domicílios com banheiro de uso exclusivo (`V00232..V00238`) |
| `media_moradores` | P1 | hab./dom. | Invertida `2,5–4,5` | Média de moradores por domicílio ocupado (Tabela `9922`) |
| `temp_superficie_c` | P2 | `°C` | Invertida `38,0–52,0 °C` | Temperatura mediana de superfície (LST) via Landsat 9 (`ST_B10`) |
| `conforto_termico_score` | P2 *(derivado)* | `0–100` | — | Valor já normalizado de `temp_superficie_c` na régua `38–52 °C` |
| `arborizacao_5plus_pct` | P2 | `%` | Direta `0–100%` | Domicílios em face de quadra com **5 ou mais árvores** (cat. `72281`) |
| `arborizacao_pct` | P2 | `%` | Direta `0–100%` | Domicílios em face de quadra com **1 ou mais árvores** (cat. `50653`) |
| `obstaculo_calcada_pct` | P3 *(origem)* | `%` | Origem de `calcada_livre_pct` | Domicílios com obstáculos na calçada (cat. `72270`) |
| `calcada_livre_pct` | P3 | `%` | Direta `0–100%` | Calculado como `100 − obstaculo_calcada_pct` |
| `rampa_pct` | P3 | `%` | Direta `0–100%` | Presença de rampa para cadeirante na face de quadra (cat. `72274`) |
| `calcada_pct` | P3 | `%` | Direta `0–100%` | Existência de calçada/passeio na face de quadra (cat. `72266`) |
| `bueiro_pct` | P4 | `%` | Direta `0–100%` | Existência de bueiro ou boca de lobo na face de quadra (cat. `72250`) |
| `asfalto_pct` | P4 | `%` | Direta `0–100%` | Via pavimentada na face de quadra (cat. `72246`) |
| `iluminacao_pct` | P4 | `%` | Direta `0–100%` | Ponto de iluminação pública na face de quadra (cat. `72254`) |
| `ponto_onibus_pct` | P4 | `%` | Meta urbana `0–25%` | Ponto sinalizado de ônibus/van na face de quadra (cat. `72258`) |
| `ciclovia_pct` | P4 | `%` | Meta urbana `0–15%` | Via sinalizada para bicicleta na face de quadra (cat. `72262`) |
| `alfabetizacao_pct` | P5 | `%` | Piso normativo `75–100%` | Taxa de alfabetização da população de 15+ anos (`V00900 / (V00900 + V00901)`) |
| `alfabetizacao_resp_pct` | P5 | `%` | Piso normativo `75–100%` | Taxa de alfabetização dos responsáveis pelo domicílio (`V00984 / (V00984 + V00985)`) |

---

## 4. Arquivo `dados/iqv_the_v1_zonas.csv`

Contém **6 linhas**: as 5 zonas administrativas (`Centro`, `Leste`, `Norte`, `Sudeste`, `Sul`) ordenadas pelo maior `IQV-THE v1.0`, mais a linha consolidada `Teresina (Total Elegível Pond.)`. Todas as médias de pilares e do IQV são **ponderadas pela população residente** dos bairros elegíveis.

---

## 5. Como regerar os arquivos desta pasta?

Caso os pipelines em `01-bairros-e-clima/pipelines/` sejam reexecutados com dados mais recentes (por exemplo, novas cenas Landsat ou revisão censitária), basta sincronizar a pasta `iqv-the/dados/` com:

```bash
python iqv-the/iqv_the.py --export-from-censo
python iqv-the/iqv_the.py --verify
```
