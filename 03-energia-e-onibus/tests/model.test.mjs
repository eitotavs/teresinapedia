import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildStressBairro,
  buildStressConjunto,
  filterBairrosOnibus,
  filterConjuntos,
  findBairroByFicha,
  findConjuntoByFicha,
  fmtBRL,
  fmtDateBR,
  fmtHours,
  fmtInt,
  fmtNum,
  fmtPct,
  fmtYmBR,
  pluralize,
  summarizeConjuntos,
} from "../src/lib/model.ts";
import { csv } from "../src/lib/export.ts";
import apagoes from "../public/data/apagoes.json" with { type: "json" };
import onibus from "../public/data/onibus.json" with { type: "json" };

test("Formatação numérica, datas e pluralização tratam nulos e bordas", () => {
  assert.equal(fmtNum(null), "—");
  assert.equal(fmtNum(Number.NaN), "—");
  assert.equal(fmtInt(64211), "64.211");
  assert.equal(fmtPct(14.1, 1), "14,1%");
  assert.equal(fmtHours(9.96, 2), "9,96 h");
  assert.equal(fmtBRL(5606109.51, true), "R$ 5,61 mi");
  assert.equal(fmtBRL(null), "—");
  assert.equal(fmtDateBR("2026-12-05"), "05/12/2026");
  assert.equal(fmtYmBR("2026-10"), "out/2026");

  assert.equal(pluralize(0, "parada", "paradas"), "0 paradas");
  assert.equal(pluralize(1, "parada", "paradas"), "1 parada");
  assert.equal(pluralize(2, "parada", "paradas"), "2 paradas");
  assert.equal(pluralize(1, "consumidor", "consumidores"), "1 consumidor");
});

test("CSV usa UTF-8 BOM, separador ponto-e-vírgula, vírgula decimal e bloqueia CSV injection", () => {
  const out = csv([
    { nome: "=SUM(A1:A2)", dec: 12.69, obs: 'Aspas "duplas"', vazio: null },
    { nome: "+1234", dec: 0, obs: "@evil", vazio: "-teste" },
  ]);
  assert.equal(out.charCodeAt(0), 0xfeff);
  assert(out.includes('"\'=SUM(A1:A2)";12,69;"Aspas ""duplas""";""'));
  assert(out.includes('"\'+1234";0;"\'@evil";"\'-teste"'));
});

test("Filtros e sumarização de conjuntos ANEEL funcionam e isolam registro stress", () => {
  const anoRef = apagoes.resumo.ano_completo_mais_recente;
  const todos = filterConjuntos(apagoes, {
    ano: anoRef,
    escopo: "todos",
    busca: "",
    somenteViolacao: false,
  });
  assert.equal(todos.length, 14);
  assert(todos[0].serie.dec >= todos[todos.length - 1].serie.dec);

  const excl = filterConjuntos(apagoes, {
    ano: anoRef,
    escopo: "exclusivo_teresina",
    busca: "",
    somenteViolacao: false,
  });
  assert.equal(excl.length, 10);

  const viol = filterConjuntos(apagoes, {
    ano: anoRef,
    escopo: "todos",
    busca: "",
    somenteViolacao: true,
  });
  assert.equal(viol.length, apagoes.resumo.conjuntos_acima_limite_dec_completo);

  // Stress mode injeta 1 item sem distorcer a média oficial
  const comStress = filterConjuntos(apagoes, {
    ano: anoRef,
    escopo: "exclusivo_teresina",
    busca: "",
    somenteViolacao: false,
    stress: true,
  });
  assert.equal(comStress.length, 11);
  const sNormal = summarizeConjuntos(excl);
  const sStress = summarizeConjuntos(comStress);
  assert.equal(sStress.decMedio, sNormal.decMedio);
  assert.equal(sStress.totalUcs, sNormal.totalUcs);

  // Ficha lookup
  assert.equal(findConjuntoByFicha(apagoes, "15677", anoRef)?.nome, "Poty");
  assert.equal(
    findConjuntoByFicha(apagoes, "99999", anoRef, true)?.id,
    buildStressConjunto(anoRef).id,
  );
  assert.equal(findConjuntoByFicha(apagoes, "99999", anoRef, false), null);
});

test("Filtros de ônibus e calor ordenam e respeitam stress mode", () => {
  const all = filterBairrosOnibus(onibus, {
    zona: "",
    faixa: "",
    busca: "",
    apenasSemParadaOsm: false,
    ordenarPor: "indice_espera_sol",
  });
  assert.equal(all.length, 123);

  const sul = filterBairrosOnibus(onibus, {
    zona: "Sul",
    faixa: "",
    busca: "",
    apenasSemParadaOsm: false,
    ordenarPor: "indice_espera_sol",
  });
  assert(sul.length > 10 && sul.every((b) => b.zona === "Sul"));

  const semOsm = filterBairrosOnibus(onibus, {
    zona: "",
    faixa: "",
    busca: "",
    apenasSemParadaOsm: true,
    ordenarPor: "densidade_paradas_km2",
  });
  assert.equal(semOsm.length, onibus.resumo.bairros_sem_parada_osm);
  assert(semOsm.every((b) => b.paradas_osm === 0));

  const comStress = filterBairrosOnibus(onibus, {
    zona: "Sul",
    faixa: "Crítica",
    busca: "",
    apenasSemParadaOsm: false,
    ordenarPor: "indice_espera_sol",
    stress: true,
  });
  assert.equal(comStress[0].id, buildStressBairro().id);
  assert.equal(findBairroByFicha(onibus, "2211001999", true)?.id, "2211001999");
  assert.equal(findBairroByFicha(onibus, "2211001999", false), null);
});
