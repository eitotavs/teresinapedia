# O Bolso do Teresinense

Especial 02 da Rede Teresinapédia. Primeira entrega local em 21/12/2026. As rotas usam os JSONs incluídos neste diretório, com períodos fixos. Não há consulta em tempo real, cadastro, chaves ou serviço pago.

## Rodar e conferir

Use Node.js 22.18+ com npm. No PowerShell, substitua `npm` por `npm.cmd` se necessário. Execute dentro de `02-bolso-teresina/`.

```sh
npm ci
npm run dev
```

Abra [Radar da Gasolina](http://localhost:3000/), [Voos](http://localhost:3000/voos) ou [Energia solar](http://localhost:3000/solar). O tema escuro é o padrão. Os filtros e as hipóteses da simulação fazem parte do link compartilhado. A ficha de posto usa o CNPJ no parâmetro `ficha`.

A imagem PNG registra a visualização, em 2×, com a fonte e o tema ativo. Expanda o ranking para incluir todos os postos na imagem. O CSV inclui o recorte completo de cada painel em UTF-8 com BOM, ponto e vírgula e vírgula decimal. Importe CNPJ como texto para preservar zeros à esquerda. Na ficha, o CSV cobre o histórico do posto. Nos grupos de voos, o risco é uma fração entre 0 e 1.

## Fontes e recortes

- **Gasolina comum** em [12 pesquisas semanais da ANP](https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas/) de 27/09 a 19/12/2026. São 314 observações de 51 CNPJs em Teresina, de 9 a 29 postos por semana. O preço vale para a data da pesquisa. Usamos o nome fantasia ou, na ausência dele, a razão social. A interface agrupa diferenças de acentuação nos bairros. O JSON preserva a grafia original e os valores ausentes. A média tem peso igual por posto. Para comparar duas semanas seguidas, mantemos os CNPJs presentes em ambas no recorte. Coincidência semanal não demonstra simultaneidade exata, causa ou acordo entre empresas.
- **Partidas e chegadas no Petrônio Portella** no [VRA da ANAC](https://sistemas.anac.gov.br/dadosabertos/Voos%20e%20opera%C3%A7%C3%B5es%20a%C3%A9reas/Voo%20Regular%20Ativo%20(VRA)/) entre novembro de 2025 e outubro de 2026. A linha N tem 4.254 partidas e 4.235 chegadas previstas em SBTE. Os arquivos desses 12 meses também contêm 40 partidas e 47 chegadas sem previsão, excluídas. Cada movimento entra no mês e na hora previstos em SBTE, em [horário de Brasília](https://www.anac.gov.br/acesso-a-informacao/dados-abertos/areas-de-atuacao/voos-e-operacoes-aereas/voo-regular-ativo-vra/62-voo-regular-ativo-vra). O pipeline lê também outubro de 2025 para incluir voos que partiram em outubro e chegaram em novembro. Os códigos ICAO ficam visíveis quando não há nome cadastrado na interface.
- **Solar residencial** com o [Atlas Brasileiro de Energia Solar do INPE, 2ª edição](https://labren.ccst.inpe.br/atlas_2017_PI.html), célula 52876 no plano inclinado, e [tarifas de aplicação da ANEEL](https://dadosabertos.aneel.gov.br/dataset/tarifas-distribuidoras-energia-eletrica) para Equatorial PI B1 convencional residencial de 02/12/2026 a 01/12/2027. TE e TUSD somam R$ 1,00533/kWh antes de tributos e bandeiras. A consulta pública à base de [componentes tarifárias da ANEEL](https://dadosabertos.aneel.gov.br/dataset/componentes-tarifarias) filtra a mesma classe, modalidade, distribuidora e vigência. O Fio B é R$ 490,75815911/MWh. O INPE informa restrições à reprodução comercial. As bases tarifárias usam ODbL.

### Como interpretar os voos

A diferença entre hora real e prevista usa exclusivamente o evento selecionado. Entre movimentos realizados com horários, o critério editorial de pontualidade inclui antecipações e atrasos até 15 minutos. Atraso longo exige mais de 30 minutos. Cancelamentos usam o total previsto. O risco é a fração de atrasos longos e cancelamentos entre os realizados com horários válidos mais os cancelados. O gráfico conserva os 12 meses para comparação. O mês selecionado filtra o resumo e as tabelas. Uma amostra pequena oscila mais e o histórico não prevê um voo individual.

### Como interpretar a conta solar

O horizonte é de 12 ciclos mensais típicos de dezembro de 2026 a novembro de 2027. Mantemos a mesma tarifa e não rateamos o dia anterior ao início da vigência em dezembro. A data de leitura real pode alterar o faturamento. O consumo informado pode variar mês a mês. Geração diária estimada em kWh é a potência em kWp vezes o desempenho e as horas de sol pleno do mês, obtidas do Atlas. O total mensal multiplica esse resultado pelos dias do mês. O autoconsumo simultâneo é uma fração hipotética da geração, limitada ao consumo da casa.

A projeção trata uma única residência no regime convencional, com compensação local. Pela [Lei 14.300, arts. 13, 26 e 27](https://planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm), o cenário GD I pressupõe enquadramento no direito adquirido. Na GD II usamos 60% do Fio B sobre a energia compensada em 2026 e 75% em 2027. O valor do componente permanece o oficial quando o usuário edita a tarifa.

Seguindo os arts. 291, 655-G e 655-I da [REN 1.000 da ANEEL](https://www2.aneel.gov.br/cedoc/ren20211000.pdf), o piso monetário equivale a 30, 50 ou 100 kWh pela ligação. A energia líquida cobrada mais o transporte da parcela compensada respeitam esse piso. Primeiro o modelo compensa a injeção do ciclo, depois usa os créditos mais antigos. Os excedentes seguem em kWh, sem conversão em dinheiro. O saldo anterior é um único lote com validade remanescente editável. Créditos novos valem 60 meses. Ambas as contas partem do mesmo saldo anterior, para isolar a economia da nova geração.

A recomendação editorial escolhe a menor potência que entrega ao menos 95% da maior economia anual entre cinco referências de 60% a 100% do dimensionamento automático limitado a 75 kWp. A potência digitada não muda essas referências. Os valores iniciais de consumo, custo, desempenho e autoconsumo são hipóteses. O retorno simples repete a economia de 12 meses, sem juros, manutenção, degradação, reajustes ou mudanças futuras da compensação. O cálculo exclui impostos, bandeiras, demanda de injeção, benefícios sociais e rateios. O usuário pode incluir despesas fixas iguais nos dois cenários. A projeção não substitui fatura, vistoria nem orçamento.

As fórmulas ficam em [model.ts](src/lib/model.ts), [solar.ts](src/lib/solar.ts) e [metrics-docs.ts](src/lib/metrics-docs.ts). O [manifesto](public/data/manifest.json) identifica período, cobertura, limitações e SHA-256 dos 28 arquivos e respostas oficiais.

## Reproduzir os dados

Python 3.11+ com pip e bsdtar com suporte a 7-Zip. No Windows testado, o comando `tar` já oferece esse suporte. O INPE usa extensão ZIP em um arquivo 7-Zip.

```sh
python -m pip install -r pipelines/requirements.txt
npm run sync:data
python pipelines/sync_all.py --offline
```

A primeira execução baixa as fontes em `pipelines/.cache/` e a segunda reutiliza esses arquivos. O script valida os registros antes de gravar os resultados. A data do manifesto indica o processamento local. A ANEEL pode atualizar o CSV completo e os órgãos podem revisar boletins, o que muda os hashes. Para reproduzir uma versão específica, preserve o cache correspondente. Após alterar JSONs, refaça o build. Para expandir os períodos, revise a seleção de arquivos, as datas na interface e os testes de controle.

## Validação

```sh
npm test
npm run lint
npm run typecheck
npm run build
npm run qa
```

Os testes usam Node e Python. O QA sobe uma instância temporária do build em loopback e abre o Chrome com Puppeteer Core. Defina `CHROME_PATH` se o executável estiver fora do caminho padrão do Chrome no Windows. As capturas ficam em `pipelines/.cache/qa/`, ignorada pelo Git.

O projeto está publicado em https://teresinapedia-bolso.vercel.app. A ingestão de novas competências ainda é manual; os recortes não são atualizados em tempo real.
