import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyIlhasStress,
  applyMapBiomasStress,
  applyQueimadasStress,
  compareAnosMapBiomas,
  compareBairros,
  computeIndiceForno,
  filterBairros,
  filterFocos,
} from "../src/lib/model.ts";
import { csv } from "../src/lib/export.ts";
import ilhas from "../public/data/ilhas_calor.json" with { type: "json" };
import queimadas from "../public/data/queimadas.json" with { type: "json" };
import mapbiomas from "../public/data/mapbiomas_40anos.json" with { type: "json" };

test("Índice de Forno e Risco Duplo 60+ são reproduzíveis e determinísticos", () => {
  const redencao = ilhas.bairros.find((b) => b.nome === "Redenção");
  assert.ok(redencao);
  const calc = computeIndiceForno({
    temp_superficie_c: redencao.temp_superficie_c,
    temp_superficie_p90_c: redencao.temp_superficie_p90_c,
    arborizacao_pct: redencao.arborizacao_pct,
    arborizacao_5plus_pct: redencao.arborizacao_5plus_pct,
    pct_idosos_60plus: redencao.pct_idosos_60plus,
  });
  assert.equal(calc.indice_forno, redencao.indice_forno);
  assert.equal(calc.deficit_sombra, redencao.deficit_sombra);
  assert.equal(calc.risco_duplo_60plus, redencao.risco_duplo_60plus);

  // Sem medição térmica retorna null sem gerar NaN
  const missing = computeIndiceForno({
    temp_superficie_c: null,
    temp_superficie_p90_c: null,
    arborizacao_pct: 50,
    arborizacao_5plus_pct: 20,
    pct_idosos_60plus: 12,
  });
  assert.equal(missing.indice_forno, null);
  assert.equal(missing.risco_duplo_60plus, null);
  assert.equal(missing.deficit_sombra, 65);
});

test("Ilhas de Calor separa bairros elegíveis e documenta inelegíveis corretamente", () => {
  assert.equal(ilhas.bairros.length, 123);
  const elegiveis = ilhas.bairros.filter((b) => b.elegivel);
  const inelegiveis = ilhas.bairros.filter((b) => !b.elegivel);
  assert.equal(elegiveis.length, 120);
  assert.equal(inelegiveis.length, 3);
  const nomesInel = new Set(inelegiveis.map((b) => b.nome));
  assert.ok(nomesInel.has("Santa Rosa"));
  assert.ok(nomesInel.has("Redonda"));
  assert.ok(nomesInel.has("Árvores Verdes"));

  // Filtro por zona e busca sem acento
  const res = filterBairros(ilhas.bairros, {
    zona: "Centro",
    busca: "redencao",
    metric: "indice_forno",
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].nome, "Redenção");
});

test("Comparador A vs B calcula deltas térmicos e de sombra corretamente", () => {
  const redencao = ilhas.bairros.find((b) => b.nome === "Redenção");
  const olarias = ilhas.bairros.find((b) => b.nome === "Olarias");
  assert.ok(redencao && olarias);
  const cmp = compareBairros(redencao, olarias);
  assert.equal(
    cmp.delta_temp_c,
    Math.round((redencao.temp_superficie_c - olarias.temp_superficie_c) * 10) /
      10,
  );
  assert.ok(cmp.delta_temp_c > 0);
  assert.ok(cmp.delta_forno > 0);
});

test("Radar de Queimadas & Rosa dos Ventos mantém integridade e filtros consistentes", () => {
  assert.ok(queimadas.resumo.total_focos_serie > 4000);
  const somaBro = queimadas.rosa_ventos.bro_bro.setores.reduce(
    (acc, s) => acc + s.pct,
    0,
  );
  assert.ok(somaBro > 98 && somaBro < 102);

  const onlyThe2026 = filterFocos(queimadas.focos_mapa, {
    escopo: "teresina",
    ano: "2026",
    periodo: "todos",
  });
  assert.ok(onlyThe2026.length > 0);
  assert.ok(onlyThe2026.every((f) => f.escopo === "teresina" && f.ano === 2026));

  const broOnly = filterFocos(queimadas.focos_mapa, {
    escopo: "todos",
    ano: "todos",
    periodo: "bro_bro",
  });
  assert.ok(broOnly.every((f) => [9, 10, 11, 12].includes(f.mes)));
});

test("MapBiomas 40+ anos compara quaisquer dois anos corretamente", () => {
  assert.equal(mapbiomas.serie_anual.length, 41);
  const cmp = compareAnosMapBiomas(mapbiomas.serie_anual, 1985, 2025);
  assert.equal(cmp.anos_intervalo, 40);
  assert.ok(cmp.urbana_delta_ha > 10000);
  assert.ok(cmp.urbana_fator > 2.5);
  assert.ok(cmp.vegetacao_delta_ha < -20000);
});

test("Modo stress (?stress=1) injeta casos extremos sem mutar os originais", () => {
  const sIlhas = applyIlhasStress(ilhas);
  assert.equal(sIlhas.bairros.length, ilhas.bairros.length + 2);
  assert.equal(sIlhas.bairros[0].domicilios, 1);
  assert.equal(sIlhas.bairros[1].temp_superficie_c, null);

  const sQueim = applyQueimadasStress(queimadas);
  assert.equal(sQueim.focos_mapa.length, queimadas.focos_mapa.length + 1);

  const sMb = applyMapBiomasStress(mapbiomas);
  assert.equal(sMb.subclasses.length, mapbiomas.subclasses.length + 1);
});

test("CSV inclui BOM UTF-8, ponto-e-vírgula, vírgula decimal e proteção contra CSV injection", () => {
  const out = csv([
    { bairro: '=SUM(A1);"Teste"', temp: 47.8, elegivel: true, vazio: null },
    { bairro: "@cmd", temp: 41.2, elegivel: false, vazio: "+1+1" },
  ]);
  assert.ok(out.startsWith("\uFEFF"));
  const lines = out.slice(1).split("\r\n");
  assert.equal(lines[0], "bairro;temp;elegivel;vazio");
  assert.equal(lines[1], "\"'=SUM(A1);\"\"Teste\"\"\";47,8;Sim;\"\"");
  assert.equal(lines[2], "\"'@cmd\";41,2;Não;\"'+1+1\"");
});
