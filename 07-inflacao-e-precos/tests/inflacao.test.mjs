import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildHierarchyCsvRows,
  buildHierarchyIndex,
  buildRegionalSeriesCsvRows,
  buildSubitemCsvRows,
  clearSubitensCache,
  fetchSubitensAno,
  findGroupNodeByParam,
  findGrupoByParam,
  formatDateBR,
  formatHorasTrabalho,
  formatInflacaoCsv,
  formatMonthLong,
  formatMonthShort,
  formatPct,
  formatPeso,
  formatReais,
  getAncestorGroupCode,
  getBreadcrumb,
  getChildren,
  getDescendants,
  getLatestAnpByProduct,
  getLatestValid,
  getMetricValue,
  normalizeSearch,
  rankMovers,
  searchNodes,
} from "../src/lib/inflacao.ts";

const SAMPLE_NODES = [
  {
    codigo: "7169",
    nivel: 0,
    pai: null,
    nome: "Índice geral",
    pesoAtual: 100,
    ultVarMes: 0.42,
    ultVarAno: 2.1,
    ultVar12m: 4.5,
  },
  {
    codigo: "7170",
    nivel: 1,
    pai: "7169",
    nome: "Alimentação e bebidas",
    pesoAtual: 21.4,
    ultVarMes: 0.85,
    ultVarAno: 3.2,
    ultVar12m: 6.1,
  },
  {
    codigo: "7445",
    nivel: 1,
    pai: "7169",
    nome: "Habitação",
    pesoAtual: 15.2,
    ultVarMes: -0.35,
    ultVarAno: 1.4,
    ultVar12m: 3.8,
  },
  {
    codigo: "7171",
    nivel: 2,
    pai: "7170",
    nome: "Alimentação no domicílio",
    pesoAtual: 15.1,
    ultVarMes: 1.02,
    ultVarAno: 3.5,
    ultVar12m: 6.8,
  },
  {
    codigo: "7200",
    nivel: 3,
    pai: "7171",
    nome: "Hortaliças e verduras",
    pesoAtual: 1.2,
    ultVarMes: 4.5,
    ultVarAno: -1.1,
    ultVar12m: 12.4,
  },
  {
    codigo: "7201",
    nivel: 4,
    pai: "7200",
    nome: "Tomate",
    pesoAtual: 0.42,
    ultVarMes: 11.3,
    ultVarAno: 8.9,
    ultVar12m: 19.2,
  },
  {
    codigo: "7202",
    nivel: 4,
    pai: "7200",
    nome: "Açúcar cristal",
    pesoAtual: 0.35,
    ultVarMes: -2.4,
    ultVarAno: -4.1,
    ultVar12m: -5.6,
  },
  {
    codigo: "7203",
    nivel: 4,
    pai: "7200",
    nome: "Batata-inglesa",
    pesoAtual: null,
    ultVarMes: null,
    ultVarAno: 0,
    ultVar12m: null,
  },
  {
    codigo: "7450",
    nivel: 4,
    pai: "7445",
    nome: "Energia elétrica residencial",
    pesoAtual: 4.3,
    ultVarMes: -1.8,
    ultVarAno: 2.2,
    ultVar12m: 5.1,
  },
];

test("árvore hierárquica monta índice, breadcrumb, descendentes e protege contra ciclos", () => {
  const idx = buildHierarchyIndex(SAMPLE_NODES);
  assert.equal(idx.root?.codigo, "7169");
  assert.equal(getChildren(idx.childrenByParent, "7169").length, 2);

  const trail = getBreadcrumb(idx.byCode, "7201");
  assert.deepEqual(
    trail.map((n) => n.codigo),
    ["7169", "7170", "7171", "7200", "7201"],
  );
  assert.equal(getAncestorGroupCode(idx.byCode, "7201"), "7170");
  assert.deepEqual(getBreadcrumb(idx.byCode, "inexistente"), []);

  const subitensFood = getDescendants(idx.childrenByParent, "7170", 4);
  assert.deepEqual(
    subitensFood.map((n) => n.codigo).sort(),
    ["7201", "7202", "7203"],
  );

  // Proteção contra ciclo pai <-> filho
  const cyclic = buildHierarchyIndex([
    {
      codigo: "A",
      nivel: 1,
      pai: "B",
      nome: "Nó A",
      pesoAtual: 1,
      ultVarMes: 0.1,
      ultVarAno: 0.1,
      ultVar12m: 0.1,
    },
    {
      codigo: "B",
      nivel: 2,
      pai: "A",
      nome: "Nó B",
      pesoAtual: 1,
      ultVarMes: 0.2,
      ultVarAno: 0.2,
      ultVar12m: 0.2,
    },
  ]);
  const cyclicTrail = getBreadcrumb(cyclic.byCode, "B");
  assert.equal(cyclicTrail.length, 2);
});

test("busca sem acento e multi-termo encontra itens e prioriza correspondências", () => {
  assert.equal(
    normalizeSearch("  Açúcar   Cristal — Refinado "),
    "acucar cristal — refinado",
  );

  const acucar = searchNodes(SAMPLE_NODES, "acucar");
  assert.equal(acucar.length, 1);
  assert.equal(acucar[0].codigo, "7202");

  const energia = searchNodes(SAMPLE_NODES, "energia eletrica");
  assert.equal(energia.length, 1);
  assert.equal(energia[0].codigo, "7450");

  const tomate = searchNodes(SAMPLE_NODES, "TOMATE");
  assert.equal(tomate[0].codigo, "7201");

  const porCodigo = searchNodes(SAMPLE_NODES, "7170");
  assert.equal(porCodigo[0].codigo, "7170");

  assert.deepEqual(searchNodes(SAMPLE_NODES, "   "), []);
  assert.deepEqual(searchNodes(SAMPLE_NODES, "produto-que-nao-existe"), []);
});

test("ranking de altas e quedas ordena corretamente e ignora null e zero", () => {
  const { altas, quedas } = rankMovers(SAMPLE_NODES, "m", 2);
  assert.deepEqual(
    altas.map((n) => n.codigo),
    ["7201", "7200"],
  );
  assert.deepEqual(
    quedas.map((n) => n.codigo),
    ["7202", "7450"],
  );

  // Nó com ultVarAno = 0 e ultVarMes = null não entra em altas nem em quedas
  const onlyNullOrZero = rankMovers([SAMPLE_NODES[7]], "ano", 5);
  assert.deepEqual(onlyNullOrZero.altas, []);
  assert.deepEqual(onlyNullOrZero.quedas, []);
});

test("formatação pt-BR e utilitários tratam null e NaN com segurança", () => {
  assert.equal(formatPct(null), "—");
  assert.equal(formatPct(undefined), "—");
  assert.equal(formatPct(Number.NaN), "—");
  assert.equal(formatPct(0.52), "+0,52%");
  assert.equal(formatPct(-0.18), "−0,18%");
  assert.equal(formatPct(-0.0001), "0,00%");
  assert.equal(formatPct(4.25, { signed: false }), "4,25%");

  assert.equal(formatPeso(null), "—");
  assert.equal(formatPeso(21.4), "21,40%");

  assert.equal(formatReais(null), "—");
  assert.equal(formatReais(612.5), "R$ 612,50");

  assert.equal(formatHorasTrabalho("105:58"), "105h58");
  assert.equal(formatHorasTrabalho(105.5), "105,5 h");
  assert.equal(formatHorasTrabalho(null), "—");

  const idx = buildHierarchyIndex(SAMPLE_NODES);
  const grupos = [
    { codigo: "1", nome: "Alimentação e bebidas", pesoAtual: 21.4, m: [], ano: [], a12: [] },
    { codigo: "2", nome: "Habitação", pesoAtual: 15.2, m: [], ano: [], a12: [] },
  ];
  assert.equal(findGrupoByParam(grupos, idx.byCode, "7445")?.codigo, "2");
  assert.equal(findGroupNodeByParam(grupos, SAMPLE_NODES, idx.byCode, "2")?.codigo, "7445");

  const latestAnp = getLatestAnpByProduct([
    { inicio: "2026-12-06", fim: "2026-12-12", produto: "GLP", unidade: "R$ / 13 kg", precoMedio: 108, n: 2 },
    { inicio: "2026-12-13", fim: "2026-12-19", produto: "GLP", unidade: "R$ / 13 kg", precoMedio: 110, n: 1 },
    { inicio: "2026-12-13", fim: "2026-12-19", produto: "Etanol", unidade: "R$ / litro", precoMedio: 4.69, n: 21 },
  ]);
  assert.deepEqual(
    latestAnp.map((x) => [x.produto, x.precoMedio]),
    [
      ["Etanol", 4.69],
      ["GLP", 110],
    ],
  );

  assert.equal(formatMonthShort("2026-03"), "Mar/26");
  assert.equal(formatMonthLong("2026-03"), "março de 2026");
  assert.equal(formatDateBR("2026-12-22"), "22/12/2026");

  assert.deepEqual(getLatestValid([0.1, null, 0.4, null]), {
    index: 2,
    value: 0.4,
  });
  assert.equal(getLatestValid([null, null]), null);
  assert.equal(getMetricValue(SAMPLE_NODES[7], "m"), null);
  assert.equal(getMetricValue(SAMPLE_NODES[7], "ano"), 0);
});

test("CSV usa UTF-8 BOM, ponto e vírgula, vírgula decimal, null vazio e protege contra fórmulas", () => {
  const out = formatInflacaoCsv([
    {
      item: '=SOMA(A1);"Tomate"',
      var_mes: 11.35,
      peso: null,
      observacao: "+ajuste",
    },
  ]);
  assert.equal(
    out,
    '\uFEFFitem;var_mes;peso;observacao\r\n"\'=SOMA(A1);""Tomate""";11,35;"";"\'+ajuste"',
  );
  assert.equal(formatInflacaoCsv([]), "");

  const hierRows = buildHierarchyCsvRows([SAMPLE_NODES[7]], "2026-03");
  assert.equal(hierRows[0].peso_pct, null);
  assert.equal(hierRows[0].var_mensal_pct, null);

  const regRows = buildRegionalSeriesCsvRows(
    {
      meta: {
        atualizadoEm: "2026-12-22",
        ultimaReferencia: "2026-03",
        bases: { ipcaAtual: "SIDRA 7060", ipcaAnterior: "SIDRA 1419" },
        anosDisponiveis: [2026],
        notaMetodologica: "",
      },
      regioes: [
        { id: "BR", nome: "Brasil", tipo: "nacional" },
        { id: "SLZ", nome: "São Luís", tipo: "nordeste" },
      ],
      mesesLongo: [],
      serieGeralLongo: {},
      meses: ["2026-02", "2026-03"],
      serieRegioes: {
        BR: { m: [0.5, null], ano: [1.1, null], a12: [4.2, null] },
        SLZ: { m: [0.4, 0.3], ano: [0.9, 1.2], a12: [3.9, 4.0] },
      },
      grupos: [],
      bcb: { ultimaRef: null, series: [] },
    },
    "SLZ",
    "m",
  );
  assert.equal(regRows[0].brasil_pct, 0.5);
  assert.equal(regRows[0].sao_luis_pct, 0.4);
  assert.equal(regRows[1].brasil_pct, null);

  const subRows = buildSubitemCsvRows(
    SAMPLE_NODES[5],
    { ano: 2026, base: "SIDRA 7060", meses: ["2026-01", "2026-02"], series: {} },
    { m: [2.1, null], ano: [2.1, null], a12: [10.2, null], p: [0.4, 0.42] },
  );
  assert.equal(subRows[1].var_mensal_pct, null);
  assert.equal(subRows[1].peso_pct, 0.42);
});

test("fetchSubitensAno retorna null em 404 e faz cache por ano em memória", async () => {
  clearSubitensCache();
  let calls = 0;
  const mockFetch = async (url) => {
    calls += 1;
    if (String(url).includes("2025")) {
      return {
        ok: true,
        async json() {
          return {
            ano: 2025,
            base: "SIDRA 7060",
            meses: ["2025-01"],
            series: { "7201": { m: [1.2], ano: [1.2], a12: [5.4], p: [0.4] } },
          };
        },
      };
    }
    return { ok: false, status: 404 };
  };

  const missing = await fetchSubitensAno(2011, mockFetch);
  assert.equal(missing, null);
  assert.equal(calls, 1);

  // Segunda chamada para 2011 usa o cache
  const missingCached = await fetchSubitensAno(2011, mockFetch);
  assert.equal(missingCached, null);
  assert.equal(calls, 1);

  const okFirst = await fetchSubitensAno(2025, mockFetch);
  assert.equal(okFirst?.ano, 2025);
  assert.equal(calls, 2);

  const okCached = await fetchSubitensAno(2025, mockFetch);
  assert.equal(okCached?.base, "SIDRA 7060");
  assert.equal(calls, 2);

  clearSubitensCache();
});
