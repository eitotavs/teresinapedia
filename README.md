<div align="center">

<a href="https://github.com/eitotavs/teresinapedia">
  <img src="./docs/assets/banner.svg" alt="Teresinapédia — THE em Dados (IBGE 2211001)" width="100%" />
</a>

<br />
<br />

[![IBGE 2211001](https://img.shields.io/badge/IBGE-2211001%20Teresina%2C%20PI-2563EB?style=for-the-badge&logo=openstreetmap&logoColor=white)](./01-bairros-e-clima/public/data/manifest.json)
[![Dados Oficiais](https://img.shields.io/badge/Dados-100%25%20Reais%20%26%20Auditáveis-10B981?style=for-the-badge&logo=databricks&logoColor=white)](./01-bairros-e-clima/pipelines)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-09090B?style=for-the-badge&logo=nextdotjs&logoColor=white)](./01-bairros-e-clima/package.json)
[![React 19](https://img.shields.io/badge/React-19-09090B?style=for-the-badge&logo=react&logoColor=60A5FA)](./01-bairros-e-clima/package.json)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-09090B?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](./DESIGN-SYSTEM.md)
[![Python Pipelines](https://img.shields.io/badge/Pipelines-Python%203-09090B?style=for-the-badge&logo=python&logoColor=F59E0B)](./01-bairros-e-clima/pipelines/sync_all.py)
[![License: MIT](https://img.shields.io/badge/Licença-MIT-18181B?style=for-the-badge)](./LICENSE)

<p>
  <strong>Atlas cívico apartidário de dados públicos abertos, satélite e IA sobre Teresina (PI).</strong><br />
  Monorepo oficial da <strong>Rede Teresinapédia (THE em Dados)</strong> — 6 Especiais independentes + Portal Central.
</p>

<p>
  <a href="./iqv-the"><strong>IQV-THE v1.0</strong></a> •
  <a href="#-especial-1-em-destaque">Especial #1 no Ar</a> •
  <a href="#-mapa-dos-6-especiais">Mapa dos Especiais</a> •
  <a href="#-fontes-oficiais--integridade-de-dados">Fontes Oficiais</a> •
  <a href="#-como-rodar-localmente-desenvolvimento">Rodar Localmente</a> •
  <a href="./ROADMAP.md">Roadmap Completo</a> •
  <a href="./DESIGN-SYSTEM.md">Design System</a>
</p>

</div>

---

> [!TIP]
> **Site oficial no ar:** acesse a Teresinapédia direto no navegador em [**https://teresinapedia.online**](https://teresinapedia.online) — no celular ou no PC, **sem precisar instalar nada, clonar código ou abrir terminal**.

## Por que existe a Teresinapédia?

Teresina tem uma quantidade enorme de dados públicos valiosos — Censo do IBGE por bairro, imagens térmicas de satélite da NASA, boletins semanais de dengue da Fiocruz, preços de combustível da ANP, indicadores elétricos da ANEEL, obras públicas no TCE-PI — mas quase tudo vive preso em PDFs, planilhas crípticas ou APIs técnicas.

A **Rede Teresinapédia** transforma esses registros oficiais em **Especiais editoriais interativos**, com:
- **Zero dados fictícios** — todo número nasce de pipelines reproduzíveis em `pipelines/` com metadados rastreáveis em `manifest.json`.
- **Transparência por métrica** — cada indicador explica sua fórmula, tabela oficial e limitações (`Como essa métrica é feita?`).
- **Exportação cívica universal** — qualquer mapa, resumo ou tabela pode virar **PNG 2×** (em Light ou Dark mode), **CSV** (UTF-8 BOM `;`) ou **link com filtros sincronizados** (`?zona=...&ficha=...`).

---

## 🗺️ Mapa dos 6 Especiais

<img src="./docs/assets/roadmap-strip.svg" alt="Mapa dos 6 Especiais da Rede Teresinapédia" width="100%" />

<br />

| # | Especial | Pasta | Rota Oficial | Fontes Oficiais | Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **01** | **Raio-X dos Bairros, Qualidade de Vida & Clima** | [`01-bairros-e-clima/`](./01-bairros-e-clima) | `teresinapedia.online/01` | IBGE Censo 2022, NASA Landsat 9, InfoDengue, Open-Meteo | ![Pronto v1](https://img.shields.io/badge/Pronto%20v1-10B981?style=flat-square) |
| **02** | **O Bolso do Teresinense** *(Gasolina, Voos & Solar)* | `02-bolso-teresina/` | `teresinapedia.online/bolso` | ANP, ANAC VRA (`SBTE`), INPE Atlas Solar, ANEEL | ![No ar](https://img.shields.io/badge/No%20ar-10B981?style=flat-square) |
| **03** | **Energia & Mobilidade Urbana** *(Apagões & Ônibus)* | [`03-energia-e-onibus/`](./03-energia-e-onibus) | `teresinapedia.online/infra` | ANEEL (DEC/FEC & Compensações), OpenStreetMap, IBGE, Landsat 9, Open-Meteo | ![No ar](https://img.shields.io/badge/No%20ar-10B981?style=flat-square) |
| **04** | **Meio Ambiente, Calor & 40 Anos de Cidade** | [`04-calor-queimadas-40anos/`](./04-calor-queimadas-40anos) | `teresinapedia.online/ambiente` | Landsat 9, INPE BDQueimadas, MapBiomas Col. 11 (1985–2025), Open-Meteo, IBGE | ![No ar](https://img.shields.io/badge/No%20ar-10B981?style=flat-square) |
| **05** | **Desertos de Serviços & Economia Local** | `05-desertos-servicos-cnpj/` | `teresinapedia.online/servicos` | Receita Federal (CNPJ Teresina) + População IBGE | ![Na fila](https://img.shields.io/badge/Na%20fila-27272A?style=flat-square) |
| **06** | **Política, Contas Públicas & Consumidor** | `06-politica-obras-consumidor/` | `teresinapedia.online/politica` | Câmara Municipal (SAPL), TSE, DOM, TCE-PI, Consumidor.gov | ![Na fila](https://img.shields.io/badge/Na%20fila-27272A?style=flat-square) |
| **07** | **Termômetro da Inflação & Custo de Vida** | [`07-inflacao-e-precos/`](./07-inflacao-e-precos) | `teresinapedia.online/inflacao` | IBGE SIDRA, BCB SGS, DIEESE, SINAPI-PI, ANP | ![No ar](https://img.shields.io/badge/No%20ar-10B981?style=flat-square) |
| **00** | **Portal Central + Copiloto Global** | `00-portal-central/` | `teresinapedia.online` | Agregação de todos os 7 Especiais | ![Fase final](https://img.shields.io/badge/Fase%20final-18181B?style=flat-square) |

---

## ⭐ Especial #1 em Destaque

O [**Especial #1 — Raio-X dos Bairros & Clima (`01-bairros-e-clima/`)**](./01-bairros-e-clima) já está rodando com **4 pipelines de dados reais**:

### 1. Raio-X dos 123 Bairros & `IQV-THE v1.0` (`/bairros`)
- **Mapa coroplético interativo** com a malha oficial dos 123 bairros do IBGE (`CD2022`).
- **Índice de Qualidade de Vida de Teresina — [`IQV-THE v1.0`](./iqv-the)** (`0–100`, protocolo **OCDE/JRC 2008**, média ponderada `51,6/100` em `121` bairros elegíveis) com **5 pilares independentes** agregados por média geométrica ponderada:
  1. **Saneamento & Saúde Ambiental (30%):** esgoto escalonado (rede `41,1%` + fossa séptica), água na rede (`97,5%`), coleta de lixo (`98,7%`), banheiro exclusivo e conforto habitacional.
  2. **Clima & Conforto Térmico — B-R-O Bró (25%):** calor real de superfície via **Landsat 9** (`38,8 °C–51,4 °C`), sombra densa (`5+` árvores) e arborização (`1+`).
  3. **Acessibilidade & Caminhabilidade (15%):** calçada livre de obstáculos, rampa para cadeirante e existência de calçada.
  4. **Infraestrutura & Mobilidade (15%):** bueiro/drenagem, pavimentação, iluminação pública, ponto de ônibus e ciclovia.
  5. **Educação & Capital Humano (15%):** alfabetização 15+ geral e dos responsáveis (régua normativa `75–100%`).
- 👉 **Pasta dedicada do índice ([`iqv-the/`](./iqv-the)):** metodologia completa, dicionário de dados, CSV/JSON prontos e calculadora standalone em Python (`iqv_the.py`) para auditar, simular cenários ou adaptar a outras cidades.
- **6 visões integradas:** Mapa Coroplético, Radiografia das 5 Zonas (`Centro`, `Leste`, `Norte`, `Sul`, `Sudeste`), Ranking, Comparador A vs B, **Card Wrapped** exportável em PNG e Tabela Completa em CSV.

### 2. Calor de Satélite, B-R-O Bró & Dengue (`/clima`)
- **NASA/USGS Landsat 9 (Collection 2 Level-2):** temperatura real da superfície (LST) de **122 bairros** em passagem limpa (`0%` nuvens no B-R-O Bró), variando de **`38,8°C` a `51,4°C`** (mediana `45,9°C`).
- **Climatologia Open-Meteo (2023–2026):** série histórica mensal do B-R-O Bró cruzada com arborização por bairro.
- **Monitor InfoDengue (`2211001` — Fiocruz/FGV):** 205 semanas epidemiológicas, `Rt`, nível de alerta e boletim semanal baixável em PNG/CSV.

### 3. Copiloto "Pergunte a Teresina" (`/perguntar`)
- Motor determinístico sobre os JSONs reais com citações e links diretos para cada ficha. Para ativar respostas generativas, configure a [chave do Gemini e o Redis compartilhado](./01-bairros-e-clima/README.md#deploy-na-vercel).

---

## 🧩 Arquitetura do Monorepo

```mermaid
flowchart TB
    subgraph Shared["Base Compartilhada da Rede"]
        DS["DESIGN-SYSTEM.md<br/>Neutro Light/Dark + Azul Cirúrgico"]
        RM["ROADMAP.md<br/>Controle dos 6 Especiais"]
        SK[".agents/skills/<br/>UI · React · Tailwind · SEO"]
    end

    subgraph Pipelines["Pipelines Python (Dados Oficiais)"]
        P1["IBGE Censo 2022<br/>Entorno + Domicílios + Alfabetização"]
        P2["NASA/USGS Landsat 9<br/>Planetary Computer STAC (LST)"]
        P3["InfoDengue + Open-Meteo<br/>Epidemiologia + Clima"]
    end

    subgraph App01["01-bairros-e-clima/ (Next.js 16 + React 19)"]
        JSON["public/data/*.json + manifest.json"]
        UI["Mapa · 5 Zonas · Qualidade de Vida<br/>Clima & Dengue · Copiloto IA"]
        JSON --> UI
    end

    P1 & P2 & P3 --> JSON
    Shared -.-> App01
    App01 --> Hub["00-portal-central/<br/>teresinapedia.online (Fase Final)"]
```

<details>
<summary><strong>Ver estrutura completa de diretórios do repositório</strong></summary>

```text
teresinapedia/
├── .agents/                          # Skills compartilhadas (UI, React, Tailwind v4, SEO)
├── .github/                          # Templates de Issues e contribuição
├── docs/assets/                      # Banners vetoriais e assets de documentação
├── iqv-the/                          # Documentação oficial, dados CSV/JSON e CLI Python do IQV-THE v1.0
├── DESIGN-SYSTEM.md                  # Tokens Light/Dark, tipografia e contrato editorial
├── ROADMAP.md                        # Planejamento vivo dos 6 Especiais + Portal Central
├── CONTRIBUTING.md                   # Guia de contribuição e integridade de dados
├── LICENSE                           # Licença MIT
└── 01-bairros-e-clima/               # Especial #1 — Pronto v1
    ├── pipelines/                    # Scripts Python de coleta oficial (IBGE, Landsat, InfoDengue)
    ├── public/data/                  # JSONs auditáveis + GeoJSON + manifest.json
    └── src/
        ├── app/                      # Rotas Next.js (/, /bairros, /clima, /perguntar, /api/*)
        ├── components/               # Módulos, gráficos Recharts, mapa D3-Geo e UI
        └── lib/                      # Catálogo, formatação, export PNG/CSV e docs de métricas
```

</details>

---

## 📊 Fontes Oficiais & Integridade de Dados

Todos os datasets ativos estão registrados em [`01-bairros-e-clima/public/data/manifest.json`](./01-bairros-e-clima/public/data/manifest.json):

| Dataset | Origem Oficial | Cobertura | Status |
| :--- | :--- | :--- | :---: |
| `ibge_censo_2022` | IBGE Censo Demográfico 2022 + Malha CD2022 | **123 bairros** com polígonos e entorno urbano | 🟢 Real |
| `ibge_qualidade_vida` | IBGE Domicílios + Alfabetização + Entorno + Landsat 9 | **121/123 bairros elegíveis** · `IQV-THE v1.0` média `51,6/100` ([`iqv-the/`](./iqv-the)) | 🟢 Real |
| `landsat_calor_teresina` | NASA/USGS Landsat 9 C2L2 (Planetary Computer STAC) | **122 bairros** · passagem `0%` nuvens (`38,8°C–51,4°C`) | 🟢 Real |
| `infodengue_teresina` | InfoDengue (Fiocruz/FGV `2211001`) + Open-Meteo | **205 semanas** (`SE 01/23` a `SE 48/26`) | 🟢 Real |

> [!IMPORTANT]
> **Contrato de honestidade de dados:** Nenhum indicador oficial pode ser simulado ou preenchido com estimativa artificial. Todo cálculo fica aberto tanto nos scripts em `pipelines/` quanto no modal `Como essa métrica é feita?` dentro da interface.

---

## 🚀 Como Rodar Localmente (Desenvolvimento)

> Se você quer apenas acessar a Teresinapédia, entre direto em [**https://teresinapedia.online**](https://teresinapedia.online) — não é preciso instalar nada. Os passos abaixo são para quem deseja desenvolver localmente ou reexecutar os pipelines de dados.

### Pré-requisitos
- **Node.js 20+** e **npm**
- **Python 3.10+** *(opcional — apenas se quiser reexecutar a coleta dos pipelines oficiais)*

### 1. Clonar e subir o Especial #1
```bash
git clone https://github.com/eitotavs/teresinapedia.git
cd teresinapedia/01-bairros-e-clima
npm install
npm run dev
```
Acesse **`http://localhost:3000`** no navegador.

> **Windows (PowerShell com ExecutionPolicy restrita):** use `npm.cmd install` e `npm.cmd run dev`.

### 2. Atualizar os dados oficiais reais *(opcional)*
```bash
cd 01-bairros-e-clima
python pipelines/sync_all.py
```

### 3. Ativar IA generativa no Copiloto *(opcional)*
Copie [`.env.example`](./01-bairros-e-clima/.env.example) para `.env.local` dentro de `01-bairros-e-clima/` e siga a [configuração do Gemini e do Redis](./01-bairros-e-clima/README.md#deploy-na-vercel) para ativar respostas generativas.

---

## 🤝 Contribuição & Licença

Contribuições são muito bem-vindas — especialmente novos datasets públicos do Piauí, melhorias de acessibilidade, revisão metodológica de indicadores ou novos módulos do [ROADMAP.md](./ROADMAP.md). Veja o guia em [CONTRIBUTING.md](./CONTRIBUTING.md).

Distribuído sob a licença **MIT**. Consulte [LICENSE](./LICENSE) para mais detalhes.

<div align="center">
  <br />
  <sub>Feito com dados públicos abertos para Teresina, Piauí (IBGE 2211001) · Rede Teresinapédia</sub>
</div>
