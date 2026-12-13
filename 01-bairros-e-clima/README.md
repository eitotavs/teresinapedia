<div align="center">

# Teresinapédia — Especial #1: Bairros, Qualidade de Vida & Clima

[![IBGE 2211001](https://img.shields.io/badge/IBGE-2211001%20Teresina-2563EB?style=flat-square)](./public/data/manifest.json)
[![Bairros](https://img.shields.io/badge/Censo%202022-123%20Bairros-10B981?style=flat-square)](./public/data/ibge_censo_2022.json)
[![Landsat 9](https://img.shields.io/badge/NASA%20Landsat%209-38.8°C%20a%2051.4°C-F59E0B?style=flat-square)](./public/data/landsat_calor_teresina.json)
[![InfoDengue](https://img.shields.io/badge/InfoDengue-205%20Semanas-3B82F6?style=flat-square)](./public/data/infodengue_teresina.json)

**Raio-X completo dos 123 bairros oficiais de Teresina (PI) com Qualidade de Vida em 4 pilares, mapa térmico real por satélite (Landsat 9), climatologia do B-R-O Bró, monitor da dengue e Copiloto IA.**

[← Voltar para a raiz do monorepo](../README.md) • [Design System](../DESIGN-SYSTEM.md) • [Roadmap](../ROADMAP.md)

</div>

---

## O que está no ar (100% Dados Reais)

| Rota | Módulo | Destaques |
| :--- | :--- | :--- |
| **`/`** | **Capa Editorial** | Busca instantânea nos 123 bairros, mapa interativo na home, telemetria em tempo real e atalhos rápidos |
| **`/bairros`** | **Raio-X dos 123 Bairros** | Mapa coroplético D3-Geo, **Qualidade de Vida (4 pilares)**, Radiografia das 5 Zonas, Ranking, Comparador A vs B, **Card Wrapped PNG** e Tabela CSV |
| **`/clima`** | **Calor, B-R-O Bró & Dengue** | Temperatura de superfície **NASA/USGS Landsat 9**, climatologia **Open-Meteo (2023–2026)** e série semanal **InfoDengue (`2211001`)** com boletim PNG/CSV |
| **`/perguntar`** | **Copiloto "Pergunte a Teresina"** | Consulta em linguagem natural sobre os JSONs reais com citações e suporte opcional a `GEMINI_API_KEY` / OpenAI-compatible |

---

## Fórmula da Qualidade de Vida (0–100)

Calculada em [`pipelines/fetch_ibge_qualidade_vida.py`](./pipelines/fetch_ibge_qualidade_vida.py) como média equilibrada de **4 pilares (25% cada)**:

1. **Saneamento & Educação:** água na rede geral, esgoto na rede, coleta de lixo e alfabetização 15+ (`IBGE Censo 2022`).
2. **Infraestrutura da Rua:** pavimentação/asfalto, iluminação pública e bueiro/drenagem.
3. **Caminhabilidade:** calçada, calçada livre de obstáculos e rampa para cadeirante.
4. **Clima & Verde:** arborização, sombra densa (5+ árvores) e conforto térmico de superfície (`Landsat 9`).

---

## Como Rodar *(temporário — site no ar em breve)*

> [!NOTE]
> Por enquanto este Especial precisa ser rodado localmente via terminal. O objetivo é hospedá-lo em um site de verdade em breve para acesso direto pelo navegador, sem precisar instalar nada.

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

### Variáveis de Ambiente *(Opcional)*
Copie [`.env.example`](./.env.example) para `.env.local` se quiser ativar respostas generativas no Copiloto (`/perguntar`):
- `GEMINI_API_KEY` / `GEMINI_MODEL`
- ou `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL`
