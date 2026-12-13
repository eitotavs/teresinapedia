# Como Contribuir com a Rede Teresinapédia

Obrigado pelo interesse em ajudar a construir o atlas cívico aberto de Teresina (PI)!

## Regras de Ouro do Projeto

1. **Integridade estrita dos dados:** nunca inclua dados fictícios ou inventados como se fossem oficiais. Todo dataset novo precisa ter um script reproduzível em `pipelines/` apontando para a fonte oficial e atualizar `public/data/manifest.json`.
2. **Transparência metodológica:** todo indicador novo deve documentar sua fórmula, fonte oficial e limitações em `src/lib/metrics-docs.ts`.
3. **Consistência visual:** siga os tokens Light/Dark e o contrato editorial descritos em [`DESIGN-SYSTEM.md`](./DESIGN-SYSTEM.md).
4. **Foco por Especial:** cada pasta (`01-bairros-e-clima/`, `02-bolso-teresina/`, etc.) é um projeto independente que pode ser buildado e publicado separadamente.

## Fluxo de Pull Request

1. Faça um fork e crie uma branch a partir de `main`:
   ```bash
   git checkout -b feat/nome-da-melhoria
   ```
2. Antes de abrir o PR, valide a tipagem e o build no Especial alterado:
   ```bash
   cd 01-bairros-e-clima
   npx tsc --noEmit
   npm run build
   ```
3. Descreva claramente no PR o que mudou, quais fontes oficiais foram usadas (se houver) e inclua um print se houver mudança visual.
