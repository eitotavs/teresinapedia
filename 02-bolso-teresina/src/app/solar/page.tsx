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
import {
  BANDEIRAS,
  BRO_BRO_MULTIPLIERS,
  CONSUMER_CLASSES,
  DEFAULT_TAXES,
  SOCIAL_TARIFFS,
  annualTarget,
  compare,
  estimateKwhFromBill,
  estimateMonthlyBillNoSolar,
  periods,
  type BandeiraId,
  type ConsumerClass,
  type CosipMode,
  type IcmsGdMode,
  type Scenario,
} from "@/lib/solar";

const defaultTe = Number((ref.te / 1000).toFixed(5));
const defaultTusd = Number((ref.tusd / 1000).toFixed(5));
const defaultFioB = Number((ref.fioB / 1000).toFixed(5));
const defaultTariff = Number(((ref.te + ref.tusd) / 1000).toFixed(5));
const teShare = ref.te / (ref.te + ref.tusd);

const solarPeakWh = Math.max(...ref.whMesDia);
const solarMinWh = Math.min(...ref.whMesDia);
const solarPeakDeltaPct = ((solarPeakWh - solarMinWh) * 100) / solarMinWh;

const presetsByClass: Record<
  ConsumerClass,
  readonly { id: string; label: string; kwh: number; desc: string }[]
> = {
  residencial: [
    { id: "sem-split", label: "Sem split", kwh: 200, desc: "Casa básica" },
    { id: "1-split", label: "1 split", kwh: 380, desc: "B-R-O Bró" },
    { id: "2-splits", label: "2+ splits", kwh: 650, desc: "Família" },
  ],
  social: [
    { id: "social-80", label: "Até 80 kWh", kwh: 75, desc: "Energia grátis" },
    { id: "social-150", label: "Casa pequena", kwh: 150, desc: "Paga 70 kWh" },
    { id: "social-220", label: "Família", kwh: 220, desc: "Paga 140 kWh" },
  ],
  comercial: [
    { id: "sala", label: "Sala / Escritório", kwh: 600, desc: "Pequeno" },
    { id: "loja", label: "Loja / Clínica", kwh: 1500, desc: "Médio" },
    { id: "mercado", label: "Restaurante", kwh: 3500, desc: "Grande" },
  ],
};

const connections = [
  "Monofásico · mínimo 30 kWh",
  "Bifásico · mínimo 50 kWh",
  "Trifásico · mínimo 100 kWh",
];
const regimes = [
  "Sistema novo · paga Fio B (regra atual)",
  "Sistema antigo · até jan/2023 (sem Fio B)",
];

const bandeiraOrder: BandeiraId[] = [
  "verde",
  "amarela",
  "vermelha1",
  "vermelha2",
];
const bandeiraLabels = bandeiraOrder.map((id) => BANDEIRAS[id].label);

const icmsGdOptions: { id: IcmsGdMode; label: string }[] = [
  {
    id: "isento_compensada",
    label: "Sem ICMS na energia gerada (regra atual no PI)",
  },
  {
    id: "tusd_compensada",
    label: "Com ICMS na rede da energia gerada (cobrança antiga)",
  },
  {
    id: "isento_total_gd",
    label: "Sem ICMS na conta com solar",
  },
];

const cosipOptions: { id: CosipMode; label: string }[] = [
  { id: "rede", label: "Automática de Teresina (12% · padrão)" },
  { id: "liquido", label: "12% só sobre o que sobra da conta" },
  { id: "manual", label: "Digitar o valor exato do meu talão (R$)" },
];

export default function Solar() {
  const { query, change } = useQuery();

  const rawClasse = query.get("classe");
  const consumerClass: ConsumerClass =
    rawClasse === "comercio"
      ? "comercial"
      : rawClasse === "social"
        ? "social"
        : "residencial";
  const cls = CONSUMER_CLASSES[consumerClass];
  const isSocial = consumerClass === "social";
  const hasGd = query.get("modo") !== "sem-gd";
  const gd = query.get("gd") === "I" ? "I" : "II";

  const defaultFloorStr = String(cls.defaultFloor);
  const floorRaw = query.get("minimo") ?? defaultFloorStr;
  const floorIdx = Math.max(0, ["30", "50", "100"].indexOf(floorRaw));
  const floor = [30, 50, 100][floorIdx];

  const bandeiraRaw = query.get("bandeira") as BandeiraId | null;
  const bandeira: BandeiraId =
    bandeiraRaw && bandeiraRaw in BANDEIRAS ? bandeiraRaw : "verde";

  const icmsGdRaw = query.get("icmsGd") as IcmsGdMode | null;
  const icmsGdMode: IcmsGdMode =
    icmsGdRaw && icmsGdOptions.some((o) => o.id === icmsGdRaw)
      ? icmsGdRaw
      : DEFAULT_TAXES.icmsGdMode;

  const cosipModeRaw = query.get("cosipModo") as CosipMode | null;
  const cosipMode: CosipMode =
    cosipModeRaw && cosipOptions.some((o) => o.id === cosipModeRaw)
      ? cosipModeRaw
      : DEFAULT_TAXES.cosipMode;

  const get = (k: string, initial: number) =>
    query.get(k)?.trim() ?? String(initial);

  // Compatibilidade retroativa com URLs antigas que usavam ?tarifa=...
  const legacyTarifa = query.get("tarifa")?.trim();
  const legacyTarifaNum =
    legacyTarifa && /^\d+(\.\d+)?$/.test(legacyTarifa)
      ? Number(legacyTarifa)
      : null;

  const classTe = isSocial ? SOCIAL_TARIFFS.te : defaultTe;
  const classTusd = isSocial ? SOCIAL_TARIFFS.tusd : defaultTusd;
  const defaultDemand =
    consumerClass === "comercial" ? 1500 : isSocial ? 150 : 380;

  const demandStr = get("consumo", defaultDemand);
  const costStr = get("custo", 4000);
  const perfStr = get("desempenho", 80);
  const selfUseStr = get("direto", cls.defaultSelfUse);
  const teStr = get(
    "te",
    legacyTarifaNum !== null
      ? Number((legacyTarifaNum * teShare).toFixed(5))
      : classTe,
  );
  const tusdStr = get(
    "tusd",
    legacyTarifaNum !== null
      ? Number((legacyTarifaNum * (1 - teShare)).toFixed(5))
      : classTusd,
  );
  const fioBStr = get("fiob", defaultFioB);
  const pisStr = get("pis", DEFAULT_TAXES.pis);
  const cofinsStr = get("cofins", DEFAULT_TAXES.cofins);
  const icmsStr = get("icms", DEFAULT_TAXES.icms);
  const cosipManualStr = get("cosip", DEFAULT_TAXES.cosipManual);
  const fixedStr = get("fixos", 0);
  const openingStr = get("saldo", 0);
  const validityStr = get("validade", 12);

  const demand = Number(demandStr);
  const cost = Number(costStr);
  const performance = Number(perfStr);
  const selfUse = Number(selfUseStr);
  const te = Number(teStr);
  const tusd = Number(tusdStr);
  const fioB = Number(fioBStr);
  const pis = Number(pisStr);
  const cofins = Number(cofinsStr);
  const icms = Number(icmsStr);
  const cosipManual = Number(cosipManualStr);
  const fixed = Number(fixedStr);
  const opening = Number(openingStr);
  const validity = Number(validityStr);
  const price = te + tusd;

  const months = periods.map((p) => get(p.iso, demand));

  const s: Scenario = {
    demand: months.map(Number),
    performance,
    selfUse,
    price,
    te,
    tusd,
    fioB,
    cost,
    opening: hasGd ? opening : 0,
    validity,
    floor,
    fixed,
    gd,
    consumerClass,
    pis,
    cofins,
    icms,
    icmsGdMode,
    bandeira,
    cosipMode,
    cosipRate: DEFAULT_TAXES.cosipRate,
    cosipManual,
  };

  const target = annualTarget(ref, s);
  const power = query.get("kwp")?.trim();
  const kwp = power === undefined ? target : Number(power);

  const valid = (v: string, min: number, max: number) =>
    /^\d+(\.\d+)?$/.test(v) && Number(v) >= min && Number(v) <= max;

  const wireLimit = hasGd && gd === "II" ? fioB * 0.75 : 0;

  const ok =
    valid(demandStr, 1, 100000) &&
    valid(costStr, 1, 100000) &&
    valid(perfStr, 1, 100) &&
    valid(selfUseStr, 0, 100) &&
    valid(teStr, 0, 50) &&
    valid(tusdStr, 0, 50) &&
    valid(fioBStr, 0, 50) &&
    valid(pisStr, 0, 30) &&
    valid(cofinsStr, 0, 30) &&
    pis + cofins < 80 &&
    valid(icmsStr, 0, 50) &&
    valid(cosipManualStr, 0, 100000) &&
    valid(fixedStr, 0, 100000) &&
    valid(openingStr, 0, 100000) &&
    valid(validityStr, 1, 60) &&
    Number.isInteger(validity) &&
    months.every((v) => valid(v, 0, 100000)) &&
    s.demand.some((v) => v > 0) &&
    price > wireLimit &&
    price > 0 &&
    (!hasGd ||
      (kwp > 0 &&
        kwp <= 75 &&
        (power === undefined || valid(power, 0.01, 75))));

  const edit = (key: string, v: string) => change({ [key]: v || " " }, true);
  const custom = periods.some((p) => query.has(p.iso));

  const broBroActive = periods.some((p) => {
    const mult = BRO_BRO_MULTIPLIERS[p.iso.slice(5, 7)];
    return mult !== undefined && query.has(p.iso);
  });

  const toggleBroBro = () => {
    if (broBroActive) {
      change(Object.fromEntries(periods.map((p) => [p.iso, ""])), false);
    } else {
      const base = Math.max(1, Number.isFinite(demand) ? demand : defaultDemand);
      const updates: Record<string, string> = {};
      for (const p of periods) {
        const mult = BRO_BRO_MULTIPLIERS[p.iso.slice(5, 7)];
        updates[p.iso] = mult ? String(Math.round(base * mult)) : "";
      }
      change(updates, false);
    }
  };

  const billEstimate = ok
    ? estimateMonthlyBillNoSolar(ref, s, demand).total
    : 0;
  const sliderMin =
    consumerClass === "comercial" ? 200 : isSocial ? 10 : 100;
  const sliderMax =
    consumerClass === "comercial" ? 10000 : isSocial ? 600 : 3000;
  const sliderStep =
    consumerClass === "comercial" ? 50 : isSocial ? 10 : 25;

  const quickSummary = ok && hasGd ? compare(ref, s, kwp).current : null;

  const applyBillReais = (reais: number) => {
    const kwh = estimateKwhFromBill(ref, s, reais);
    change(
      {
        consumo: String(kwh),
        ...Object.fromEntries(periods.map((p) => [p.iso, ""])),
      },
      true,
    );
  };

  const switchClass = (next: ConsumerClass) => {
    if (next === consumerClass) return;
    const nextCls = CONSUMER_CLASSES[next];
    const nextDemand =
      next === "comercial" ? "1500" : next === "social" ? "150" : "380";
    change(
      {
        classe:
          next === "comercial"
            ? "comercio"
            : next === "social"
              ? "social"
              : "",
        consumo: nextDemand,
        minimo: String(nextCls.defaultFloor),
        direto: String(nextCls.defaultSelfUse),
        te: "",
        tusd: "",
        tarifa: "",
        kwp: "",
        ...Object.fromEntries(periods.map((p) => [p.iso, ""])),
      },
      false,
    );
  };

  const switchMode = (enableGd: boolean) => {
    change({ modo: enableGd ? "" : "sem-gd", ciclo: "" }, false);
  };

  const resetTaxes = () => {
    change(
      {
        te: "",
        tusd: "",
        fiob: "",
        tarifa: "",
        pis: "",
        cofins: "",
        icms: "",
        icmsGd: "",
        bandeira: "",
        cosipModo: "",
        cosip: "",
        fixos: "",
      },
      false,
    );
  };

  const presets = presetsByClass[consumerClass];
  const bandeiraShort = BANDEIRAS[bandeira].shortLabel;
  const placeLabel =
    consumerClass === "comercial"
      ? "Comércio (B3)"
      : isSocial
        ? "Tarifa Social (CadÚnico)"
        : "Casa / Apto (B1)";
  const activeSummary = `${placeLabel} · ${hasGd ? "Com energia solar" : "Só conta de luz"} · Bandeira ${bandeiraShort} · ICMS ${num(icms, 1)}%${broBroActive ? " · Calor B-R-O Bró" : ""}`;

  return (
    <>
      <Intro
        title={
          hasGd
            ? "Quanto eu economizaria com energia solar?"
            : "Quanto custa mesmo a conta de luz em Teresina?"
        }
        source="INPE · ANEEL · Equatorial PI · SEFAZ-PI"
        href="/bolso/data/manifest.json"
        art={<SolarArt />}
      >
        Simulador do <strong>talão real da Equatorial Piauí</strong> em Teresina
        para <strong>Casa / Apartamento (B1)</strong>,{" "}
        <strong>Tarifa Social (CadÚnico)</strong> e{" "}
        <strong>Comércio / Loja (B3)</strong> — você pode só abrir e entender
        cada linha da sua conta ou simular quanto economizaria com placas
        solares (à vista ou financiado). Usamos a tarifa oficial da{" "}
        <a href="https://dadosabertos.aneel.gov.br/dataset/tarifas-distribuidoras-energia-eletrica">
          ANEEL (REH nº 3.621/2026)
        </a>
        , a Nova Tarifa Social (primeiros 80 kWh grátis), os impostos reais
        cobrados na fatura (PIS, COFINS e ICMS-PI de 22,5%), bandeiras
        tarifárias, iluminação pública de Teresina (12% · COSIP) e as regras da{" "}
        <a href="https://planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm">
          Lei 14.300
        </a>{" "}
        e{" "}
        <a href="https://www2.aneel.gov.br/cedoc/ren20211000.pdf">
          REN 1.000 da ANEEL
        </a>{" "}
        para energia solar (Fio B de 60% em 2026 e 75% em 2027).
      </Intro>

      <Active text={activeSummary} />

      <div className="solar-layout">
        <div className="scenario">
          <div className="solar-peak-badge">
            Setembro (B-R-O Bró) é o pico de sol em Teresina:{" "}
            <strong>+{num(solarPeakDeltaPct, 1)}%</strong> mais geração que jan
          </div>

          <div className="solar-mode-switches is-stacked-top">
            <div>
              <span className="solar-switch-label">Onde fica?</span>
              <div
                className="seg-group"
                role="group"
                aria-label="Tipo de imóvel"
              >
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={consumerClass === "residencial"}
                  onClick={() => switchClass("residencial")}
                >
                  Casa / Apto
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={consumerClass === "social"}
                  onClick={() => switchClass("social")}
                >
                  Tarifa Social
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={consumerClass === "comercial"}
                  onClick={() => switchClass("comercial")}
                >
                  Comércio
                </button>
              </div>
            </div>

            <div>
              <span className="solar-switch-label">O que você quer ver?</span>
              <div
                className="seg-group"
                role="group"
                aria-label="Modo de simulação"
              >
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={hasGd}
                  onClick={() => switchMode(true)}
                >
                  Simular solar
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={!hasGd}
                  onClick={() => switchMode(false)}
                >
                  Só minha conta
                </button>
              </div>
            </div>
          </div>

          <h2>
            {hasGd ? "Sua conta e o sistema solar" : "Sua conta na Equatorial"}
          </h2>
          <p>
            Escolha um perfil parecido com o seu ou arraste a barra até o valor
            que vem no talão (já com impostos e iluminação pública).
          </p>

          <div
            className="solar-presets"
            role="group"
            aria-label={`Perfis típicos de Teresina (${placeLabel})`}
          >
            {presets.map((preset) => {
              const active = !custom && Math.round(demand) === preset.kwh;
              const presetBill = ok
                ? estimateMonthlyBillNoSolar(ref, s, preset.kwh).total
                : null;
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
                  <span>
                    {preset.kwh} kWh ·{" "}
                    {presetBill !== null
                      ? `~${money(presetBill).replace(",00", "")}`
                      : preset.desc}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="solar-bill-slider">
            <span>
              Quanto vem no seu talão por mês?{" "}
              <strong>{money(billEstimate)}</strong> (~{Math.round(demand)} kWh)
            </span>
            <input
              type="range"
              min={sliderMin}
              max={sliderMax}
              step={sliderStep}
              value={Math.min(
                sliderMax,
                Math.max(sliderMin, Math.round(billEstimate)),
              )}
              onChange={(e) => applyBillReais(Number(e.target.value))}
            />
          </label>

          <button
            type="button"
            className="brobro-toggle-btn"
            aria-pressed={broBroActive}
            onClick={toggleBroBro}
          >
            {broBroActive
              ? "Calor do B-R-O Bró ativado (+20% a +35% de ago a nov) · Clique para desligar"
              : "Simular calor do B-R-O Bró (+30% na conta de ago a nov)"}
          </button>

          {hasGd ? (
            <>
              <div className="inputs">
                <label>
                  Consumo mensal (kWh)
                  <input
                    name="consumo"
                    type="number"
                    step="any"
                    min={1}
                    max={100000}
                    required
                    value={demandStr}
                    onChange={(e) => edit("consumo", e.target.value)}
                  />
                </label>
                <label>
                  Preço do sistema (R$/kWp)
                  <input
                    name="custo"
                    type="number"
                    step="any"
                    min={1}
                    max={100000}
                    required
                    value={costStr}
                    onChange={(e) => edit("custo", e.target.value)}
                  />
                </label>
                <label>
                  Eficiência das placas (%)
                  <input
                    name="desempenho"
                    type="number"
                    step="any"
                    min={1}
                    max={100}
                    required
                    value={perfStr}
                    onChange={(e) => edit("desempenho", e.target.value)}
                  />
                </label>
                <label>
                  Uso na hora do sol (%)
                  <input
                    name="direto"
                    type="number"
                    step="any"
                    min={0}
                    max={100}
                    required
                    value={selfUseStr}
                    onChange={(e) => edit("direto", e.target.value)}
                  />
                </label>
              </div>
              <small>
                &ldquo;Uso na hora do sol&rdquo; é o quanto você gasta de dia,
                enquanto as placas geram (padrão {cls.defaultSelfUse}%). Essa
                parte nem passa pelo medidor — não paga Fio B nem impostos.
              </small>

              <div className="power-field">
                <label>
                  Tamanho do sistema (kWp)
                  <input
                    name="kwp"
                    type="number"
                    min=".01"
                    max="75"
                    step="any"
                    required
                    value={
                      power ??
                      (Number.isFinite(target) ? target.toFixed(3) : "")
                    }
                    onChange={(e) => edit("kwp", e.target.value)}
                  />
                </label>
                <button
                  disabled={power === undefined}
                  onClick={() => change({ kwp: "" })}
                >
                  {power === undefined ? "Automático" : "Voltar ao automático"}
                </button>
              </div>
              <small>
                No automático, calculamos o tamanho para cobrir seu gasto do
                ano. Se já recebeu orçamento, digite o kWp aqui.
              </small>

              <div className="inputs mt-4 contract-fields">
                <Select
                  title="Tipo do padrão de luz"
                  options={connections}
                  value={connections[floorIdx]}
                  set={(v) =>
                    change({
                      minimo: String([30, 50, 100][connections.indexOf(v)]),
                    })
                  }
                />
                <Select
                  title="Quando instalou as placas?"
                  options={regimes}
                  value={regimes[gd === "I" ? 1 : 0]}
                  set={(v) => change({ gd: v === regimes[1] ? "I" : "" })}
                />
              </div>
            </>
          ) : (
            <div className="inputs mt-4">
              <label>
                Consumo mensal (kWh)
                <input
                  name="consumo"
                  type="number"
                  step="any"
                  min={1}
                  max={100000}
                  required
                  value={demandStr}
                  onChange={(e) => edit("consumo", e.target.value)}
                />
              </label>
              <Select
                title="Tipo do padrão de luz"
                options={connections}
                value={connections[floorIdx]}
                set={(v) =>
                  change({
                    minimo: String([30, 50, 100][connections.indexOf(v)]),
                  })
                }
              />
            </div>
          )}

          <details className="settings">
            <summary>
              Ajustar taxas do seu talão · Bandeira {bandeiraShort} · ICMS{" "}
              {num(icms, 1)}%
            </summary>
            <small style={{ marginTop: 8 }}>
              Já vem preenchido com os valores padrão de Teresina. Só mexa se
              quiser bater centavo por centavo com a sua conta impressa.
            </small>

            <div className="inputs contract-fields" style={{ marginTop: 12 }}>
              <Select
                title="Bandeira tarifária do mês"
                options={bandeiraLabels}
                value={BANDEIRAS[bandeira].label}
                set={(v) => {
                  const idx = bandeiraLabels.indexOf(v);
                  const id = bandeiraOrder[Math.max(0, idx)];
                  change({ bandeira: id === "verde" ? "" : id }, false);
                }}
              />

              {hasGd && (
                <Select
                  title="Imposto (ICMS) na energia solar"
                  options={icmsGdOptions.map((o) => o.label)}
                  value={
                    icmsGdOptions.find((o) => o.id === icmsGdMode)!.label
                  }
                  set={(v) => {
                    const found = icmsGdOptions.find((o) => o.label === v);
                    change(
                      {
                        icmsGd:
                          !found || found.id === DEFAULT_TAXES.icmsGdMode
                            ? ""
                            : found.id,
                      },
                      false,
                    );
                  }}
                />
              )}

              <Select
                title="Iluminação pública (taxa da Prefeitura)"
                options={cosipOptions.map((o) => o.label)}
                value={cosipOptions.find((o) => o.id === cosipMode)!.label}
                set={(v) => {
                  const found = cosipOptions.find((o) => o.label === v);
                  change(
                    {
                      cosipModo:
                        !found || found.id === DEFAULT_TAXES.cosipMode
                          ? ""
                          : found.id,
                    },
                    false,
                  );
                }}
              />
            </div>

            <div className="inputs" style={{ marginTop: 12 }}>
              <label>
                PIS do talão (%)
                <input
                  name="pis"
                  type="number"
                  step="0.01"
                  min={0}
                  max={30}
                  required
                  value={pisStr}
                  onChange={(e) => edit("pis", e.target.value)}
                />
              </label>
              <label>
                COFINS do talão (%)
                <input
                  name="cofins"
                  type="number"
                  step="0.01"
                  min={0}
                  max={30}
                  required
                  value={cofinsStr}
                  onChange={(e) => edit("cofins", e.target.value)}
                />
              </label>
              <label>
                ICMS Piauí (%)
                <input
                  name="icms"
                  type="number"
                  step="0.1"
                  min={0}
                  max={50}
                  required
                  value={icmsStr}
                  onChange={(e) => edit("icms", e.target.value)}
                />
              </label>
              {cosipMode === "manual" ? (
                <label>
                  Iluminação pública (R$/mês)
                  <input
                    name="cosip"
                    type="number"
                    step="any"
                    min={0}
                    max={100000}
                    required
                    value={cosipManualStr}
                    onChange={(e) => edit("cosip", e.target.value)}
                  />
                </label>
              ) : (
                <label>
                  Outras cobranças fixas (R$/mês)
                  <input
                    name="fixos"
                    type="number"
                    step="any"
                    min={0}
                    max={100000}
                    required
                    value={fixedStr}
                    onChange={(e) => edit("fixos", e.target.value)}
                  />
                </label>
              )}

              <label>
                Tarifa de energia · TE (R$/kWh)
                <input
                  name="te"
                  type="number"
                  step="0.00001"
                  min={0}
                  max={50}
                  required
                  value={teStr}
                  onChange={(e) =>
                    change({ te: e.target.value || " ", tarifa: "" }, true)
                  }
                />
              </label>
              <label>
                Uso da rede · TUSD (R$/kWh)
                <input
                  name="tusd"
                  type="number"
                  step="0.00001"
                  min={0}
                  max={50}
                  required
                  value={tusdStr}
                  onChange={(e) =>
                    change({ tusd: e.target.value || " ", tarifa: "" }, true)
                  }
                />
              </label>

              {hasGd && (
                <label>
                  Parcela Fio B (R$/kWh)
                  <input
                    name="fiob"
                    type="number"
                    step="0.00001"
                    min={0}
                    max={50}
                    required
                    value={fioBStr}
                    onChange={(e) => edit("fiob", e.target.value)}
                  />
                </label>
              )}

              {cosipMode === "manual" && (
                <label>
                  Outras cobranças fixas (R$/mês)
                  <input
                    name="fixos"
                    type="number"
                    step="any"
                    min={0}
                    max={100000}
                    required
                    value={fixedStr}
                    onChange={(e) => edit("fixos", e.target.value)}
                  />
                </label>
              )}

              {hasGd && (
                <>
                  <label>
                    Créditos já guardados (kWh)
                    <input
                      name="saldo"
                      type="number"
                      step="any"
                      min={0}
                      max={100000}
                      required
                      value={openingStr}
                      onChange={(e) => edit("saldo", e.target.value)}
                    />
                  </label>
                  <label>
                    Meses até esses créditos vencerem
                    <input
                      name="validade"
                      type="number"
                      step={1}
                      min={1}
                      max={60}
                      required
                      value={validityStr}
                      onChange={(e) => edit("validade", e.target.value)}
                    />
                  </label>
                </>
              )}
            </div>

            <small>
              Os percentuais de PIS e COFINS ficam no quadro
              &ldquo;Tributos&rdquo; do seu talão e mudam um pouco todo mês.{" "}
              {consumerClass === "residencial"
                ? "Em Casa/Apto (B1), contas até 50 kWh são isentas de ICMS no Piauí e a iluminação pública tem teto em 2.400 kWh."
                : isSocial
                  ? "Na Tarifa Social (CadÚnico), os primeiros 80 kWh têm 100% de desconto na energia e isenção de ICMS no Piauí."
                  : "Em Comércio (B3), o ICMS vale desde o 1º kWh e a iluminação pública tem teto em 6.000 kWh."}
            </small>

            <button
              type="button"
              style={{ marginTop: 10 }}
              onClick={resetTaxes}
            >
              Voltar às taxas padrão de Teresina
            </button>
          </details>

          <details className="settings">
            <summary>
              Consumo mês a mês{custom ? " · personalizado" : ""}
            </summary>
            <p>
              Se sua conta sobe muito no B-R-O Bró, edite o consumo (em kWh) de
              cada mês separadamente.
            </p>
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
              Usar o mesmo consumo todo mês
            </button>
          </details>
        </div>

        <div id="solar-results">
          {ok ? (
            <SolarResults
              scenario={s}
              kwp={kwp}
              hasGd={hasGd}
              apply={(v) => change({ kwp: String(v) })}
              onEnableGd={() => switchMode(true)}
            />
          ) : (
            <p role="alert">
              Tem algum número fora do limite (veja também em &ldquo;Ajustar
              taxas do seu talão&rdquo;). O consumo precisa ser maior que zero,
              PIS + COFINS abaixo de 80%, ICMS até 50% e a soma TE + TUSD maior
              que R$ {num(wireLimit, 5)}/kWh
              {hasGd ? ", com potência entre 0,01 e 75 kWp" : ""}.
            </p>
          )}
        </div>
      </div>

      {ok && (
        <a
          href="#solar-results"
          className="solar-mobile-sticky"
          aria-label="Ver resultado da simulação"
        >
          {quickSummary ? (
            <>
              <span>
                Economia: <strong>{money(quickSummary.savings)}/ano</strong> ·
                Se paga em:{" "}
                <strong>
                  {quickSummary.years
                    ? `~${num(quickSummary.years, 1)} anos`
                    : "—"}
                </strong>
              </span>
              <span className="solar-sticky-cta">Ver talão ↓</span>
            </>
          ) : (
            <>
              <span>
                Seu talão: <strong>{money(billEstimate)}/mês</strong> (~
                {Math.round(demand)} kWh)
              </span>
              <span className="solar-sticky-cta">Ver detalhe ↓</span>
            </>
          )}
        </a>
      )}

      <div className="references">
        <h2>Referências oficiais e premissas técnicas</h2>
        <p>
          <a href="https://labren.ccst.inpe.br/atlas_2017_PI.html">
            Atlas Solar INPE 2017
          </a>{" "}
          · Célula {ref.celula}, plano inclinado em Teresina. Média anual de{" "}
          {num(ref.whDia / 1000, 3)} kWh/m²·dia (varia de{" "}
          {num(solarMinWh / 1000, 3)} em jan a {num(solarPeakWh / 1000, 3)} em
          set).
        </p>
        <p>
          <a href="https://dadosabertos.aneel.gov.br/dataset/tarifas-distribuidoras-energia-eletrica">
            Tarifas Equatorial PI (REH ANEEL nº 3.621/2026)
          </a>{" "}
          de {date(ref.inicio)} a {date(ref.fim)}: B1 Residencial e B3
          Comercial convencional compartilham TE de {money(ref.te)}/MWh e TUSD de{" "}
          {money(ref.tusd)}/MWh (total puro R$ {num(defaultTariff, 5)}/kWh). Na{" "}
          <strong>Nova Tarifa Social (CadÚnico)</strong>, os primeiros 80
          kWh/mês têm 100% de desconto na energia e o excedente usa a tarifa
          Baixa Renda homologada (TE R$ {num(SOCIAL_TARIFFS.te, 5)} + TUSD R${" "}
          {num(SOCIAL_TARIFFS.tusd, 5)} = R${" "}
          {num(SOCIAL_TARIFFS.te + SOCIAL_TARIFFS.tusd, 5)}/kWh). O{" "}
          <a href="https://dadosabertos.aneel.gov.br/dataset/componentes-tarifarias">
            Fio B
          </a>{" "}
          equivale a R$ {num(defaultFioB, 5)}/kWh (escalonado em 60% em 2026 e
          75% em 2027 na GD II — Lei 14.300). Bandeiras ANEEL: Verde R$ 0,
          Amarela R$ 1,885, Vermelha P1 R$ 4,463 e P2 R$ 7,877 por 100 kWh.
        </p>
        <p>
          <strong>Tributos e COSIP Teresina:</strong> PIS/COFINS calculados
          &ldquo;por dentro&rdquo; com exclusão do ICMS da base (STF Tema 69;
          Lei 13.169/2015 isenta a energia compensada; padrão editável de 1,29%
          e 5,98% conforme faturas recentes da Equatorial PI). ICMS-PI de 22,5%
          &ldquo;por dentro&rdquo; (Lei Estadual nº 8.558/2024), com isenção
          residencial B1 até 50 kWh/mês e Tarifa Social até 80 kWh/mês (Decreto
          nº 24.249/2025; sem isenção em B3 Comercial) e regra padrão de isenção
          na energia compensada de mesma titularidade (decisão de mérito do
          TJ-PI em nov/2026), com opção de simular cobrança sobre TUSD
          compensada (Convênio ICMS 16/2015). COSIP de Teresina conforme Código
          Tributário Municipal (LC nº 4.974/2016, art. 310; LC nº 5.139/2017; LC
          nº 6.313/2025): 12% sobre o consumo ativo sem tributos, isenta de 0 a
          30 kWh e limitada a 2.400 kWh (B1/Social) ou 6.000 kWh (B3), somada
          por fora.
        </p>
      </div>
    </>
  );
}
