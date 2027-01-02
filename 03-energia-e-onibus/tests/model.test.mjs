import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bairroMotivoSemRanking,
  buildStressBairro,
  buildStressConjunto,
  computePercentileRank,
  computeSafeAvgCompPerUc,
  dedupeNamedTerminals,
  evaluateInvoiceCompliance,
  filterBairrosOnibus,
  filterConjuntos,
  findBairroByFicha,
  findConjuntoByFicha,
  findNearestStops,
  fmtBRL,
  fmtDateBR,
  fmtHours,
  fmtInt,
  fmtNum,
  fmtPct,
  fmtYmBR,
  haversineMeters,
  isInsideTeresinaBounds,
  osmFeatureUrl,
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

test("Helpers do Pacote 1: Haversine, terminais deduplicados, URLs OSM e Árvores Verdes", () => {
  const dist = haversineMeters(-5.089, -42.801, -5.089, -42.801);
  assert.equal(dist, 0);
  const distKm = haversineMeters(-5.089, -42.801, -5.080, -42.801);
  assert(distKm > 950 && distKm < 1050);

  assert.equal(isInsideTeresinaBounds(-5.089, -42.801), true);
  assert.equal(isInsideTeresinaBounds(-23.55, -46.63), false);

  const deduped = dedupeNamedTerminals(onibus.terminais);
  assert(deduped.length > 0 && deduped.length < onibus.terminais.length);
  assert(deduped.every((t) => Boolean(t.nome && t.nome.trim())));

  const nearest = findNearestStops(
    -5.089,
    -42.801,
    onibus.paradas,
    onibus.terminais,
    5,
  );
  assert.equal(nearest.length, 5);
  assert(nearest[0].distanceM <= nearest[4].distanceM);

  assert.equal(osmFeatureUrl("n590494998"), "https://www.openstreetmap.org/node/590494998");
  assert.equal(osmFeatureUrl("w489997236"), "https://www.openstreetmap.org/way/489997236");
  assert.equal(osmFeatureUrl("xbad"), "https://www.openstreetmap.org/");

  const arvores = onibus.bairros.find((b) => b.nome === "Árvores Verdes");
  const santaRosa = onibus.bairros.find((b) => b.nome === "Santa Rosa");
  assert.equal(bairroMotivoSemRanking(arvores), "Sem dado térmico Landsat");
  assert.equal(bairroMotivoSemRanking(santaRosa), "Baixa amostra urbana (<500 hab)");

  const pct = computePercentileRank([10, 20, 30, 40], 40, true);
  assert.equal(pct, 25);
});

test("REN 1000/2021: exclui outlier 2024-02 da média e avalia violações individuais", () => {
  const safe = computeSafeAvgCompPerUc({
    ano: 2024,
    meses_apurados: 2,
    completo: false,
    dec: 10,
    fec: 4,
    limite_dec: 11,
    limite_fec: 8,
    limite_dec_proporcional: null,
    limite_fec_proporcional: null,
    violou_dec: false,
    violou_fec: false,
    razao_dec_limite: null,
    razao_fec_limite: null,
    ucs_media: 10000,
    dec_programada: 1,
    dec_nao_programada: 9,
    dec_dia_critico: 2,
    compensacao_rs: 70000,
    compensacao_ucs: 63200,
    mensal: [
      {
        mes: 2,
        dec: 1,
        fec: 0.5,
        ucs: 10000,
        dec_programada: 0,
        dec_nao_programada: 1,
        dec_dia_critico: 0,
        comp_rs: 60000,
        comp_ucs: 60000,
      },
      {
        mes: 3,
        dec: 1,
        fec: 0.5,
        ucs: 10000,
        dec_programada: 0,
        dec_nao_programada: 1,
        dec_dia_critico: 0,
        comp_rs: 10000,
        comp_ucs: 200,
      },
    ],
  });
  assert(safe !== null);
  assert.equal(safe.excludedOutlier, true);
  assert.equal(safe.avgRs, 50);

  const checkViol = evaluateInvoiceCompliance({
    dic: 14.5,
    dicLimit: 8.0,
    fic: 3,
    ficLimit: 5,
    conjuntoNome: "Poty",
    conjuntoId: "15677",
    ano: 2025,
    decConjunto: 12.69,
    limiteDecConjunto: 11.0,
  });
  assert.equal(checkViol.status, "violated");
  assert.deepEqual(checkViol.violated, ["DIC"]);
  assert(checkViol.protocolText.includes("REN ANEEL nº 1.000/2021"));
  assert(checkViol.protocolText.includes("15677"));

  const checkOk = evaluateInvoiceCompliance({
    dic: 4,
    dicLimit: 8,
    conjuntoNome: "Jockey",
    conjuntoId: "15681",
    ano: 2025,
    decConjunto: 7.0,
    limiteDecConjunto: 10.0,
  });
  assert.equal(checkOk.status, "ok");
});
