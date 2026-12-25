# Relatório Matinal — Missão Noturna Rede Teresinapédia (`25/12/2026`)

> **Branch:** `feat/especiais-03-04-noite` (a partir de `main` `a4f665f`)  
> **Escopo executado:** Construção, auditoria, QA visual/a11y/LCP, integração no portal central e publicação em produção na Vercel dos **Especiais #03 (`/infra`)** e **#04 (`/ambiente`)**, criação do painel **`/status`**, evolução do **Copiloto `/perguntar` v3**, atualização dos scripts/GitHub Actions, pesquisa técnica dos **Especiais #05 e #06** e pautas/roteiros locais de lançamento.

---

## 1. O que foi publicado ao vivo (URLs & HTTP Status)

Todos os 3 projetos Vercel foram publicados em produção (`0` runtime errors nas últimas 24h) e verificados ao vivo sob o domínio principal **`https://www.teresinapedia.online`** (zero 404, zero erros de console, zero erro de hidratação React, tema claro/escuro compartilhado na mesma origem):

| Rota ao vivo | Projeto Vercel | HTTP | LCP real (Desktop) | Conteúdo verificado |
| :--- | :--- | :---: | :---: | :--- |
| `https://www.teresinapedia.online/` | `teresinapedia` | `200` | `492 ms` | Portal central com **5 no ar** e chips vivos reais de `01`, `02`, `03`, `04`, `07` |
| `https://www.teresinapedia.online/opengraph-image` | `teresinapedia` | `200` | — | PNG `1200×630` dinâmico atualizado |
| `https://www.teresinapedia.online/status` | `teresinapedia` | `200` | `156 ms` | Painel de Transparência lendo os 5 `manifest.json` (`16` datasets, filtros e CSV) |
| `https://www.teresinapedia.online/data/rede_resumo.json` | `teresinapedia` | `200` | — | Resumo consolidado (`15,4 KB`) cobrindo `02`, `03`, `04` e `07` |
| `https://www.teresinapedia.online/data/rede_status.json` | `teresinapedia` | `200` | — | Catálogo consolidado (`18,2 KB`) para `/status` |
| `https://www.teresinapedia.online/sitemap.xml` | `teresinapedia` | `200` | — | Inclui `/infra`, `/infra/onibus`, `/ambiente`, `/ambiente/queimadas`, `/ambiente/40-anos`, `/status` |
| `https://www.teresinapedia.online/bairros` | `teresinapedia` | `200` | — | Preservado intacto (não sobrescrito) |
| `https://www.teresinapedia.online/perguntar` | `teresinapedia` | `200` | `384 ms` | Copiloto v3 + `POST /api/ask` (`5/5` perguntas de `03` e `04` respondidas com `200 OK`) |
| `https://www.teresinapedia.online/infra` | `teresinapedia-infra` | `200` | `560 ms` | **3.1 Mapa dos Apagões (ANEEL)** + Apagão × Clima + Guia REN 1000/2021 |
| `https://www.teresinapedia.online/infra/onibus` | `teresinapedia-infra` | `200` | `148 ms` | **3.2 Cadê o Ônibus? & Esperar Ônibus no Sol** (mapa `d3-geo` 123 bairros + OSM) |
| `https://www.teresinapedia.online/infra/opengraph-image` | `teresinapedia-infra` | `200` | — | PNG `1200×630` dinâmico (`64 KB`) com números reais |
| `https://www.teresinapedia.online/infra/data/manifest.json` | `teresinapedia-infra` | `200` | — | Manifesto padronizado (`2` datasets `real`) |
| `https://www.teresinapedia.online/ambiente` | `teresinapedia-ambiente` | `200` | `568 ms` | **4.1 Ilhas de Calor & Índice de Forno** + Comparador A vs B + Card Wrapped PNG 2× |
| `https://www.teresinapedia.online/ambiente/queimadas` | `teresinapedia-ambiente` | `200` | `180 ms` | **4.2 Radar de Queimadas & Rosa dos Ventos** (INPE + Open-Meteo) |
| `https://www.teresinapedia.online/ambiente/40-anos` | `teresinapedia-ambiente` | `200` | `144 ms` | **4.3 Teresina em 40 Anos** (MapBiomas Col. 11 + slider GSAP `prefers-reduced-motion`) |
| `https://www.teresinapedia.online/ambiente/opengraph-image` | `teresinapedia-ambiente` | `200` | — | PNG `1200×630` dinâmico (`71 KB`) com números reais |
| `https://www.teresinapedia.online/ambiente/data/manifest.json` | `teresinapedia-ambiente` | `200` | — | Manifesto padronizado (`3` datasets `real`) |
| `https://www.teresinapedia.online/bolso` e `/inflacao` | `bolso` / `inflacao` | `200` | — | Regressão zero nos Especiais existentes |

> **Observabilidade adicionada (`custom-metrics`):** `@vercel/functions` (`^4.0.8`) instalado em `01-bairros-e-clima` emitindo `ask.requests` (`{ outcome, mode }`) e `ask.duration_ms` (`{ mode }`) em `src/app/api/ask/route.ts`.

---

## 2. Fontes Reais Usadas × Limitações / Lacunas Documentadas

**Zero dados fictícios disfarçados de oficiais.** Todos os 5 novos datasets dos Especiais `#03` e `#04` nasceram de pipelines Python reproduzíveis com `status: "real"`:

| Especial | Dataset | Fonte Oficial Real | Cobertura / Registros | O que ficou de fora / Limitações explícitas |
| :---: | :--- | :--- | :--- | :--- |
| **#03** | `aneel_apagoes` | ANEEL Dados Abertos (`IndQual CodMunicipio=2211001`, Indicadores Coletivos DEC/FEC, Limites e Compensações `PGUC*`) — Equatorial PI (`06840748000189`) + Open-Meteo | `956` linhas mensais (`2020-01` a `2026-10`), `14` conjuntos ativos (`10` exclusivos + `4` compartilhados) | Conjuntos seguem subestações (não bairros IBGE); reconfiguração ANEEL 2024 preservada sem fusão artificial; `2026` parcial até out/2026; série granular de compensações inicia em 2024. |
| **#03** | `osm_onibus_calor` | OpenStreetMap (Overpass API) + IBGE Censo 2022 (`Tabela 10171`) + NASA/USGS Landsat 9 (`10/09/2025`) | `711` pontos OSM (`667` paradas + `44` terminais) + `3` rotas, *spatial join* nos `123` bairros | **Sem API aberta de GPS em tempo real do Inthegra/STRANS** (exige credenciais privadas; Teresina não publica GTFS aberto) e **sem base pública estruturada de subsídios por linha**. Para completar no futuro: pedido LAI à STRANS/PMT por GTFS + planilha de subsídios. Tag `shelter=yes` do OSM é colaborativa (sinalizada na UI e no manifesto). |
| **#04** | `ilhas_calor` | NASA/USGS Landsat 9 C2L2 (`ST_B10`, `10/09/2025`, 0% nuvens) + IBGE Censo 2022 + Open-Meteo (`2023–2026`) | `123` bairros (`120` elegíveis; `3` inelegíveis documentados), `5` zonas, `12` meses | Mede temperatura de superfície (`LST` às ~10h15), não do ar. Santa Rosa (2 dom.) e Redonda (22 dom.) inelegíveis; Árvores Verdes sem pixel térmico válido. |
| **#04** | `queimadas_vento` | INPE BDQueimadas (`AQUA_M-T`, CSVs `2016–2025` + GeoServer WFS oficial `2026` até `18/12/2026`) + Open-Meteo Archive Vento 10m (`2023–2026`) | `5.060` focos (`750` Teresina, `1.468` Timon-MA, `2.842` entorno) + `1.450` dias de vento | Usa satélite de referência (`AQUA_M-T`, ~1 km) para comparabilidade histórica (subestima pequenos focos urbanos). Exposição por zona é estimativa geométrica de vento a 10m, não modelo químico de dispersão de PM2,5. |
| **#04** | `mapbiomas_40anos` | MapBiomas Brasil — **Coleção 11** (`30m`, cobertura municipal `2211001` e comparativo Timon `2112209`) | `41` anos consecutivos (`1985–2025`), 5 macro-classes + subclasses nível 3 | Mede território municipal completo (urbano + rural, ~139,1 mil ha) em estoque líquido anual, não matriz pixel a pixel de transição. |

---

## 3. Achados Editoriais Mais Fortes (Prontos para Virar Vídeo!)

1. **O mito do calor nos apagões (`#03` — ANEEL + Open-Meteo):**
   - Em `2025`, **6 dos 14 conjuntos** ligados a Teresina estouraram o teto regulatório da ANEEL. Nos exclusivos urbanos, **Poty (`12,69 h`)** ficou quase o dobro no escuro em comparação a **Jockey (`7,00 h`)** e **Marquês (`7,62 h`)**. Nos compartilhados/borda, **Marambáia atingiu `47,52 horas` sem luz em 2025** (mais que o dobro do teto de `23 h`!).
   - **Virada contraintuitiva:** os apagões em Teresina têm padrão bimodal com **pico na chuva (`1,61 h/mês`, pior mês em Março `1,96 h/mês`, correlação `r = +0,55` com chuva)**, segunda alta no B-R-O Bró (`1,40 h/mês`) e mínimo em Junho (`0,87 h/mês`).
   - **Dinheiro na conta:** entre `2024` e `out/2026`, a Equatorial Piauí pagou **R$ 13,32 milhões** em compensações por violação de limites (REN 1000/2021) nesses 14 conjuntos (`R$ 5,61 mi` só em 2025).
2. **247 mil teresinenses esperando ônibus no sol crítico (`#03` — OSM + IBGE + Landsat 9):**
   - `27` bairros somando **247.838 moradores** estão em exposição solar crítica (score `≥ 70/100`), liderados por **Redenção (`88,4`, `47,8 °C`, `16,5%` árvores, `0,99%` ponto IBGE)**, **Triunfo (`84,5`)**, **Vila São Francisco (`83,1`)**, **Parque Jacinta (`80,1`, `49,3 °C`)** e **Portal da Alegria (`80,0`)**.
   - Apenas **`9,17%`** dos domicílios têm ponto de ônibus na face da quadra (IBGE 2022) e **`36` de `123` bairros** não têm nenhuma parada mapeada no OSM.
3. **Quem manda fumaça para Teresina? (`#04` — INPE + Open-Meteo Vento):**
   - **`85,2%`** dos `5.060` focos no cinturão (`2016–2026`) acontecem **fora de Teresina**: **Timon-MA (`1.468`)** tem quase o dobro de **Teresina (`750`)**, seguido por Caxias-MA (`1.219`) e Matões-MA (`730`).
   - Em `2026`, Teresina chegou a **`89` focos** (maior patamar desde `2017`, `+30,9%` sobre `2025`). No B-R-O Bró (`70,9%` dos focos; Outubro `29,8%`), o vento gira para **Nordeste/Leste (`16,1 km/h`)** empurrando fumaça para **Oés-Sudoeste** — deixando **Zona Sul**, **Centro** e **Norte** mais a sotavento.
4. **Teresina em 41 anos de satélite (`#04` — MapBiomas Coleção 11, `1985–2025`):**
   - A mancha urbana **cresceu `2,70×`**: de `7.190,7 ha` (`5,17%`) para `19.406,0 ha` (`13,95%`) — **`+17.108 campos de futebol`** (maior salto anual em `1999`: `+782,5 ha`).
   - A vegetação nativa **recuou `-21,0%`** (`-26.918,4 ha`, **`37.701` campos de futebol perdidos**), a agropecuária saltou **`11,7×`**, e a lâmina d'água (rios Poti/Parnaíba e lagoas) caiu **`-28,1%`** (`-642,7 ha`).
5. **Índice de Forno & Risco Térmico Duplo 60+ (`#04` — Landsat 9 + IBGE):**
   - Amplitude térmica de **`12,6 °C`** na mesma manhã (`10,5 °C` entre os 120 elegíveis: Olarias `38,8 °C` vs Parque Jacinta `49,3 °C`). **Redenção** lidera o Índice de Forno (`75,9/100`), enquanto **Centro (`74,7/100` — `30,1%` idosos + `46,1 °C`)**, **Parque do Piauí (`74,4`)** e **Saci (`74,4`)** lideram o risco duplo para idosos 60+.

> **Extra Fase 5 concluído:** `ferramentas-video/shared/gerar-pautas.py` atualizado com 4 pautas reais de `#03` e `#04` (itens 8–11) e 2 roteiros V2 locais gerados (sem renderização e **sem postar no Buffer**):
> - `ferramentas-video/projetos/lancamento-03-apagoes-chuva/roteiro.json`
> - `ferramentas-video/projetos/lancamento-04-teresina-40anos/roteiro.json`

---

## 4. Qualidade, Testes, Auditoria, Trade-offs & Correções de Produção

### Validação automatizada (`100% PASS`)
- **`scripts/check-all.ps1` (5 projetos: `01`, `02`, `03`, `04`, `07`):** `18/18` checks verdes (`tsc`, `typecheck`, `lint`, `node --test`, `python -m unittest`, `next build`).
- **`python scripts/audit-dados.py`:** `0` novos warnings (`2` warnings pré-existentes documentados de outliers reais `n=1` da ANAC no Projeto 02: `MWM`, `SID`, `SBAR`).
- **QA Chromium local (`03`, `04` e `01`):**
  - `03-energia-e-onibus/tests/browser.mjs`: PASS em `1440px`, `390px`, `320px`, Light/Dark, PNG 2×, CSV UTF-8 BOM `;`, drawers `?ficha=...`, `?stress=1` (`break-ui`), OG `1200×630`.
  - `04-calor-queimadas-40anos/tests/browser.mjs`: PASS em `1440px`, `390px`, `320px`, Light/Dark, PNG 2× (painéis + Card Wrapped Ambiental), CSV BOM `;`, slider GSAP 40 Anos, `?ficha=...`, `?stress=1`.
  - Portal `01` (`Home`, `/status`, `/perguntar`, 5 intents `/api/ask`): PASS em `1440px` e `390px`, Light/Dark, a11y (1 H1, `<main>`, `<header>`, alt em imagens, botões nomeados).
- **QA Chromium ao vivo em produção (`www.teresinapedia.online`):**
  - **2 bugs reais pegos e corrigidos durante o QA em produção:**
    1. `React error #418` em `/status`: `formatDateBR` usava `new Date()` sem fuso fixo, gerando mismatch entre SSR em UTC (Vercel) e cliente em UTC-3 (Brasil). Corrigido com parsing puro `YYYY-MM-DD` → `DD/MM/YYYY`.
    2. 404s silenciosos de `?_rsc=` no segment prefetch do Next.js 16 atrás de rewrites Multi-Zone. Corrigido com `prefetch={false}` nos links internos de `03`/`04` e `<a>` para links cross-zone da Home (`01`), zerando 100% os 404s e erros de console em produção!
    3. Favicon 404 no portal `01` corrigido adicionando `01-bairros-e-clima/src/app/icon.svg`.

### Principais trade-offs técnicos documentados
1. **Mapas vetoriais `d3-geo` SVG em vez de `maplibre-gl`:** garantiu exportação PNG 2× 100% determinística via `html-to-image` (inclusive sem WebGL), navegação completa por teclado (roving tabindex + setas), zero dependência de tile server externo e **LCP de `144–568 ms`** em produção.
2. **Painel `/status` via snapshot consolidado (`rede_status.json`):** como cada Especial faz deploy independente na Vercel (sem acesso de filesystem às pastas irmãs em runtime), `scripts/build-rede-resumo.py` consolida os 5 `manifest.json` em `01-bairros-e-clima/public/data/rede_status.json` — mantendo `/status` estático (`LCP 156 ms`) e sempre sincronizado via `sync-dados.ps1` e GitHub Actions.
3. **Pesquisa `#05` e `#06` (`docs/pesquisa-05-06.md`):** confirmou que **Consumidor.gov.br (`#06.3`)**, **TSE 2024 (`#06.1` Fase A)** e **RFB CNPJ TOM `1219` + CNEFE 2022 (`#05`)** são 🟢 verdes e imediatos; identificou achado crítico de que a Câmara Municipal de Teresina não expõe SAPL REST padrão em `sapl.teresina.pi.leg.br` (🟡 Fase B / pedido LAI).

---

## 5. Git, Branch e Pendências Manuais para Revisão Matinal

### Commits atômicos criados na branch `feat/especiais-03-04-noite`
- `bc9373f` — `feat(03): cria Especial #03 (/infra) com ANEEL DEC/FEC e OSM Onibus + Calor`
- `4ccaaa7` — `feat(04): cria Especial #04 (/ambiente) com Ilhas de Calor, INPE Queimadas e MapBiomas 40 anos`
- `7d6374e` — `docs: adiciona pesquisa de fontes e viabilidade dos Especiais #05 e #06`
- `adbcfca` — `feat(portal): integra Especiais #03 (/infra) e #04 (/ambiente), painel /status, Copiloto v3 e automacao`
- `bf8bdf3` — `fix(prod): corrige hidratacao de data UTC em /status e desativa prefetch RSC cross-zone`
- *(+ commit deste relatório `docs/relatorio-noite-261225.md`)*

Todos os arquivos pré-existentes fora do escopo (`.agents/skills/*`, `skills-lock.json`, `..VIDEO PASTA/`, `.video-reference-review/`, `ferramentas-video/`, `AGENTS.md`, notas antigas de `.agent-memory/`) foram preservados intocados fora dos commits.

### Pendências manuais opcionais para você revisar de manhã
1. **Revisar e fazer merge/push da branch `feat/especiais-03-04-noite` → `main` no GitHub** (os 3 projetos já estão publicados em produção via Vercel CLI; conectar `teresinapedia-infra` e `teresinapedia-ambiente` ao repo GitHub na Vercel com `Root Directory` = `03-energia-e-onibus` e `04-calor-queimadas-40anos` automatizará futuros deploys via `git push`).
2. **Testar no celular físico (hardware real):** conferir sensação tátil do dock inferior flutuante, safe-area em iOS/Android e slider de 40 anos com toque (conforme checklist da skill `mobile-native`).
3. **Ativar 2FA na conta Vercel** (aviso emitido pelo Vercel CLI: `https://vercel.com/account/settings/authentication?setup=authenticator`).
4. **Opcional — Pedido LAI à STRANS/PMT e à Câmara Municipal:** caso queira evoluir `/infra/onibus` com GTFS/subsídios oficiais e preparar `#06.1` Fase B com proposições estruturadas da CMT.
