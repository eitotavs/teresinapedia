import { test } from "node:test";
import assert from "node:assert/strict";
import { avg, changes, stats, label, neighborhood } from "../src/lib/model.ts";
import { csv } from "../src/lib/export.ts";
import weeks from "../public/data/gasolina.json" with { type: "json" };
import flights from "../public/data/voos.json" with { type: "json" };
test("ANP mantém as lacunas e só compara o mesmo CNPJ", () => {
  assert.equal(avg([]), null);
  const a = {
    postos: [
      { cnpj: "A", preco: 5.9 },
      { cnpj: "B", preco: 5.8 },
    ],
  };
  const b = {
    postos: [
      { cnpj: "C", preco: 6 },
      { cnpj: "A", preco: 5.91 },
    ],
  };
  assert.deepEqual(
    changes(b, a).map((p) => p.centavos),
    [1],
  );
  assert.deepEqual(changes(a), []);
  assert.equal(neighborhood("SAO CRISTOVAO"), neighborhood("SÃO CRISTÓVÃO"));
  assert.equal(label("SABBÁ"), "Sabbá");
});
test("VRA separa antecipações, limites, ausentes e cancelados", () => {
  const rows = [-3, 15, 16, 30, 31, null].map((minutos) => ({
    minutos,
    situacao: "REALIZADO",
  }));
  assert.deepEqual(
    stats([...rows, { situacao: "CANCELADO" }, { situacao: "NÃO INFORMADO" }]),
    {
      previstos: 8,
      avaliados: 6,
      medidos: 5,
      pontuais: 2,
      atrasos: 1,
      cancelados: 1,
      risco: 2 / 6,
    },
  );
  assert.equal(stats([]).risco, null);
});
import { compare, simulate, annualTarget } from "../src/lib/solar.ts";
import reference from "../public/data/solar.json" with { type: "json" };
const october = flights.filter(
  (f) => f.sentido === "Partida" && f.prevista.startsWith("2026-10"),
);
const scenario = {
  demand: Array(12).fill(300),
  performance: 80,
  selfUse: 35,
  price: 1.00533,
  cost: 4000,
  opening: 0,
  validity: 12,
  floor: 30,
  fixed: 0,
  gd: "II",
};
test("ANAC inclui chegadas na virada e separa cancelamentos por sentido", () => {
  const arrivals = flights.filter((f) => f.sentido === "Chegada");
  assert.equal(arrivals.length, 4235);
  assert.equal(
    arrivals.filter(
      (r) => r.prevista === "2025-11-01 02:45:00" && r.voo === "4378",
    ).length,
    1,
  );
  assert.equal(stats(arrivals).atrasos, 332);
  assert.equal(stats(arrivals).cancelados, 29);
  assert.equal(
    stats(flights.filter((f) => f.sentido === "Partida")).atrasos,
    229,
  );
});
test("produção mensal, Fio B e conservação dos saldos", () => {
  const target = annualTarget(reference, scenario);
  const result = simulate(reference, scenario, target);
  assert(Math.abs(result.annual - 3600) < 1e-6);
  assert.equal(result.rows[0].fioPercentual, 60);
  assert.equal(result.rows[1].fioPercentual, 75);
  for (const r of result.rows) {
    assert(Math.abs(r.direto + r.rede - r.consumo) < 1e-8);
    assert(Math.abs(r.injetado + r.direto - r.geracao) < 1e-8);
    assert(
      Math.abs(r.saldoInicial + r.novo - r.usado - r.expirado - r.saldo) < 1e-8,
    );
    assert(r.comSolar >= 30.16);
    assert(
      Math.abs(
        r.fioReais -
          ((((r.compensadoNoMes + r.usado) * reference.fioB) / 1000) *
            r.fioPercentual) /
            100,
      ) < 1e-6,
    );
  }
});
test("GD I, disponibilidade trifásica, crédito inicial e expiração", () => {
  const s = {
    ...scenario,
    gd: "I",
    opening: 300,
    validity: 1,
    fixed: 20,
    floor: 100,
    price: 1,
  };
  const [a, b] = simulate(reference, s, 0).rows;
  assert.equal(a.usado, 200);
  assert.equal(a.comSolar, 120);
  assert.equal(a.fioReais, 0);
  assert.equal(b.expirado, 100);
  assert.equal(b.comSolar, 320);
});
test("o excedente vai para o próximo mês e a cobrança respeita o piso monetário", () => {
  const ref = { ...reference, whMesDia: Array(12).fill(1000), fioB: 500 };
  const [a, b] = simulate(
    ref,
    {
      ...scenario,
      price: 1,
      performance: 100,
      demand: [50, 500, ...Array(10).fill(300)],
      selfUse: 0,
    },
    4,
  ).rows;
  assert.equal(a.comSolar, 30);
  assert(Math.abs(a.compensadoNoMes - 20 / 0.7) < 1e-6);
  assert.equal(b.usado, a.novo);
  assert.equal(b.saldo, 0);
});
test("comparação não credita ao sistema a economia de saldo anterior", () => {
  const s = { ...scenario, opening: 100, validity: 2 };
  const { suggestion, best, alternatives, current } = compare(reference, s, 2);
  assert.equal(
    suggestion,
    alternatives.find((r) => r.savings >= best * 0.95),
  );
  assert(
    Math.abs(
      current.rows.reduce((n, r) => n + r.economia, 0) - current.savings,
    ) < 1e-8,
  );
  const low = compare(reference, { ...s, demand: Array(12).fill(20) }, 1);
  assert.equal(low.suggestion, undefined);
  assert.equal(low.current.years, null);
  assert.equal(compare(reference, s, 6).suggestion.kwp, suggestion.kwp);
  assert.equal(compare(reference, s, 0.1).suggestion.kwp, suggestion.kwp);
});
test("CSV inclui BOM, delimitação e proteção contra fórmulas", () => {
  assert.equal(
    csv([{ nome: '=x;"', preco: 6.5 }]),
    '\uFEFFnome;preco\r\n"\'=x;""";6,5',
  );
});
test("recorte de controle dos boletins", () => {
  assert.equal(weeks.at(-1).postos[0].preco, 6.37);
  assert.equal(avg(weeks.at(-1).postos).toFixed(2), "6.56");
  assert.equal(stats(october).cancelados, 7);
  assert.equal(stats(october).atrasos, 24);
  assert.equal(stats(october).avaliados, 386);
});
