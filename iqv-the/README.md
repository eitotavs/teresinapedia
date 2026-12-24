<div align="center">

<a href="https://github.com/eitotavs/teresinapedia/tree/main/iqv-the">
  <img src="./assets/banner-iqv.svg" alt="IQV-THE v1.0 — Índice de Qualidade de Vida Intraurbana de Teresina" width="100%" />
</a>

<br />
<br />

[![Versão](https://img.shields.io/badge/IQV--THE-v1.0%20Auditado-2563EB?style=for-the-badge)](./METODOLOGIA.md)
[![Protocolo](https://img.shields.io/badge/Protocolo-OCDE%2FJRC%20(2008)-09090B?style=for-the-badge)](./METODOLOGIA.md#3-framework-metodológico)
[![Dados Oficiais](https://img.shields.io/badge/Dados-IBGE%202022%20%2B%20Landsat%209-10B981?style=for-the-badge)](./DADOS.md)
[![Python 3.10+](https://img.shields.io/badge/Python-Zero%20Dependências-F59E0B?style=for-the-badge&logo=python&logoColor=white)](./iqv_the.py)
[![License: MIT](https://img.shields.io/badge/Licença-MIT-18181B?style=for-the-badge)](../LICENSE)

<p>
  <strong>Índice composto intraurbano (0–100) desenhado sob medida para a realidade de Teresina (PI) — aberto, auditável e reproduzível.</strong><br />
  Parte da <a href="../README.md"><strong>Rede Teresinapédia (THE em Dados)</strong></a> · IBGE <code>2211001</code>
</p>

<p>
  <a href="#por-que-criar-o-iqv-the">Por que existe</a> •
  <a href="#como-foi-feito">Como foi feito</a> •
  <a href="#quais-dados-usa">Quais dados usa</a> •
  <a href="#resultados-em-teresina">Resultados</a> •
  <a href="#como-instalar-e-usar">Como instalar e usar</a> •
  <a href="#como-citar">Como citar</a>
</p>

</div>

---

## O que tem nesta pasta?

Esta pasta reúne **tudo o que é necessário para entender, auditar, instalar, reproduzir e aplicar o `IQV-THE v1.0`** — seja em planilhas (Excel/Google Sheets/QGIS), via linha de comando em Python, ou para adaptar a metodologia a outro município brasileiro:

| Arquivo / Pasta | Para que serve |
| :--- | :--- |
| [**`README.md`**](./README.md) | Visão geral, resumo executivo, arquitetura dos 5 pilares e início rápido *(você está aqui)* |
| [**`METODOLOGIA.md`**](./METODOLOGIA.md) | Especificação técnica e estatística completa (OCDE/JRC, fórmulas, auditoria, testes de Pearson/Spearman, limitações e Roadmap v2.0) |
| [**`DADOS.md`**](./DADOS.md) | Dicionário completo de dados, fontes oficiais (IBGE + NASA/USGS Landsat 9), códigos exatos das variáveis e esquema das colunas |
| [**`INSTALACAO-E-USO.md`**](./INSTALACAO-E-USO.md) | Guia passo a passo para Excel/QGIS, CLI e biblioteca Python, simulação de cenários, pipelines oficiais e app web |
| [**`iqv_the.py`**](./iqv_the.py) | Implementação oficial standalone em **Python 3 (zero dependências externas)** — calcula, audita (`--verify`), consulta bairros, simula melhorias e processa CSVs externos |
| [**`dados/`**](./dados) | Datasets prontos e limpos dos 123 bairros ([CSV](./dados/iqv_the_v1_bairros.csv) · [JSON](./dados/iqv_the_v1_bairros.json)) e resumo das 5 zonas ([CSV](./dados/iqv_the_v1_zonas.csv)) |
| [**`requirements-pipelines.txt`**](./requirements-pipelines.txt) | Dependências Python extras *(apenas se quiser re-baixar e processar do zero as imagens térmicas de satélite Landsat 9)* |

---

## Por que criar o IQV-THE?

Índices nacionais ou internacionais tradicionais (**IDH**, **IPS**, **OCDE Better Life Index**) foram desenhados para países ou municípios inteiros e dependem de séries como PIB per capita, esperança de vida ao nascer ou pesquisas amostrais que **não existem na escala oficial dos 123 bairros de Teresina**. Além disso, fórmulas genéricas costumam ignorar gargalos decisivos do cotidiano teresinense.

O **`IQV-THE v1.0`** nasceu para responder com rigor estatístico a uma pergunta concreta: ***quais bairros de Teresina oferecem melhores condições reais de viver — considerando a nossa própria realidade climática, sanitária e urbana?***

- **Feito para a realidade do B-R-O Bró:** Teresina apresenta até **12,6 °C de diferença** na temperatura real de superfície medida por satélite Landsat 9 entre bairros (`38,8 °C` a `51,4 °C`) e apenas `20,4%` dos domicílios com arborização densa (`5+` árvores).
- **Expõe o abismo do saneamento:** enquanto a água encanada chega a `97,5%` da cidade, apenas **`41,1%`** dos domicílios estão ligados à rede pública de esgoto (variando de `0%` a `99,3%` entre bairros).
- **Enxerga a "calçada ilusória":** `93,3%` dos domicílios têm calçada no papel, mas **`85,9%`** enfrentam obstáculos no passeio (degraus, postes, buracos) e apenas **`12,6%`** têm rampa para cadeirante.
- **100% dados abertos e auditáveis:** zero estimativas artificiais, zero caixa-preta e tratamento rigoroso do sigilo estatístico do IBGE (`X` nunca vira `0`).

---

## Como foi feito?

O `IQV-THE v1.0` segue os **10 passos do Manual OCDE/JRC (2008)** (*Handbook on Constructing Composite Indicators*), combinando a lente de equidade intraurbana do **IQVU-BH** com a disciplina matemática não-compensatória do **IDH (PNUD)**.

São **18 indicadores compostos a partir de 19 variáveis oficiais** (nenhuma variável aparece em mais de um pilar), organizados em **5 pilares independentes**:

```mermaid
flowchart LR
    subgraph Fontes["Fontes Oficiais Abertas"]
        IBGE["IBGE Censo 2022<br/>Domicílios · Entorno 10171 · Alfabetização"]
        SAT["NASA / USGS Landsat 9<br/>Banda Térmica ST_B10 (0% nuvem)"]
    end

    subgraph Pilares["5 Pilares (Média Aritmética Intra-Pilar + Goalposts)"]
        P1["P1 · Saneamento & Saúde Ambiental<br/>Peso 30% · 5 indicadores"]
        P2["P2 · Clima & Conforto (B-R-O Bró)<br/>Peso 25% · 3 indicadores"]
        P3["P3 · Acessibilidade & Caminhabilidade<br/>Peso 15% · 3 indicadores"]
        P4["P4 · Infraestrutura & Mobilidade<br/>Peso 15% · 5 indicadores"]
        P5["P5 · Educação & Capital Humano<br/>Peso 15% · 2 indicadores"]
    end

    IBGE --> P1 & P2 & P3 & P4 & P5
    SAT --> P2
    P1 & P2 & P3 & P4 & P5 --> IQV["IQV-THE v1.0 (0–100)<br/>Média Geométrica Ponderada · piso ε = 1,0"]
```

### Arquitetura dos 5 Pilares e Pesos

| # | Pilar | Peso | Indicadores (peso intra-pilar) | Regra de normalização (`0–100`) |
| :---: | :--- | :---: | :--- | :--- |
| **P1** | **Saneamento & Saúde Ambiental** | **30%** | Esgoto escalonado (`45%`), água na rede (`20%`), coleta de lixo (`15%`), banheiro exclusivo (`10%`), moradores/domicílio (`10%`) | Esgoto: `0,65×rede + 0,35×adequado`; moradores: `2,5–4,5` invertida; demais: `%` direta |
| **P2** | **Clima & Conforto (B-R-O Bró)** | **25%** | Calor de superfície Landsat 9 (`50%`), sombra densa 5+ árvores (`30%`), arborização 1+ árvore (`20%`) | LST: `38–52 °C` invertida; arborizações: `%` direta |
| **P3** | **Acessibilidade & Caminhabilidade** | **15%** | Calçada livre de obstáculos (`45%`), rampa para cadeirante (`35%`), existência de calçada (`20%`) | Calçada livre = `100% − obstáculo`; todas em `%` direta |
| **P4** | **Infraestrutura & Mobilidade** | **15%** | Bueiro/drenagem (`35%`), asfalto (`25%`), iluminação pública (`15%`), ponto de ônibus (`15%`), ciclovia (`10%`) | Ônibus: `0–25%`; ciclovia: `0–15%`; demais: `%` direta |
| **P5** | **Educação & Capital Humano** | **15%** | Alfabetização 15+ geral (`50%`), alfabetização dos responsáveis (`50%`) | Piso normativo: `75–100%` (evita compressão artificial) |

### Fórmula Matemática Resumida

1. **Intra-pilar:** média aritmética ponderada com **balizas normativas fixas (*goalposts*)**, estáveis no tempo e imunes a efeito-teto.
2. **Inter-pilares:** **média geométrica ponderada** (estilo IDH, com piso suave $\epsilon = 1{,}0$):

$$\text{IQV-THE} = P_1^{0{,}30} \times P_2^{0{,}25} \times P_3^{0{,}15} \times P_4^{0{,}15} \times P_5^{0{,}15}$$

> **Por que média geométrica?** Porque um bairro excelente em educação ou saneamento **não pode mascarar totalmente** um colapso térmico ou falta de acessibilidade. A média geométrica penaliza desequilíbrios graves entre dimensões distintas.

3. **Elegibilidade ao ranking competitivo:** exige **$\ge 50$ domicílios ocupados** e **5 pilares válidos sem sigilo IBGE**. Em Teresina, **121 dos 123 bairros** são elegíveis (`Santa Rosa` e `Redonda` ficam no mapa com aviso transparente de amostra insuficiente/sigilo).
4. **Robustez validada:** sem multicolinearidade (maior correlação entre pilares $r = 0{,}57$, bem abaixo do teto OCDE de $0{,}85$) e altíssima estabilidade nos testes de sensibilidade (Spearman $\rho = 0{,}9841$ contra pesos iguais e $\rho = 0{,}9795$ contra agregação aritmética).

👉 Veja a formulação completa, auditoria e tabelas estatísticas em [**`METODOLOGIA.md`**](./METODOLOGIA.md).

---

## Quais dados usa?

O `IQV-THE v1.0` combina exclusivamente duas famílias de fontes públicas abertas e reproduzíveis:

1. **IBGE — Censo Demográfico 2022 (Teresina, código `2211001`):**
   - **Malha oficial dos 123 bairros** (`PI_bairros_CD2022.gpkg`);
   - **População e Domicílios** (API Agregados Tabelas `9923` e `9922`);
   - **Pesquisa Urbanística do Entorno dos Domicílios** (API Agregados Tabela `10171` — 10 características na face de quadra);
   - **Agregados por Bairro (CSV/ZIP FTP IBGE)** — `caracteristicas_domicilio2` (saneamento, água, lixo, banheiro) e `alfabetizacao` (15+ e responsáveis).
2. **NASA / USGS — Landsat 9 Collection 2 Level-2 (via Microsoft Planetary Computer STAC):**
   - Banda térmica `lwir11` (`ST_B10`, 30 m) + máscara `QA_PIXEL` (removendo nuvens e rios Poti/Parnaíba);
   - Passagem orbital limpa (`0,00%` nuvens) no B-R-O Bró: cenas `LC09_L2SP_219063_20250910_02_T1` e `LC09_L2SP_219064_20250910_02_T1` (`10/09/2025`, ~10h15 local), cobrindo **122 dos 123 bairros** (mediana por polígono IBGE).

👉 Consulte o dicionário completo de variáveis, códigos exatos do IBGE e esquema dos arquivos em [**`DADOS.md`**](./DADOS.md).

---

## Resultados em Teresina

### Síntese por Zona Administrativa *(média ponderada pela população elegível)*

| Zona | Bairros Elegíveis | População | **IQV-THE v1.0** | Faixa | P1 Saneam. | P2 Clima | P3 Acessib. | P4 Infra | P5 Educ. |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Centro** | 23 | 95.857 | **56,1** | Médio-Alto | 82,4 | 39,8 | 30,7 | 60,9 | 81,1 |
| **Leste** | 29 | 191.022 | **55,2** | Médio-Alto | 80,9 | 43,8 | 34,2 | 49,0 | 72,9 |
| **Norte** | 27 | 189.514 | **51,1** | Médio-Baixo | 75,5 | 39,0 | 27,4 | 57,5 | 66,3 |
| **Sudeste** | 18 | 133.009 | **49,3** | Médio-Baixo | 75,2 | 35,9 | 27,6 | 48,5 | 69,6 |
| **Sul** | 24 | 179.235 | **47,7** | Médio-Baixo | 66,9 | 36,3 | 26,5 | 50,6 | 70,1 |
| **Teresina (Total)** | **121** | **788.637** | **51,6** | **Médio-Baixo** | **75,6** | **39,1** | **29,3** | **52,8** | **71,1** |

### Faixas Interpretativas

| Faixa | Intervalo | Bairros | População | % Pop. |
| :--- | :---: | :---: | :---: | :---: |
| 🟢 **Alto** | $\ge 65{,}0$ | 8 | 40.721 | 5,2% |
| 🔵 **Médio-Alto** | $55{,}0\text{–}64{,}9$ | 34 | 142.907 | 18,1% |
| 🟡 **Médio-Baixo** | $45{,}0\text{–}54{,}9$ | 68 | 554.987 | 70,4% |
| 🔴 **Crítico** | $< 45{,}0$ | 11 | 50.022 | 6,3% |

- **Top 5:** `#1 Jóquei (73,5)` · `#2 Tabajaras (73,0)` · `#3 Recanto das Palmeiras (70,9)` · `#4 Frei Serafim (70,8)` · `#5 São Cristóvão (70,3)`
- **Bottom 5 (mais vulneráveis):** `#117 Santa Cruz (41,8)` · `#118 Redenção (40,2)` · `#119 Parque Jacinta (39,9)` · `#120 Monte Verde (39,7)` · `#121 Árvores Verdes* (32,9)`
- **Inelegíveis ao ranking:** `Santa Rosa` (2 domicílios / sigilo IBGE) e `Redonda` (22 domicílios — abaixo do mínimo de 50).

---

## Como usar o IQV-THE na prática?

- **Cidadãos e imprensa:** consulte a nota geral **junto com os 5 pilares** para descobrir *por que* um bairro está bem ou mal (ex.: o `Centro` tem `P1 = 93,7`, mas cai para `#18` pelo calor `P2 = 37,9` e calçadas obstruídas).
- **Gestão pública e planejamento urbano:** priorize obras pelo gargalo dominante de cada território — rede de esgoto na Zona Sul (`P1 = 66,9`), corredores de sombra no Sudeste e Centro (`P2 = 35,9` e `39,8`), e acessibilidade/rampas em praticamente toda a capital (`P3 = 29,3`).
- **Pesquisadores, estudantes e jornalismo de dados:** baixe os CSVs/JSONs prontos em [`dados/`](./dados), cruze com a malha GeoJSON em QGIS/Python/R ou simule cenários de investimento com `iqv_the.py`.
- **Outras cidades:** qualquer município brasileiro que tenha Censo 2022 por bairro/setor + LST Landsat pode rodar a mesma fórmula com `python iqv_the.py --input minha_cidade.csv --output resultado.csv`.

> [!WARNING]
> **O que o IQV-THE v1.0 NÃO mede ainda:** renda domiciliar, rede assistencial completa do SUS (CNES) e desempenho escolar (IDEB). Esses blocos estão mapeados no [Roadmap v2.0](./METODOLOGIA.md#82-roadmap-iqv-the-v20-expansão-auditada) para entrar somente quando houver cobertura 100% auditada por bairro.

---

## Como instalar e usar

### 1. Sem instalar nada (Excel, Google Sheets, Power BI, QGIS)
Baixe diretamente os arquivos prontos da pasta [`dados/`](./dados):
- [`dados/iqv_the_v1_bairros.csv`](./dados/iqv_the_v1_bairros.csv) — todos os 123 bairros + 5 pilares + 18 indicadores (19 variáveis oficiais; UTF-8 com BOM, abre acentos corretamente no Excel).
- [`dados/iqv_the_v1_zonas.csv`](./dados/iqv_the_v1_zonas.csv) — consolidado das 5 zonas + município.
- [`dados/iqv_the_v1_bairros.json`](./dados/iqv_the_v1_bairros.json) — formato estruturado para APIs, scripts e web.

### 2. Via Python (CLI e Biblioteca — zero dependências externas)
Requer apenas **Python 3.10+**:

```bash
git clone https://github.com/eitotavs/teresinapedia.git
cd teresinapedia/iqv-the

# 1. Auditar e reproduzir 100% dos cálculos oficiais (0 divergências esperadas)
python iqv_the.py --verify

# 2. Ver o Top 10 e os 10 bairros mais vulneráveis
python iqv_the.py --top 10
python iqv_the.py --bottom 10

# 3. Consultar um bairro específico ou uma zona inteira
python iqv_the.py --bairro "Jóquei"
python iqv_the.py --zona Sul

# 4. Simular uma política pública ("e se o Angelim chegasse a 85% de esgoto e 45% de sombra densa?")
python iqv_the.py --bairro "Angelim" --set esgoto_rede_pct=85 --set esgoto_adequado_pct=92 --set arborizacao_5plus_pct=45

# 5. Aplicar a fórmula IQV-THE v1.0 ao CSV de outra cidade
python iqv_the.py --input meu_municipio.csv --output resultado_iqv.csv
```

### 3. Reexecutar os pipelines oficiais (re-baixar IBGE + Landsat 9) ou subir o mapa interativo
Veja o passo a passo completo — incluindo `venv`, instalação das bibliotecas geoespaciais (`requirements-pipelines.txt`), uso em Pandas/QGIS e execução da interface web em Next.js — em [**`INSTALACAO-E-USO.md`**](./INSTALACAO-E-USO.md).

---

## Como citar

Se utilizar o `IQV-THE v1.0` em reportagens, artigos, TCCs, políticas públicas ou projetos abertos, cite com a versão explícita:

**ABNT:**
> TERESINAPÉDIA (THE em Dados). *IQV-THE v1.0: Índice de Qualidade de Vida Intraurbana de Teresina (Metodologia, Dados Abertos e Implementação).* Teresina, PI: Repositório GitHub `eitotavs/teresinapedia`, 2026. Disponível em: https://github.com/eitotavs/teresinapedia/tree/main/iqv-the.

**BibTeX:**
```bibtex
@misc{teresinapedia_iqv_the_v1,
  author       = {{Teresinapédia (THE em Dados)}},
  title        = {{IQV-THE v1.0: Índice de Qualidade de Vida Intraurbana de Teresina}},
  year         = {2026},
  howpublished = {\url{https://github.com/eitotavs/teresinapedia/tree/main/iqv-the}},
  note         = {Metodologia OCDE/JRC (2008), IBGE Censo 2022 e NASA/USGS Landsat 9}
}
```

---

## Contribuição e Licença

Sugestões de melhoria metodológica, auditorias independentes, novos datasets oficiais auditados para a `v2.0` (CNES completo, INEP/IDEB, Renda IBGE) e adaptações para outras cidades são muito bem-vindas! Veja [CONTRIBUTING.md](../CONTRIBUTING.md) ou abra uma Issue no repositório.

Distribuído sob a licença **MIT** ([LICENSE](../LICENSE)).
