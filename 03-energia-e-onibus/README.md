# Especial #03 — Luz e Linha (`03-energia-e-onibus`)

Módulo independente da **Rede Teresinapédia** (`basePath: "/infra"`) dedicado a energia elétrica e mobilidade urbana em Teresina (PI).

## Módulos e Rotas

- **`/infra` (3.1 Mapa dos Apagões — ANEEL · Equatorial Piauí):**
  - Duração (**DEC**) e frequência (**FEC**) reais dos apagões por conjunto elétrico vinculado a Teresina (`CodMunicipio = 2211001` no dataset oficial ANEEL `IndQual Município`, CNPJ `06840748000189`).
  - Separação transparente entre os **10 conjuntos exclusivos de Teresina** e os **4 conjuntos compartilhados** com municípios vizinhos (ciclo regulatório 2024–2028), preservando códigos oficiais sem fundir séries pré e pós-reconfiguração de 2024.
  - **Extra #03a — Apagão × Clima:** cruzamento da média mensal de DEC (2020–2025) com a climatologia mensal real de Teresina (Open-Meteo), comparando período chuvoso (Jan–Abr), transição (Mai–Ago) e B-R-O Bró (Set–Dez).
  - **Extra #03b — Compensações Pagas & Guia REN 1000/2021:** valores reais em R$ pagos pela Equatorial Piauí por conjunto (2024–2026) + guia informativo em cada ficha sobre `DIC`, `FIC`, `DMIC` e `DICRI` na conta de luz.
- **`/infra/onibus` (3.2 Cadê o Ônibus? & Esperar Ônibus no Sol):**
  - Mapa SVG interativo (`d3-geo`) sobre os **123 bairros oficiais do IBGE** cruzando paradas/terminais do **OpenStreetMap (Overpass API)** via *spatial join* (ponto-em-polígono em Python puro), entorno de domicílios do **IBGE Censo 2022 (Tabela 10171)** e temperatura real de superfície do satélite **NASA/USGS Landsat 9** (passagem limpa 10/09/2025).
  - **Extra #03c — Esperar Ônibus no Sol (0–100):** índice composto transparente (40% calor Landsat 9, 30% déficit de arborização IBGE, 20% baixa presença de ponto IBGE, 10% baixa densidade de paradas OSM) para destacar bairros críticos.
  - Lista das rotas de ônibus mapeadas no OSM (`relation[route=bus]`) e aviso explícito sobre a ausência de API aberta de GPS em tempo real do Inthegra/STRANS e de base estruturada aberta de subsídios.

## Fontes Oficiais e Limitações

1. **ANEEL Dados Abertos:**
   - [Indicadores Coletivos de Continuidade (DEC e FEC), Limites e Compensações](https://dadosabertos.aneel.gov.br/dataset/indicadores-coletivos-de-continuidade-dec-e-fec)
   - [IndQual Município](https://dadosabertos.aneel.gov.br/dataset/indqual-municipio)
   - *Limitação:* conjuntos elétricos correspondem a áreas de subestações e não coincidem 1:1 com bairros do IBGE. A série granular de compensações pagas (`PGUC*`) inicia em 2024 na base da ANEEL.
2. **OpenStreetMap (Overpass API) + IBGE Censo 2022 + NASA/USGS Landsat 9:**
   - *Limitação:* não existe API aberta sem autenticação de GPS em tempo real do Inthegra (STRANS) nem GTFS público municipal. Atributos como `shelter=yes` no OSM refletem mapeamento colaborativo — a ausência da tag indica "não registrado no OSM", não necessariamente ausência física de abrigo.

## Comandos

```powershell
# Atualizar dados oficiais (requer rede; use --offline para reconstruir a partir do cache)
python pipelines/sync_all.py
python pipelines/sync_all.py --offline

# Validação de tipos, lint, testes unitários (Node + Python), build e QA no Chrome headless
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run qa
```

## Modo de Stress de UI (`?stress=1`)

Adicione `?stress=1` à URL (`/infra?stress=1` ou `/infra/onibus?stress=1`) para injetar um registro sintético extremo (nome longo, `n=1`, campo `null`, valor elevado) no topo da listagem para inspeção visual de truncamento, pluralização e zero overflow — sem alterar as médias oficiais.
