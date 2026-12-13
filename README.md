# Rede Teresinapédia — Projetos Teresina (IBGE 2211001)

Workspace mãe que abriga os **projetos independentes por Especial** da plataforma cívica **Teresinapédia (THE em Dados)**, compartilhando as skills de IA (`.agents/skills/`), o guia visual ([DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md)) e o controle de progresso ([ROADMAP.md](./ROADMAP.md)).

## Estrutura de Pastas

```text
Projetos Teresina/
├── .agents/                         # Skills de UI, React, Tailwind e SEO herdadas por todos os projetos
├── DESIGN-SYSTEM.md                 # Identidade visual Azul Cobalto + contrato de dados reais
├── ROADMAP.md                       # Lista viva de todos os Especiais e onde paramos
├── 00-portal-central/               # (Construído no final) Hub central que redireciona para os Especiais
├── 01-bairros-e-clima/              # Especial #1 — Raio-X dos 123 Bairros + Clima/B-R-O Bró & Dengue [PRONTO v1]
├── 02-bolso-teresina/               # Especial #2 — Gasolina (ANP) + Voos (ANAC) + Solar (INPE/ANEEL) [NA FILA]
├── 03-energia-e-onibus/             # Especial #3 — Apagões (ANEEL) + Ônibus (Inthegra/TCE-PI) [NA FILA]
├── 04-calor-queimadas-40anos/       # Especial #4 — Ilhas de Calor + Queimadas (INPE) + MapBiomas [NA FILA]
├── 05-desertos-servicos-cnpj/       # Especial #5 — Desertos de Comércio e Serviços (CNPJ + IBGE) [NA FILA]
└── 06-politica-obras-consumidor/    # Especial #6 — Câmara (29 vereadores) + DOM/Obras + Consumidor [NA FILA]
```

## Como rodar o Especial #1 agora

```powershell
cd 01-bairros-e-clima
npm.cmd run dev
```

Para atualizar os dados oficiais reais (IBGE Censo 2022 + InfoDengue + Open-Meteo):

```powershell
cd 01-bairros-e-clima
python pipelines/sync_all.py
```
