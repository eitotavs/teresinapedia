# Especial #04 — Teresina em 40 Verões (`/ambiente`)

> Parte da **Rede Teresinapédia** (`basePath: "/ambiente"`). Cruza temperatura real de superfície por satélite (Landsat 9), arborização e demografia por bairro (IBGE Censo 2022), focos oficiais de queimadas e vento real (INPE BDQueimadas + Open-Meteo) e 41 anos de uso e cobertura da terra (MapBiomas Brasil Coleção 11).

## Módulos

- **`/ambiente` — 4.1 Ilhas de Calor no B-R-O Bró**: mapa coroplético SVG (`d3-geo`) dos 123 bairros oficiais de Teresina, **Índice de Forno (0–100)**, **Risco Térmico Duplo (Calor × Idosos 60+)**, comparador bairro a bairro (A vs B), calendário térmico mensal do B-R-O Bró e **Card Wrapped Ambiental** exportável em PNG 2×.
- **`/ambiente/queimadas` — 4.2 Radar de Queimadas & Vento**: série 2016–2026 do Satélite de Referência do INPE (`AQUA_M-T`) para Teresina, Timon-MA e entorno imediato, mapa vetorial de focos (2024–2026), **Rosa dos Ventos real de 16 setores** (Open-Meteo 2023–2026, geral e B-R-O Bró) e estimativa direcional de exposição à fumaça por zona.
- **`/ambiente/40-anos` — 4.3 Teresina em 40 Anos**: linha do tempo anual **1985–2025 (41 anos)** da Coleção 11 do MapBiomas (resolução 30m) com slider interativo coreografado via GSAP (`gsap.matchMedia()` respeitando `prefers-reduced-motion`), comparador de quaisquer dois anos, detalhamento por subclasse, comparativo metropolitano com Timon-MA e tabela completa exportável em CSV.

## Fontes oficiais e integridade dos dados

1. **NASA/USGS Landsat 9 Collection 2 Level-2 (ST_B10)** — passagem limpa (0% nuvem) de `10/09/2025` (~10h15 local), sincronizada a partir dos dados validados do Especial #01 (`01-bairros-e-clima`).
2. **IBGE Censo Demográfico 2022** — Tabelas 9923 (população e idosos 60+), 9922 (domicílios) e 10171 (entorno urbanístico: arborização e vias com 5+ árvores) + Malha Oficial de Bairros CD2022.
3. **INPE BDQueimadas** — CSVs anuais consolidados de satélite de referência (`EstadosBr_sat_ref/PI`, `EstadosBr_sat_ref/MA` 2016–2024 e `Brasil_sat_ref` 2025) + GeoServer WFS oficial (`bdqueimadas2:focos`, `eh_satelite_referencia = true`, 2026).
4. **Open-Meteo Archive API** — série diária real de vento de superfície (10m), temperatura máxima do ar (2m) e chuva em Teresina (`2023–2026`).
5. **MapBiomas Brasil — Coleção 11 (30m)** — tabela oficial `MAPBIOMAS_BRAZIL-COL.11-BIOME_STATE_MUNICIPALITY.zip` (`COVERAGE_11`, 1985–2025) para Teresina (`2211001`) e Timon (`2112209`).

## Metodologia e limitações registradas

- **Índice de Forno (0–100)**: `0,45 × Norm(LST_mediana; 38–52°C) + 0,20 × Norm(LST_p90; 40–55°C) + 0,35 × (100 − (0,5 × Arborização + 0,5 × Arborização_5+))`. Elegíveis: 120 bairros com pixel Landsat válido e ≥ 50 domicílios. **Santa Rosa** (2 domicílios), **Redonda** (22 domicílios) e **Árvores Verdes** (0 pixels válidos) aparecem com transparência fora do ranking oficial.
- **Risco Térmico Duplo (0–100)**: `0,60 × Índice_de_Forno + 0,40 × Norm(%_Idosos_60+; 0–30%)`.
- **Estimativa direcional de fumaça**: cruzamento geométrico entre focos do B-R-O Bró (2020–2026) e vento de superfície (10m). **Não é modelo químico de dispersão de PM2,5** nem substitui estações locais de qualidade do ar.
- **Modo stress de UI (`?stress=1`)**: disponível em todas as 3 rotas para auditar resiliência visual com nomes extensos, valores nulos e contagens unitárias.

## Comandos

```powershell
# Reprocessar dados oficiais (online ou via cache local)
python pipelines/sync_all.py
python pipelines/sync_all.py --offline

# Validação de código, testes, build e QA no Chrome headless
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run qa
```
