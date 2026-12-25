# Roadmap & Controle de Projetos — Rede Teresinapédia (THE em Dados)

> Cada **Especial** é um projeto independente dentro de `Projetos Teresina/` — construído com profundidade editorial máxima, lançado em rota própria sob **`teresinapedia.online/<slug>`** (via `basePath` + *Next.js Rewrites*) e conectado pelo portal central.

---

## Onde Paramos Agora

- **Arquitetura ativa:** Pastas independentes por Especial na raiz sob o domínio único `www.teresinapedia.online/<slug>` (`basePath` + Next.js Rewrites) + painel de integridade `/status` e Copiloto `/perguntar` v3.
- **5 Especiais no ar em produção:**
  - `#01` (`01-bairros-e-clima/` → `/01`, `/bairros`, `/clima`, `/perguntar`, `/status`)
  - `#02` (`02-bolso-teresina/` → `/bolso`, `/bolso/voos`, `/bolso/solar`)
  - `#03` (`03-energia-e-onibus/` → `/infra`, `/infra/onibus`)
  - `#04` (`04-calor-queimadas-40anos/` → `/ambiente`, `/ambiente/queimadas`, `/ambiente/40-anos`)
  - `#07` (`07-inflacao-e-precos/` → `/inflacao`)
- **Na fila (pesquisa técnica concluída em [`docs/pesquisa-05-06.md`](./docs/pesquisa-05-06.md)):** `#05` (`/servicos`) e `#06` (`/politica`).

---

## Mapa dos Projetos Independentes

### `01-bairros-e-clima/` — Especial #1: Raio-X dos Bairros & Clima *(v1 pronta)*
- **Rota oficial:** `teresinapedia.online/01` *(módulos: `/bairros`, `/clima`, `/perguntar`)*
- [x] **1.1** Base Next.js + identidade original Azul Cobalto + exportação PNG/CSV + URL sync
- [x] **1.2** **Raio-X dos 123 Bairros (`/bairros`)** — *IBGE Censo 2022 (Tabelas 9923, 9922, 10171 + Malha CD2022)*: mapa coroplético, 12 indicadores, Índice Urbano, aba Por Zona (5 zonas), ranking, comparador A vs B, Card Wrapped e tabela CSV
- [x] **1.3** **Clima, B-R-O Bró & Dengue (`/clima`)** — *Open-Meteo (2023–2026) + InfoDengue (`2211001`)*: climatologia mensal do B-R-O Bró cruzada com arborização + série semanal de dengue, boletim PNG e tabela CSV
- [x] **1.4** **Copiloto IA v1 (`/perguntar`)** — Motor estruturado sobre os JSONs reais + suporte opcional `GEMINI_API_KEY`
- [ ] **1.5** Polimento final (usando skills `impeccable` + `seo-audit`), QA visual no navegador e deploy v1

---

### `02-bolso-teresina/` — Especial #2: O Bolso do Teresinense *(em desenvolvimento)*
- **Rota oficial:** `teresinapedia.online/bolso` *(projeto Vercel: `teresinapedia-bolso`)*
- [x] **2.0** Base independente com Next.js, temas claro e escuro, filtros por URL, PNG 2×, CSV e [manifesto das fontes](./02-bolso-teresina/public/data/manifest.json). Testes, lint, tipagem, build e QA local no Chrome.
- [x] **2.1** **Radar da Gasolina** (`/`) — ANP, 314 observações de gasolina comum em 12 semanas de 27/09 a 19/12/2026. Ranking, fichas, bairro, bandeira e evolução semanal. Altas e quedas entre os mesmos CNPJs em semanas consecutivas, sem inferir conduta.
- [x] **2.2a** **Voos no Petrônio Portella** (`/voos`) — ANAC VRA, 386 partidas previstas de SBTE em outubro de 2026, linha N. Pontualidade, atrasos >30 min, cancelamentos e frequência histórica por companhia, destino e hora, com tamanho da amostra.
- [x] **2.2b** Série de novembro de 2025 a outubro de 2026 com 4.254 partidas e 4.235 chegadas previstas em SBTE. Comparação mensal de risco e filtros por sentido, mês, companhia, origem ou destino e hora.
- [x] **2.3a** **Simulador de Energia Solar THE** (`/solar`) — Atlas Solar INPE e tarifa ANEEL B1 convencional da Equatorial PI. Potência, investimento, economia mensal e anual e retorno simples com hipóteses editáveis.
- [x] **2.3b** Projeção mensal de dezembro de 2026 a novembro de 2027 para B1 convencional. Consumo mensal editável, autoconsumo, compensação local GD I e II, Fio B, custo de disponibilidade, saldo e vencimento dos créditos. Recomendação explicada de potência e comparação com proposta manual. Exclui tributos, bandeiras e cobrança de demanda de injeção.

---

### `03-energia-e-onibus/` — Especial #3: Energia & Mobilidade Urbana *(no ar)*
- **Rota oficial:** `teresinapedia.online/infra` *(projeto Vercel: `teresinapedia-infra`)*
- [x] **3.1** **Mapa dos Apagões** (`/infra`) — *ANEEL IndQual (`2211001`) + DEC/FEC + Limites + Compensações REN 1000/2021 + Open-Meteo*: 14 conjuntos ativos (10 exclusivos + 4 compartilhados), série `2020–2026/10`, cruzamento Apagão × Clima (bimodal, pico em Março), R$ 13,32 mi em compensações e fichas por conjunto (`?ficha=...`)
- [x] **3.2** **Cadê o Ônibus? & Esperar Ônibus no Sol** (`/infra/onibus`) — *OpenStreetMap Overpass + IBGE Censo 2022 + NASA/USGS Landsat 9*: 667 paradas + 44 terminais com spatial join nos 123 bairros, score de exposição solar na espera (27 bairros críticos), rotas mapeadas e aviso transparente sobre ausência de API aberta do Inthegra/STRANS

---

### `04-calor-queimadas-40anos/` — Especial #4: Meio Ambiente, Calor & Memória Urbana *(no ar)*
- **Rota oficial:** `teresinapedia.online/ambiente` *(projeto Vercel: `teresinapedia-ambiente`)*
- [x] **4.1** **Ilhas de Calor no B-R-O Bró** (`/ambiente`) — *Landsat 9 (10/09/2025) + IBGE Censo 2022 + Open-Meteo*: mapa coroplético `d3-geo`, Índice de Forno transparente (120 elegíveis), Risco Térmico Duplo 60+, comparador A vs B e Card Wrapped Ambiental PNG 2×
- [x] **4.2** **Radar de Queimadas & Vento** (`/ambiente/queimadas`) — *INPE BDQueimadas (`AQUA_M-T`, 5.060 focos `2016–2026`: Teresina, Timon-MA e entorno) + Open-Meteo Archive Vento 10m (`2023–2026`)*: mapa vetorial de focos, Rosa dos Ventos e exposição direcional estimada por zona
- [x] **4.3** **Teresina em 40 Anos** (`/ambiente/40-anos`) — *MapBiomas Brasil Coleção 11 (`1985–2025`, 41 anos)*: slider temporal animado com GSAP (`prefers-reduced-motion`), comparador de anos, evolução da mancha urbana (`2,70×`), vegetação nativa (`-21,0%`) e rios/lagoas (`-28,1%`)

---

### `05-desertos-servicos-cnpj/` — Especial #5: Economia Local & Serviços nos Bairros
- **Rota prevista:** `teresinapedia.online/servicos` *(página "Na fila" já reservada no portal)*
- [ ] **5.1** **Desertos de Serviços e Negócios** — *Receita Federal (CNPJ Teresina) + População IBGE*: farmácias, mercados, academias, clínicas e escolas por 10 mil hab. + oportunidade comercial

---

### `06-politica-obras-consumidor/` — Especial #6: Política, Contas Públicas & Consumidor
- **Rota prevista:** `teresinapedia.online/politica` *(página "Na fila" já reservada no portal)*
- [ ] **6.1** **Hemiciclo da Câmara de Teresina** — *Câmara Municipal (SAPL) + TSE*: hemiciclo interativo dos 29 vereadores, fichas individuais (`?ficha=...`) e classificação por IA (projetos de impacto vs. homenagens)
- [ ] **6.2** **Diário Oficial & Obras Públicas** — *DOM Teresina + TCE-PI (SAGRES / Obras Web)*: feed traduzido por IA, mapa de obras com status/valores/aditivos e visão total vs. per capita
- [ ] **6.3** **Empresas que Mais Dão Dor de Cabeça** — *Consumidor.gov.br (`Teresina - PI`)*: ranking de reclamações, índice de solução, tempo médio de resposta, nota e agrupamento temático por IA

---

### `07-inflacao-e-precos/` — Especial #7: Termômetro da Inflação & Custo de Vida *(no ar)*
- **Rota oficial:** `teresinapedia.online/inflacao` *(projeto Vercel: `teresinapedia-inflacao`)*
- [x] **7.0** Projeto independente extraído do Especial #2 com Next.js, temas claro/escuro, filtros por URL, exportação PNG 2×/CSV, testes e [manifesto próprio](./07-inflacao-e-precos/public/data/manifest.json).
- [x] **7.1** **Explorer IPCA Brasil (IBGE SIDRA `7060`)** — 457 nós (Índice Geral → 9 grupos → subgrupos → itens → subitens), busca sem acento, ranking de altas/quedas e ficha anual sob demanda (`2020+`).
- [x] **7.2** **Série histórica & BCB SGS** — Brasil vs. RM Fortaleza, RM Recife e município de São Luís (`2012+`), série longa mensal (`1979+`: IPCA × INPC × IGP-M) e painel BCB (`433`, `188`, `189`, `4449`).
- [x] **7.3** **Teresina na prática** — Cesta Básica DIEESE (`ago/2025+`), SINAPI-PI (`2020+`), status transparente da CEPRO-PI e combustíveis locais ANP (etanol, diesel S10/S500 e GLP com alerta de amostra reduzida).
- [ ] **7.4** Atualização **POF 2024–2025** (a partir da divulgação oficial de **jan/2027** em **fev/2027**: 353 subitens e 17 áreas com Cuiabá/MT).

---

### `00-portal-central/` — Hub Central da Rede Teresinapédia *(Construído no final)*
- **Domínio principal:** `teresinapedia.online`
- [ ] **0.1** **Capa Editorial Central** com vitrine de todos os Especiais publicados, telemetria agregada ao vivo e redirecionamento direto (ou *Next.js Rewrites*) para cada projeto-módulo
- [ ] **0.2** **Copiloto Global "Pergunte a Teresina"** consultando os JSONs de todos os 6 Especiais
- [ ] **0.3** **Sincronização automatizada** dos pipelines + monitoramento de saúde dos datasets
