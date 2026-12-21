<div align="center">

# Teresinapédia — Especial #1: Bairros, Qualidade de Vida & Clima

[![IBGE 2211001](https://img.shields.io/badge/IBGE-2211001%20Teresina-2563EB?style=flat-square)](./public/data/manifest.json)
[![Bairros](https://img.shields.io/badge/Censo%202022-123%20Bairros-10B981?style=flat-square)](./public/data/ibge_censo_2022.json)
[![Landsat 9](https://img.shields.io/badge/NASA%20Landsat%209-38.8°C%20a%2051.4°C-F59E0B?style=flat-square)](./public/data/landsat_calor_teresina.json)
[![InfoDengue](https://img.shields.io/badge/InfoDengue-205%20Semanas-3B82F6?style=flat-square)](./public/data/infodengue_teresina.json)

**Raio-X completo dos 123 bairros oficiais de Teresina (PI) com o índice [`IQV-THE v1.0`](../iqv-the) em 5 pilares (OCDE/JRC), mapa térmico real por satélite (Landsat 9), climatologia do B-R-O Bró, monitor da dengue e Copiloto IA.**

[**Site oficial (teresinapedia.online)**](https://teresinapedia.online) • [← Voltar para a raiz do monorepo](../README.md) • [**Pasta oficial do IQV-THE v1.0**](../iqv-the) • [Design System](../DESIGN-SYSTEM.md) • [Roadmap](../ROADMAP.md)

</div>

---

## O que está no ar (100% Dados Reais)

| Rota | Módulo | Destaques |
| :--- | :--- | :--- |
| **`/`** | **Capa Editorial** | Busca instantânea nos 123 bairros, mapa interativo na home, telemetria em tempo real e atalhos rápidos |
| **`/bairros`** | **Raio-X dos 123 Bairros** | Mapa coroplético D3-Geo, **`IQV-THE v1.0` (5 pilares)**, Radiografia das 5 Zonas, Ranking, Comparador A vs B, **Card Wrapped PNG** e Tabela CSV |
| **`/clima`** | **Calor, B-R-O Bró & Dengue** | Temperatura de superfície **NASA/USGS Landsat 9**, climatologia **Open-Meteo (2023–2026)** e série semanal **InfoDengue (`2211001`)** com boletim PNG/CSV |
| **`/perguntar`** | **Copiloto "Pergunte a Teresina"** | Consulta em linguagem natural sobre os JSONs reais com citações e suporte opcional ao Gemini |

---

## Fórmula do `IQV-THE v1.0` (0–100)

Calculado em [`pipelines/fetch_ibge_qualidade_vida.py`](./pipelines/fetch_ibge_qualidade_vida.py) seguindo o protocolo **OCDE/JRC (2008)** com **5 pilares independentes** agregados por **média geométrica ponderada** (16 indicadores reais, 121 bairros elegíveis):

1. **Saneamento & Saúde Ambiental (30%):** esgoto escalonado (rede + fossa séptica), água na rede geral, coleta de lixo, banheiro exclusivo e moradores/domicílio.
2. **Clima & Conforto Térmico — B-R-O Bró (25%):** temperatura de superfície (`Landsat 9`), arborização densa (`5+` árvores) e arborização (`1+`).
3. **Acessibilidade & Caminhabilidade (15%):** calçada livre de obstáculos, rampa para cadeirante e existência de calçada.
4. **Infraestrutura & Mobilidade Urbana (15%):** bueiro/drenagem, pavimentação, iluminação pública, ponto de ônibus e ciclovia.
5. **Educação & Capital Humano (15%):** alfabetização 15+ geral e dos responsáveis (régua normativa `75–100%`).

👉 Consulte a metodologia completa, dicionário de dados, CSV/JSON prontos e CLI Python em [**`../iqv-the/`**](../iqv-the).

---

## Como rodar localmente

```bash
# Instalar dependências
npm install

# Rodar servidor de desenvolvimento (http://localhost:3000)
npm run dev

# (Opcional) Reexecutar todos os pipelines de dados oficiais
python pipelines/sync_all.py

# Build de produção
npm run build
```

## Deploy na Vercel

Configure o projeto com o preset **Next.js** e o **Root Directory** `01-bairros-e-clima`. Com o projeto vinculado, rode `vercel deploy --environment preview` a partir da raiz do repositório. O build usa os JSONs versionados em `public/data/`. Rode `npm run sync:data` localmente para atualizá-los.

O app roda sem variáveis personalizadas. Para usar o Gemini, configure `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` no ambiente da Vercel ou em `.env.local`. Use o mesmo Redis e o mesmo limite em todas as implantações que compartilham a cota do Gemini. `GEMINI_REQUESTS_PER_MINUTE` define o limite total em qualquer intervalo de 60 segundos e tem valor padrão 10. `GEMINI_MODEL` é opcional e usa `gemini-2.5-flash` por padrão.

O copiloto usa os JSONs do projeto para responder localmente quando o Gemini não está configurado, quando o limite é atingido ou quando o Redis ou o Gemini está indisponível.

`SITE_URL` é opcional e define a URL base dos metadados. Se estiver ausente, o preview usa `VERCEL_URL`, fornecida pela Vercel. Fora do preview, a URL padrão é `https://www.teresinapedia.online`. Consulte o [`.env.example`](./.env.example).
