# Design System & Padrão Editorial — Rede Teresinapédia

> Guia compartilhado por todos os projetos independentes (`00-portal-central/`, `01-bairros-e-clima/`, `02-bolso-teresina/`, etc.) para manter uma assinatura editorial limpa, neutra e legível, com alternância nativa entre **Tema Escuro (padrão)** e **Tema Claro**.

---

## 1. Identidade Visual — Neutro Preto/Branco + Acento Azul Cirúrgico

Sem lavagens azuis no fundo da página: superfícies puramente neutras garantem leitura calma de dados, mapas e gráficos, reservando o azul exclusivamente para ações primárias, seleções ativas, séries de dados e realces cirúrgicos.

### Variáveis Semânticas (`:root` Light / `.dark` Dark)

| Token | Tema Escuro (`.dark`, padrão) | Tema Claro (`:root`) | Uso |
| :--- | :--- | :--- | :--- |
| `--bg` | `#09090B` | `#FFFFFF` | Fundo principal (canvas puro neutro) |
| `--surface` | `#111113` | `#F8FAFC` | Cards, painéis e containers estruturais |
| `--surface-elevated` | `#18181B` | `#FFFFFF` | Hover, popovers, modais e controles elevados |
| `--border` | `#242429` | `#E2E8F0` | Bordas estruturais de 1px |
| `--border-strong` | `#32323A` | `#CBD5E1` | Hover de borda, modais e separadores de destaque |
| `--ink` | `#FAFAFA` | `#09090B` | Texto principal de alto contraste |
| `--ink-secondary` | `#A1A1AA` | `#475569` | Corpo editorial, subtítulos e descrições |
| `--ink-muted` | `#71717A` | `#64748B` | Metadados, legendas auxiliares e datas |
| `--accent` | `#3B82F6` | `#2563EB` | Acento azul cirúrgico: CTA primário, aba ativa, série principal |
| `--accent-soft` | `rgba(59, 130, 246, 0.14)` | `rgba(37, 99, 235, 0.10)` | Fundo suave de badges, ícones e pílulas |
| `--accent-ink` | `#60A5FA` | `#1D4ED8` | Texto de acento legível sobre superfícies neutras |
| `--chart-grid` | `rgba(255, 255, 255, 0.08)` | `rgba(15, 23, 42, 0.08)` | Linhas de grade discretas em gráficos |

### Alternância de Tema (Light / Dark)
- Controlada pelo usuário no cabeçalho (`Sun` / `Moon`) via `ThemeProvider` (`src/components/theme/ThemeProvider.tsx`).
- Persistência em `localStorage("teresinapedia-theme")` com script anti-flicker no `<head>` (`dark` por padrão).
- Exportação PNG (`src/lib/export.ts`) lê o tema ativo em `<html>` para gerar imagens em `#09090B` (escuro) ou `#FFFFFF` (claro).

### Escala Coroplética Padrão (Mapas)
- **Dark mode:** `#18181B` (mínimo) → `#1E3A8A` → `#2563EB` → `#60A5FA` (máximo)
- **Light mode:** `#E2E8F0` (mínimo) → `#93C5FD` → `#3B82F6` → `#1D4ED8` (máximo)

### Cores Semânticas (usar apenas com propósito)
- **Verde (`emerald-600` / `emerald-400`):** dado oficial real, variação positiva, alerta verde (baixo risco).
- **Âmbar / Laranja (`amber-600` / `amber-400`):** calor extremo (B-R-O Bró), alerta moderado/atenção.
- **Vermelho (`rose-600` / `rose-400`):** alerta crítico, riscos elevados e limites excedidos.

---

## 2. Tipografia & Iconografia

- **Display & KPIs:** `Space Grotesk` (bold, `tabular-nums`, KPIs com `clamp(1.45rem, 2.3vw, 2.15rem)` para zero overflow). Preferir títulos em **sentence case** (evitar excesso de rótulos em CAIXA ALTA).
- **Corpo & Tabelas:** `Geist` (limpa, legível, sem poluição visual).
- **Códigos, Tabelas & Números:** `JetBrains Mono` (`tabular-nums`) apenas para números, códigos IBGE e fórmulas.
- **Ícones Autorais:** `MetricIcon` (`src/components/ui/MetricIcons.tsx`), traço geométrico consistente `1.75` (`24×24`), sem emojis como ícones.
- **Transparência por Métrica:** rodapé clicável `Como essa métrica é feita?` (`MetricExplainTrigger`) abrindo modal acessível com fórmula, tabela oficial, o que conta e limitações (`src/lib/metrics-docs.ts`).

---

## 3. Contrato Obrigatório de Todo Especial

1. **H1 em formato de pergunta direta** que o morador de Teresina realmente faz.
2. **Selo de fonte oficial + data de atualização** sempre visível no topo.
3. **Integridade estrita de dados:** baixar e processar dados reais em `pipelines/` gerando JSON/GeoJSON leves em `public/data/` + `public/data/manifest.json`. Se alguma fonte exigir ingestão manual, marcar explicitamente `Modo Demonstração (Aguardando ingestão)` — **nunca** mascarar dado fictício como oficial.
4. **Filtros sincronizados via URL** (`?zona=...&ficha=...`) + faixa `Recorte ativo`.
5. **Resumo `"O que os dados mostram"`** conciso com números destacados (`.hl-mark`) e botão próprio de baixar imagem PNG.
6. **Exportação universal:** `Baixar imagem` (PNG 2× no tema ativo com marca d'água discreta da fonte), `Copiar link` e `CSV` (UTF-8 BOM `;`) em tabelas/gráficos.
7. **Honestidade epistêmica:** caixa recolhível `Como ler esta página` + gatilho `Como essa métrica é feita?` em cards de métricas, mapas e séries climáticas.
8. **Zero becos sem saída:** clicar em qualquer entidade (bairro, zona, semana) abre uma ficha detalhada com link próprio (`?ficha=...`).
9. **Assinatura de Rede:** cabeçalho limpo com `TeresinaEmblem`, navegação enxuta e seletor de tema Light/Dark.
