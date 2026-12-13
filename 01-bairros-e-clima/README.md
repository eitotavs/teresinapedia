# Teresinapédia — Especial #1: Raio-X dos Bairros & Clima de Teresina

Atlas cívico apartidário de **dados públicos reais + IA sobre Teresina, Piauí** (IBGE `2211001`), focado 100% em entregar o **Especial #1 (Raio-X dos 123 Bairros + Clima/B-R-O Bró & Dengue)** pronto para publicação, com identidade visual própria em **azul cobalto escuro**.

## O que está no ar (100% Dados Reais)

- **`/` (Capa Editorial Especial #1):** busca instantânea por qualquer um dos 123 bairros direto no hero, telemetria real ao vivo e atalhos para o mapa, 5 zonas, Card Wrapped, B-R-O Bró e IA.
- **`/bairros` (Raio-X dos 123 Bairros — IBGE Censo 2022):**
  - **12 indicadores reais** (Índice Urbano 0–100, arborização, arborização densa 5+ árvores, iluminação, asfalto, calçada, obstáculos na calçada, rampa cadeirante, bueiro, ponto de ônibus, ciclovia e população).
  - **6 abas:** Mapa Coroplético interativo, Radiografia das 5 Zonas (`Centro`, `Leste`, `Norte`, `Sul`, `Sudeste`), Ranking, Comparador A vs B, Card Wrapped baixável em PNG e Tabela Completa em CSV.
  - Fichas individuais clicáveis com link próprio (`?ficha=...`) e sincronização total de filtros via URL.
- **`/clima` (Clima, B-R-O Bró & Monitor da Dengue):**
  - Climatologia real mês a mês via **Open-Meteo (2023–2026)** destacando o B-R-O Bró (`40,8°C` de pico, `493` dias ≥ 36°C) cruzado com os bairros menos arborizados do IBGE.
  - Monitor epidemiológico semanal **InfoDengue (`2211001`)** com 205 semanas, `Rt`, nível de alerta, boletim semanal em PNG e tabela completa em CSV.
- **`/perguntar` (Copiloto "Pergunte a Teresina"):** consulta estruturada nos JSONs reais com links diretos e suporte opcional a `GEMINI_API_KEY` via `.env.local`.

## Como Rodar

```bash
npm install
python pipelines/sync_all.py
npm run dev
```
