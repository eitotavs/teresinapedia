# Roadmap & Controle de Projetos — Rede Teresinapédia (THE em Dados)

> Cada **Especial** é um projeto independente dentro de `Projetos Teresina/` — construído com profundidade editorial máxima, lançado em rota própria sob **`teresinapedia.online/<slug>`** (via `basePath` + *Next.js Rewrites*) e conectado pelo portal central.

---

## Onde Paramos Agora

- **Arquitetura definida:** Pastas independentes por Especial na raiz + `.agents/skills/` e `DESIGN-SYSTEM.md` compartilhados.
- **Projeto anterior:** `01-bairros-e-clima/` (**Especial #1 — Raio-X dos Bairros & Clima de Teresina**) — **v1 pronta** com 100% de dados reais (`IBGE Censo 2022` + `Open-Meteo` + `InfoDengue 2211001`) em **Azul Cobalto Escuro**.
- **Projeto atual:** [Especial #2 — O Bolso do Teresinense](./02-bolso-teresina/README.md), primeira entrega local em 21/12/2026. Sem publicação.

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

### `03-energia-e-onibus/` — Especial #3: Energia & Mobilidade Urbana
- **Rota prevista:** `teresinapedia.online/infra` *(página "Na fila" já reservada no portal)*
- [ ] **3.1** **Mapa dos Apagões** — *ANEEL (DEC/FEC Equatorial Piauí)*: ranking dos conjuntos elétricos de Teresina, limite regulatório, sazonalidade e fichas por conjunto
- [ ] **3.2** **Cadê o Ônibus?** — *Inthegra/STRANS + Transparência/TCE-PI*: cobertura de linhas e paradas por zona, intervalos críticos e histórico de subsídios públicos

---

### `04-calor-queimadas-40anos/` — Especial #4: Meio Ambiente, Calor & Memória Urbana
- **Rota prevista:** `teresinapedia.online/ambiente` *(página "Na fila" já reservada no portal)*
- [ ] **4.1** **Ilhas de Calor no B-R-O Bró** — *Dados térmicos de superfície + INMET/Open-Meteo + arborização IBGE*: mapa térmico e Índice de Forno por bairro
- [ ] **4.2** **Radar de Queimadas & Vento** — *INPE BDQueimadas (Teresina, Timon-MA e entorno) + Open-Meteo vento*: focos ativos/sazonais, vetor do vento e alerta de fumaça por zona
- [ ] **4.3** **Teresina em 40 Anos** — *MapBiomas (1985 → atual)*: slider temporal da mancha urbana, vegetação nativa e margens dos rios Poti e Parnaíba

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
