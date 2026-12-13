# Roadmap & Controle de Projetos — Rede Teresinapédia (THE em Dados)

> Cada **Especial** é um projeto independente dentro de `Projetos Teresina/` — construído com profundidade editorial máxima, lançado aos poucos em subdomínio próprio e conectado ao final pelo **`00-portal-central/`**.

---

## Onde Paramos Agora

- **Arquitetura definida:** Pastas independentes por Especial na raiz + `.agents/skills/` e `DESIGN-SYSTEM.md` compartilhados.
- **Projeto atual:** `01-bairros-e-clima/` (**Especial #1 — Raio-X dos Bairros & Clima de Teresina**) — **v1 pronta** com 100% de dados reais (`IBGE Censo 2022` + `Open-Meteo` + `InfoDengue 2211001`) em **Azul Cobalto Escuro**.
- **Próximo passo:** Polir o `01-bairros-e-clima/` usando as novas skills (`impeccable` / `frontend-design` / `seo-audit`) e fazer o deploy v1 — ou iniciar o `02-bolso-teresina/`.

---

## Mapa dos Projetos Independentes

### `01-bairros-e-clima/` — Especial #1: Raio-X dos Bairros & Clima *(v1 pronta)*
- **Subdomínio sugerido:** `bairros.teresinapedia.com`
- [x] **1.1** Base Next.js + identidade original Azul Cobalto + exportação PNG/CSV + URL sync
- [x] **1.2** **Raio-X dos 123 Bairros (`/bairros`)** — *IBGE Censo 2022 (Tabelas 9923, 9922, 10171 + Malha CD2022)*: mapa coroplético, 12 indicadores, Índice Urbano, aba Por Zona (5 zonas), ranking, comparador A vs B, Card Wrapped e tabela CSV
- [x] **1.3** **Clima, B-R-O Bró & Dengue (`/clima`)** — *Open-Meteo (2023–2026) + InfoDengue (`2211001`)*: climatologia mensal do B-R-O Bró cruzada com arborização + série semanal de dengue, boletim PNG e tabela CSV
- [x] **1.4** **Copiloto IA v1 (`/perguntar`)** — Motor estruturado sobre os JSONs reais + suporte opcional `GEMINI_API_KEY`
- [ ] **1.5** Polimento final (usando skills `impeccable` + `seo-audit`), QA visual no navegador e deploy v1

---

### `02-bolso-teresina/` — Especial #2: O Bolso do Teresinense *(Próximo da fila)*
- **Subdomínio sugerido:** `bolso.teresinapedia.com`
- [ ] **2.1** **Radar da Gasolina** — *ANP Série Histórica (`TERESINA - PI`)*: preços por bairro/posto/bandeira, evolução semanal, ranking mais baratos e detector de reajustes sincronizados
- [ ] **2.2** **Voos no Petrônio Portella** — *ANAC VRA (`SBTE`)*: pontualidade, atrasos >30 min, cancelamentos por companhia/rota/horário e estimador de risco
- [ ] **2.3** **Simulador de Energia Solar THE** — *INPE Atlas Solar + ANEEL (Equatorial PI)*: conta mensal, economia anual, payback e recomendação explicada

---

### `03-energia-e-onibus/` — Especial #3: Energia & Mobilidade Urbana
- **Subdomínio sugerido:** `infra.teresinapedia.com`
- [ ] **3.1** **Mapa dos Apagões** — *ANEEL (DEC/FEC Equatorial Piauí)*: ranking dos conjuntos elétricos de Teresina, limite regulatório, sazonalidade e fichas por conjunto
- [ ] **3.2** **Cadê o Ônibus?** — *Inthegra/STRANS + Transparência/TCE-PI*: cobertura de linhas e paradas por zona, intervalos críticos e histórico de subsídios públicos

---

### `04-calor-queimadas-40anos/` — Especial #4: Meio Ambiente, Calor & Memória Urbana
- **Subdomínio sugerido:** `ambiente.teresinapedia.com`
- [ ] **4.1** **Ilhas de Calor no B-R-O Bró** — *Dados térmicos de superfície + INMET/Open-Meteo + arborização IBGE*: mapa térmico e Índice de Forno por bairro
- [ ] **4.2** **Radar de Queimadas & Vento** — *INPE BDQueimadas (Teresina, Timon-MA e entorno) + Open-Meteo vento*: focos ativos/sazonais, vetor do vento e alerta de fumaça por zona
- [ ] **4.3** **Teresina em 40 Anos** — *MapBiomas (1985 → atual)*: slider temporal da mancha urbana, vegetação nativa e margens dos rios Poti e Parnaíba

---

### `05-desertos-servicos-cnpj/` — Especial #5: Economia Local & Serviços nos Bairros
- **Subdomínio sugerido:** `servicos.teresinapedia.com`
- [ ] **5.1** **Desertos de Serviços e Negócios** — *Receita Federal (CNPJ Teresina) + População IBGE*: farmácias, mercados, academias, clínicas e escolas por 10 mil hab. + oportunidade comercial

---

### `06-politica-obras-consumidor/` — Especial #6: Política, Contas Públicas & Consumidor
- **Subdomínio sugerido:** `politica.teresinapedia.com`
- [ ] **6.1** **Hemiciclo da Câmara de Teresina** — *Câmara Municipal (SAPL) + TSE*: hemiciclo interativo dos 29 vereadores, fichas individuais (`?ficha=...`) e classificação por IA (projetos de impacto vs. homenagens)
- [ ] **6.2** **Diário Oficial & Obras Públicas** — *DOM Teresina + TCE-PI (SAGRES / Obras Web)*: feed traduzido por IA, mapa de obras com status/valores/aditivos e visão total vs. per capita
- [ ] **6.3** **Empresas que Mais Dão Dor de Cabeça** — *Consumidor.gov.br (`Teresina - PI`)*: ranking de reclamações, índice de solução, tempo médio de resposta, nota e agrupamento temático por IA

---

### `00-portal-central/` — Hub Central da Rede Teresinapédia *(Construído no final)*
- **Domínio principal:** `teresinapedia.com`
- [ ] **0.1** **Capa Editorial Central** com vitrine de todos os Especiais publicados, telemetria agregada ao vivo e redirecionamento direto (ou *Next.js Rewrites*) para cada projeto-módulo
- [ ] **0.2** **Copiloto Global "Pergunte a Teresina"** consultando os JSONs de todos os 6 Especiais
- [ ] **0.3** **Sincronização automatizada** dos pipelines + monitoramento de saúde dos datasets
