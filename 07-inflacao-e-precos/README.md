# Especial #7 — Termômetro da Inflação (`07-inflacao-e-precos/`)

Módulo independente da **Rede Teresinapédia** dedicado a inflação oficial (IBGE/BCB) e indicadores de custo de vida realmente coletados em Teresina e no Piauí.

> **Nota metodológica essencial:** Teresina **não** integra as áreas de pesquisa do IPCA/INPC do IBGE (16 áreas até dez/2026; 17 a partir de jan/2027 com Cuiabá). Esta página separa explicitamente o **IPCA Brasil + referências do Nordeste** (RM Fortaleza, RM Recife e município de São Luís) dos dados **locais** coletados em Teresina/PI (**DIEESE Cesta Básica**, **SINAPI-PI**, **CEPRO-PI** e **ANP**).

## Fontes oficiais
- **IBGE SIDRA `7060` (2020+, POF 2017–2018)** e **`1419` (2012–2019, POF 2008–2009):** variações mensal, no ano, 12 meses e peso mensal.
- **IBGE SIDRA `1737`:** série histórica longa do IPCA Brasil (1980+).
- **Banco Central (SGS):** `433` (IPCA), `188` (INPC), `189` (IGP-M) e `4449` (preços administrados).
- **DIEESE/Conab:** cesta básica de alimentos em Teresina (a partir de ago/2025).
- **IBGE/Caixa SINAPI-PI (`2296` e `6586`):** custo estadual da construção civil (R$/m²).
- **ANP:** etanol, diesel S10/S500 e GLP em Teresina (reaproveita planilhas LPC em `02-bolso-teresina/pipelines/.cache/` quando não há cópia local).

## Como rodar localmente

```bash
cd 07-inflacao-e-precos
npm install
npm run dev
```

Para atualizar os dados oficiais:

```bash
python pipelines/inflacao.py           # consulta APIs oficiais
python pipelines/inflacao.py --offline # usa somente o cache local
```

Para validar:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Próxima transição oficial (jan/2027)
De acordo com a **Nota Técnica nº 02/2026 do IBGE**, a partir da referência **janeiro de 2027** (divulgada em fevereiro de 2027), o IPCA adota os pesos da **POF 2024–2025** (353 subitens) e passa de 16 para 17 áreas (com a inclusão de Cuiabá/MT). A atualização da coleta será aplicada após a divulgação oficial de fev/2027.
