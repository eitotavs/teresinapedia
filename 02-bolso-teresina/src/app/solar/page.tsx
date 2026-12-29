"use client";
import ref from "../../../public/data/solar.json";
import {
  Intro,
  Active,
  Select,
  date,
  money,
  num,
  useQuery,
} from "@/components/shared";
import { SolarResults } from "@/components/SolarResults";
import { SolarArt } from "@/components/SolarArt";
import { annualTarget, compare, periods, type Scenario } from "@/lib/solar";
const tariff = Number(((ref.te + ref.tusd) / 1000).toFixed(5));
const solarPeakWh = Math.max(...ref.whMesDia);
const solarMinWh = Math.min(...ref.whMesDia);
const solarPeakDeltaPct = ((solarPeakWh - solarMinWh) * 100) / solarMinWh;
const broBroPresets = [
  { id: "sem-split", label: "Sem split", kwh: 200, desc: "Casa básica" },
  { id: "1-split", label: "1 split", kwh: 380, desc: "B-R-O Bró" },
  { id: "2-splits", label: "2+ splits", kwh: 650, desc: "Família" },
] as const;
const connections = [
  "Monofásica ou bifásica (2 fios)",
  "Bifásica (3 fios)",
  "Trifásica",
];
const regimes = ["GD II · transição", "GD I · direito adquirido"];
const fields = [
  ["consumo", "Consumo mensal (kWh)", 300, 1, 100000],
  ["custo", "Custo instalado (R$/kWp)", 4000, 1, 100000],
  ["desempenho", "Desempenho (%)", 80, 1, 100],
  ["direto", "Autoconsumo solar (%)", 35, 0, 100],
  ["tarifa", "Tarifa (R$/kWh)", tariff, 0.001, 100],
  ["fixos", "Outros valores fixos (R$/mês)", 0, 0, 100000],
  ["saldo", "Créditos anteriores (kWh)", 0, 0, 100000],
  ["validade", "Ciclos restantes do saldo", 12, 1, 60],
] as const;

export default function Solar() {
  const { query, change } = useQuery();
  const gd = query.get("gd") === "I" ? "I" : "II";
  const index = Math.max(
    0,
    ["30", "50", "100"].indexOf(query.get("minimo") ?? "30"),
  );
  const floor = [30, 50, 100][index];
  const get = (k: string, initial: number) =>
    query.get(k)?.trim() ?? String(initial);
  const values = fields.map(([k, , v]) => get(k, v));
  const [demand, cost, performance, selfUse, price, fixed, opening, validity] =
    values.map(Number);
  const months = periods.map((p) => get(p.iso, demand));
  const s: Scenario = {
    demand: months.map(Number),
    performance,
    selfUse,
    price,
    cost,
    opening,
    validity,
    floor,
    fixed,
    gd,
  };
  const target = annualTarget(ref, s);
  const power = query.get("kwp")?.trim();
  const kwp = power === undefined ? target : Number(power);
  const valid = (v: string, min: number, max: number) =>
    /^\d+(\.\d+)?$/.test(v) && Number(v) >= min && Number(v) <= max;
  const wireLimit = gd === "II" ? (ref.fioB * 0.75) / 1000 : 0;
  const ok =
    fields.every(([, , , min, max], i) => valid(values[i], min, max)) &&
    Number.isInteger(validity) &&
    months.every((v) => valid(v, 0, 100000)) &&
    s.demand.some((v) => v > 0) &&
    price > wireLimit &&
    kwp > 0 &&
    kwp <= 75 &&
    (power === undefined || valid(power, 0.01, 75));
  const edit = (key: string, v: string) => change({ [key]: v || " " }, true);
  const custom = periods.some((p) => query.has(p.iso));
  const billEstimate = Number.isFinite(demand) && Number.isFinite(price)
    ? Math.max(0, Math.round(demand * price))
    : 300;
  const quickSummary = ok ? compare(ref, s, kwp).current : null;
  const applyBillReais = (reais: number) => {
    const kwh = Math.max(1, Math.round(reais / Math.max(0.1, price)));
    change({ consumo: String(kwh), ...Object.fromEntries(periods.map((p) => [p.iso, ""])) }, true);
  };
  return (
    <>
      <Intro
        title="Quanto eu economizaria com energia solar?"
        source="INPE · ANEEL · Equatorial PI"
        href="/bolso/data/manifest.json"
        art={<SolarArt />}
      >
        Simulação residencial B1 convencional para uma unidade em Teresina.
        Projetamos 12 ciclos de dezembro de 2026 a novembro de 2027 com a mesma
        tarifa e a irradiação típica de cada mês. A data de leitura real pode
        mudar a conta. Confira o enquadramento da sua instalação na
        distribuidora. O cenário GD I pressupõe o direito adquirido do art. 26
        da{" "}
        <a href="https://planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm">
          Lei 14.300
        </a>
        . Para GD II aplicamos o art. 27. A simulação segue o piso do art. 291 e
        as regras de compensação dos arts. 655-G e 655-I da{" "}
        <a href="https://www2.aneel.gov.br/cedoc/ren20211000.pdf">
          REN 1.000 da ANEEL
        </a>
        .
      </Intro>
      <Active
        text={"Dez/26 a nov/27 · GD " + gd + " · mínimo de " + floor + " kWh"}
      />
      <div className="solar-layout">
        <div className="scenario">
          <div className="solar-peak-badge">
            Setembro = pico solar INPE: <strong>{num(solarPeakWh, 0)} Wh/m²·dia</strong> (+{num(solarPeakDeltaPct, 1)}% vs jan)
          </div>
          <h2>Seu consumo e o sistema</h2>
          <p>
            Escolha um perfil típico de Teresina ou ajuste pela sua conta em R$
            (estimativa antes de impostos e bandeiras).
          </p>
          <div className="solar-presets" role="group" aria-label="Perfis típicos de Teresina">
            {broBroPresets.map((preset) => {
              const active = !custom && Math.round(demand) === preset.kwh;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className="solar-preset-btn"
                  aria-pressed={active}
                  onClick={() =>
                    change(
                      {
                        consumo: String(preset.kwh),
                        ...Object.fromEntries(periods.map((p) => [p.iso, ""])),
                      },
                      true,
                    )
                  }
                >
                  <strong>{preset.label}</strong>
                  <span>{preset.kwh} kWh · {preset.desc}</span>
                </button>
              );
            })}
          </div>
          <label className="solar-bill-slider">
            <span>
              Quanto você paga na Equatorial?{" "}
              <strong>{money(billEstimate)}/mês</strong> (~{Math.round(demand)} kWh)
            </span>
            <input
              type="range"
              min="100"
              max="2000"
              step="25"
              value={Math.min(2000, Math.max(100, billEstimate))}
              onChange={(e) => applyBillReais(Number(e.target.value))}
            />
          </label>
          <div className="inputs">
            {fields.slice(0, 4).map(([key, title, , min, max], i) => (
              <label key={key}>
                {title}
                <input
                  name={key}
                  type="number"
                  step="any"
                  min={min}
                  max={max}
                  required
                  value={values[i]}
                  onChange={(e) => edit(key, e.target.value)}
                />
              </label>
            ))}
          </div>
          <small>
            Autoconsumo é a parte da geração usada na casa no momento em que as
            placas produzem energia.
          </small>
          <div className="power-field">
            <label>
              Potência instalada (kWp)
              <input
                name="kwp"
                type="number"
                min=".01"
                max="75"
                step="any"
                required
                value={
                  power ?? (Number.isFinite(target) ? target.toFixed(3) : "")
                }
                onChange={(e) => edit("kwp", e.target.value)}
              />
            </label>
            <button
              disabled={power === undefined}
              onClick={() => change({ kwp: "" })}
            >
              {power === undefined ? "Automática" : "Usar automática"}
            </button>
          </div>
          <small>
            O modo automático busca gerar o consumo anual. Edite a potência para
            comparar uma proposta.
          </small>
          <div className="inputs mt-4 contract-fields">
            <Select
              title="Ligação"
              options={connections}
              value={connections[index]}
              set={(v) =>
                change({
                  minimo: String([30, 50, 100][connections.indexOf(v)]),
                })
              }
            />
            <Select
              title="Compensação"
              options={regimes}
              value={regimes[gd === "I" ? 1 : 0]}
              set={(v) => change({ gd: v === regimes[1] ? "I" : "" })}
            />
          </div>
          <details className="settings">
            <summary>Tarifa, valores fixos e créditos</summary>
            <div className="inputs">
              {fields.slice(4).map(([key, title, , min, max], i) => (
                <label key={key}>
                  {title}
                  <input
                    name={key}
                    type="number"
                    required
                    min={min}
                    max={max}
                    step={key === "validade" ? 1 : "any"}
                    value={values[i + 4]}
                    onChange={(e) => edit(key, e.target.value)}
                  />
                </label>
              ))}
            </div>
            <small>
              Informe o saldo como um lote único e quantos ciclos ainda pode
              usá-lo. Um ciclo permite usar o saldo apenas no primeiro mês. Os
              novos créditos valem por 60 meses. Valores fixos entram nas duas
              contas.
            </small>
          </details>
          <details className="settings">
            <summary>
              Consumo mês a mês{custom ? " · personalizado" : ""}
            </summary>
            <p>Valores em kWh. Os meses editados substituem a média.</p>
            <div className="inputs">
              {periods.map(({ iso }, i) => (
                <label key={iso}>
                  {iso}
                  <input
                    name={iso}
                    type="number"
                    min="0"
                    max="100000"
                    step="any"
                    value={months[i]}
                    required
                    onChange={(e) => edit(iso, e.target.value)}
                  />
                </label>
              ))}
            </div>
            <button
              onClick={() =>
                change(Object.fromEntries(periods.map((p) => [p.iso, ""])))
              }
            >
              Voltar ao consumo uniforme
            </button>
          </details>
        </div>
        <div id="solar-results">
        {ok ? (
          <SolarResults
            scenario={s}
            kwp={kwp}
            apply={(v) => change({ kwp: String(v) })}
          />
        ) : (
          <p role="alert">
            Confira os valores, inclusive os campos adicionais. Use uma potência
            entre 0,01 e 75 kWp, consumo anual positivo, validade inteira entre
            1 e 60 ciclos e tarifa maior que R$ {num(wireLimit, 5)}/kWh.
          </p>
        )}
        </div>
      </div>
      {quickSummary && (
        <a href="#solar-results" className="solar-mobile-sticky" aria-label="Ver resultado da simulação solar">
          <span>
            Economia: <strong>{money(quickSummary.savings)}/ano</strong> · Retorno:{" "}
            <strong>{quickSummary.years ? `~${num(quickSummary.years, 1)} anos` : "—"}</strong>
          </span>
          <span className="solar-sticky-cta">Ver gráfico ↓</span>
        </a>
      )}
      <div className="references">
        <h2>Referências oficiais</h2>
        <p>
          <a href="https://labren.ccst.inpe.br/atlas_2017_PI.html">
            Atlas Solar INPE 2017
          </a>{" "}
          · Célula {ref.celula}, plano inclinado em Teresina. A média anual de{" "}
          {num(ref.whDia / 1000, 3)} kWh/m² por dia é modelada. A projeção usa
          as médias de cada mês.
        </p>
        <p>
          <a href="https://dadosabertos.aneel.gov.br/dataset/tarifas-distribuidoras-energia-eletrica">
            Tarifa B1 da Equatorial PI
          </a>{" "}
          de {date(ref.inicio)} a {date(ref.fim)}. TE de {money(ref.te)} e TUSD
          de {money(ref.tusd)} por MWh somam R$ {num(tariff, 5)}/kWh antes de
          impostos e bandeiras. O{" "}
          <a href="https://dadosabertos.aneel.gov.br/dataset/componentes-tarifarias">
            Fio B
          </a>{" "}
          é uma parcela da TUSD de R$ {num(ref.fioB / 1000, 5)}/kWh. Mantemos
          essa referência mesmo ao editar a tarifa.
        </p>
      </div>
    </>
  );
}
