import ref from "../../public/data/solar.json";
import {
  BANDEIRAS,
  CONSUMER_CLASSES,
  averageBreakdown,
  compare,
  estimateMonthlyBillNoSolar,
  resolveTariffs,
  resolveTaxes,
  type Scenario,
} from "@/lib/solar";
import { Panel, Modal, Copy, num, money, useQuery } from "./shared";
import {
  AlternativesChart,
  BillCompositionBar,
  PaybackCurveChart,
  SolarMonthlyChart,
} from "./SolarCharts";
import { SolarBillMirror } from "./SolarBillMirror";
import { SolarFinancing } from "./SolarFinancing";

const energy = (n: number) => num(n, 1) + " kWh";
const monthName = (m: string) => m.slice(5) + "/" + m.slice(2, 4);
const cents = (v: number) => Math.round(v * 100) / 100;

export function SolarResults({
  scenario: s,
  kwp,
  hasGd,
  apply,
  onEnableGd,
}: {
  scenario: Scenario;
  kwp: number;
  hasGd: boolean;
  apply: (value: number) => void;
  onEnableGd: () => void;
}) {
  const { query, change } = useQuery();
  const {
    current: c,
    suggestion: pick,
    alternatives,
    best,
    baseline,
  } = compare(ref, s, hasGd ? kwp : 0);

  const taxes = resolveTaxes(s);
  const tariffs = resolveTariffs(ref, s);
  const cls = CONSUMER_CLASSES[taxes.consumerClass];
  const bandeiraInfo = BANDEIRAS[taxes.bandeira];
  const placeName =
    taxes.consumerClass === "comercial"
      ? "Comércio (B3)"
      : taxes.consumerClass === "social"
        ? "Tarifa Social (CadÚnico)"
        : "Casa / Apto (B1)";

  const month = c.rows.find((r) => r.mes === query.get("ciclo"));

  const source = hasGd
    ? `Equatorial PI · ${cls.shortLabel} GD ${s.gd} · ${num(kwp, 3)} kWp · Bandeira ${bandeiraInfo.shortLabel} · dez/26 a nov/27`
    : `Equatorial PI · ${cls.shortLabel} (sem solar) · Bandeira ${bandeiraInfo.shortLabel} · dez/26 a nov/27`;

  // Modo "Só minha conta (Sem GD)"
  if (!hasGd) {
    const annualConsumption = baseline.rows.reduce(
      (acc, r) => acc + r.consumo,
      0,
    );
    const avgKwh = annualConsumption / 12;
    const avgMonthly = baseline.bill / 12;
    const effectiveKwh =
      annualConsumption > 0 ? baseline.bill / annualConsumption : tariffs.tarifa;
    const avgBreakdown = averageBreakdown(baseline.rows.map((r) => r.sem));
    const totalTaxesAnnual = baseline.rows.reduce(
      (acc, r) => acc + r.sem.tributos + r.sem.cosip,
      0,
    );
    const taxesSharePct =
      baseline.bill > 0 ? (totalTaxesAnnual / baseline.bill) * 100 : 0;

    // Impacto real de 1 split inverter 9.000-12.000 BTU ligado 8h/noite (~150 kWh/mês)
    const splitExtraReais = cents(
      estimateMonthlyBillNoSolar(ref, s, avgKwh + 150).total -
        estimateMonthlyBillNoSolar(ref, s, avgKwh).total,
    );

    return (
      <div className="stack results">
        <Panel
          title={`Para onde vai o dinheiro da sua conta (${placeName})`}
          source={source}
          metric="talao"
          rows={[
            {
              classe: cls.shortLabel,
              consumoAnualKwh: cents(annualConsumption),
              contaMediaMensal: cents(avgMonthly),
              contaAnual: baseline.bill,
              custoEfetivoKwh: Math.round(effectiveKwh * 10000) / 10000,
              tributosECosipAnual: cents(totalTaxesAnnual),
              tributosECosipPct: Math.round(taxesSharePct * 10) / 10,
              bandeira: bandeiraInfo.shortLabel,
              pisPct: taxes.pis,
              cofinsPct: taxes.cofins,
              icmsPct: taxes.icms,
            },
          ]}
        >
          <div className="figures" style={{ marginBottom: 12 }}>
            <div>
              <strong>{money(avgMonthly)}</strong>
              <small>Conta média por mês</small>
            </div>
            <div>
              <strong>R$ {num(effectiveKwh, 2)}</strong>
              <small>Preço real de cada kWh</small>
            </div>
            <div>
              <strong style={{ color: "var(--chart-rose-ink)" }}>
                {num(taxesSharePct, 1)}%
              </strong>
              <small>Impostos + ilum. pública</small>
            </div>
          </div>

          <BillCompositionBar breakdown={avgBreakdown} />

          <p style={{ marginTop: 12 }}>
            Gastando <mark>{num(avgKwh, 0)} kWh por mês</mark>, você paga cerca
            de <b>{money(baseline.bill)} por ano</b> na Equatorial — sendo{" "}
            <mark>{money(totalTaxesAnnual)}</mark> só de impostos (PIS, COFINS,
            ICMS) e iluminação pública da Prefeitura.
          </p>

          <div className="ac-tip-box">
            <strong>Quanto pesa o ar-condicionado em Teresina?</strong> 1 split
            inverter ligado 8h por noite (~150 kWh/mês) acrescenta cerca de{" "}
            <b>{money(splitExtraReais)}/mês</b> nesse talão.
          </div>

          {taxes.consumerClass === "comercial" ? (
            <small>
              No comércio (B3), o ICMS é cobrado desde o 1º kWh e a taxa de
              iluminação pública tem limite até 6.000 kWh/mês. Empresas no Lucro
              Real podem aproveitar crédito de PIS/COFINS da fatura.
            </small>
          ) : taxes.consumerClass === "social" ? (
            <small>
              Na Nova Tarifa Social (CadÚnico), os primeiros 80 kWh/mês têm 100%
              de desconto na energia e isenção de ICMS no Piauí (Decreto
              24.249/2025). Acima de 80 kWh você paga só o que passar, na tarifa
              reduzida; acima de 30 kWh entra a iluminação pública.
            </small>
          ) : (
            <small>
              Em casa ou apartamento (B1), quem gasta até 50 kWh/mês não paga
              ICMS no Piauí (e até 80 kWh na Tarifa Social). Até 30 kWh também
              não paga iluminação pública.
            </small>
          )}
        </Panel>

        <SolarBillMirror
          refData={ref}
          scenario={s}
          rows={baseline.rows}
          hasGd={false}
          source={source}
        />

        <section className="sheet solar-gd-cta">
          <h2>Quer ver quanto essa conta cai com energia solar?</h2>
          <p>
            Simule o mesmo gasto ({num(avgKwh, 0)} kWh/mês) com placas solares —
            já mantendo todas as taxas, bandeira e iluminação pública que você
            escolheu.
          </p>
          <button type="button" className="more" onClick={onEnableGd}>
            Ver quanto economizo com energia solar →
          </button>
        </section>
      </div>
    );
  }

  const rows = c.rows.map((r) => ({
    mes: r.mes,
    classe: cls.shortLabel,
    kwp,
    gd: s.gd,
    minimoKwh: s.floor,
    bandeira: bandeiraInfo.shortLabel,
    consumo: r.consumo,
    geracao: cents(r.geracao),
    direto: cents(r.direto),
    rede: cents(r.rede),
    injetado: cents(r.injetado),
    compensadoNoMes: cents(r.compensadoNoMes),
    usado: cents(r.usado),
    novo: cents(r.novo),
    saldo: cents(r.saldo),
    fioPercentual: r.fioPercentual,
    teSemSolar: cents(r.sem.te),
    tusdSemSolar: cents(r.sem.tusd),
    bandeiraSemSolar: cents(r.sem.bandeira),
    pisSemSolar: cents(r.sem.pis),
    cofinsSemSolar: cents(r.sem.cofins),
    icmsSemSolar: cents(r.sem.icms),
    cosipSemSolar: cents(r.sem.cosip),
    semSolar: r.semSolar,
    teComSolar: cents(r.com.te),
    tusdComSolar: cents(r.com.tusd),
    fioReais: cents(r.fioReais),
    complementoReais: cents(r.complementoReais),
    bandeiraComSolar: cents(r.com.bandeira),
    pisComSolar: cents(r.com.pis),
    cofinsComSolar: cents(r.com.cofins),
    icmsComSolar: cents(r.com.icms),
    cosipComSolar: cents(r.com.cosip),
    extras: cents(r.extras),
    comSolar: r.comSolar,
    economia: r.economia,
  }));

  const options = alternatives.map((v) => ({
    kwp: v.kwp,
    investimento: v.investment,
    economia: v.savings,
    retornoAnos: v.years,
    saldoFinal: v.balance,
  }));

  const savingsPct =
    baseline.bill > 0 ? (c.savings / baseline.bill) * 100 : 0;

  return (
    <div className="stack results">
      <Panel
        title="Quanto você economiza com solar"
        source={source}
        metric="solar"
        rows={[
          {
            classe: cls.shortLabel,
            kwp,
            investimento: c.investment,
            economia: c.savings,
            economiaPct: Math.round(savingsPct * 10) / 10,
            retornoAnos: c.years,
            saldoFinal: c.balance,
            tarifaPura: tariffs.tarifa,
            bandeira: bandeiraInfo.shortLabel,
            pisPct: taxes.pis,
            cofinsPct: taxes.cofins,
            icmsPct: taxes.icms,
            icmsGdModo: taxes.icmsGdMode,
            cosipModo: taxes.cosipMode,
            desempenho: s.performance,
            autoconsumo: s.selfUse,
            custoKwp: s.cost,
            minimoKwh: s.floor,
            geracaoAnual: c.annual,
            contaAnual: c.bill,
            semSistema: baseline.bill,
          },
        ]}
      >
        <div className="figures solar" style={{ marginBottom: 12 }}>
          <div>
            <strong style={{ color: "var(--chart-emerald-ink)" }}>
              {money(c.savings)}
            </strong>
            <small>
              Economia real em 1 ano ({num(savingsPct, 1)}% a menos)
            </small>
          </div>
          <div>
            <strong>
              {c.years === null ? "—" : num(c.years, 1) + " anos"}
            </strong>
            <small>Em quanto tempo se paga</small>
          </div>
        </div>

        <SolarMonthlyChart
          rows={c.rows}
          onSelectMonth={(mes) => change({ ciclo: mes })}
        />

        <p style={{ marginTop: 12 }}>
          Um sistema de <mark>{num(kwp, 2)} kWp</mark> gera cerca de{" "}
          {energy(c.annual)} no ano e custa por volta de{" "}
          <b>{money(c.investment)}</b> instalado.
        </p>
        <p>
          Na média do ano, o seu talão cai de{" "}
          <b>{money(baseline.bill / 12)}</b> para{" "}
          <mark>{money(c.bill / 12)} por mês</mark> — já somando Fio B,
          impostos (PIS, COFINS, ICMS) e iluminação pública.{" "}
          {s.opening > 0 &&
            "Os créditos antigos que você informou foram descontados nos dois lados para não exagerar a economia."}
        </p>
        <small>
          Simulação já com impostos e taxas de Teresina. Não inclui limpeza das
          placas ou aumentos futuros na conta de luz.
        </small>
      </Panel>

      <SolarBillMirror
        refData={ref}
        scenario={s}
        rows={c.rows}
        hasGd={true}
        source={source}
      />

      <Panel
        title="Quando o investimento volta pro bolso"
        source={source}
        metric="solar"
        rows={[
          {
            investimento: c.investment,
            economiaAnual: c.savings,
            retornoAnos: c.years,
          },
        ]}
      >
        <PaybackCurveChart
          investment={c.investment}
          savings={c.savings}
          years={c.years}
        />
      </Panel>

      {c.savings > 0 && (
        <SolarFinancing
          investment={c.investment}
          annualSavings={c.savings}
          source={source}
        />
      )}

      <Panel
        title="Qual tamanho de sistema compensa mais?"
        metric="solar"
        source={source}
        rows={options}
      >
        <AlternativesChart
          alternatives={alternatives}
          currentKwp={kwp}
          suggestedKwp={pick?.kwp}
          onPick={apply}
        />
        {pick ? (
          <>
            <p>
              Vale pedir orçamento perto de{" "}
              <mark>{num(pick.kwp, 2)} kWp</mark>: é o menor tamanho que já
              entrega quase o máximo de economia do grupo ({money(best)}/ano),
              sem gastar à toa em placas sobrando.
            </p>
            <p>
              Nessa faixa, o investimento fica em torno de{" "}
              <b>{money(pick.investment)}</b> com economia real de{" "}
              <b>{money(pick.savings)} por ano</b> (ainda sobram{" "}
              {energy(pick.balance)} em créditos guardados).
            </p>
            {kwp > pick.kwp && c.investment > pick.investment && (
              <p>
                Comparado ao tamanho atual, você gasta{" "}
                <b>{money(c.investment - pick.investment)} a menos</b> na
                instalação, com diferença de apenas{" "}
                {money(Math.abs(c.savings - pick.savings))} no 1º ano.
              </p>
            )}
            {pick.kwp !== kwp && (
              <button
                data-skip
                className="more"
                onClick={() => apply(pick.kwp)}
              >
                Testar {num(pick.kwp, 2)} kWp
              </button>
            )}
          </>
        ) : (
          <p>
            Com esse consumo, o valor mínimo da ligação (ou o desconto da Tarifa
            Social) já cobre quase toda a conta e o sistema solar não traz
            economia no 1º ano.
          </p>
        )}
        <small>
          Referência para comparar orçamentos. Sempre confirme o telhado e o
          projeto com um instalador qualificado.
        </small>
      </Panel>

      <Panel
        title="Sua conta mês a mês"
        metric="credits"
        source={source}
        rows={rows}
      >
        <p>
          Toque em qualquer mês para ver o talão completo daquele ciclo, com
          impostos e sobra de créditos.
        </p>
        <div className="bill-line">
          <span>Mês</span>
          <span>Sem solar</span>
          <span>Com solar</span>
          <span>Sobra (kWh)</span>
        </div>
        {c.rows.map((r) => (
          <button
            key={r.mes}
            className="bill-line"
            onClick={() => change({ ciclo: r.mes })}
          >
            <span>{monthName(r.mes)}</span>
            <span>{money(r.semSolar)}</span>
            <span>{money(r.comSolar)}</span>
            <span>{num(r.saldo, 1)}</span>
          </button>
        ))}
        <p>
          {s.gd === "I"
            ? "Regra antiga (até jan/2023): sem cobrança de Fio B sobre a energia gerada."
            : "Regra atual: cobrança de 60% do Fio B em dez/2026 e 75% em 2027."}{" "}
          {taxes.consumerClass === "social"
            ? "Na Tarifa Social, até 80 kWh/mês são isentos de cobrança de energia."
            : `Taxa mínima do padrão: ${s.floor} kWh (${money(s.floor * tariffs.tarifa)} antes dos impostos).`}
        </p>
        <small>
          Créditos que sobram ({energy(c.balance)} ao final do ano) ficam
          guardados por até 5 anos para abater contas futuras.
        </small>
      </Panel>

      {month && (
        <Modal
          title={"Detalhe do talão — " + monthName(month.mes)}
          close={() => change({ ciclo: "" }, true)}
        >
          <Panel
            title={`${money(month.comSolar)} com solar (sem solar: ${money(month.semSolar)})`}
            metric="credits"
            source={source + " · " + month.mes}
            rows={rows.filter((r) => r.mes === month.mes)}
          >
            <dl className="ledger">
              {Object.entries({
                "Consumo no mês": energy(month.consumo),
                "Energia gerada pelas placas": energy(month.geracao),
                "Usado na hora do sol": energy(month.direto),
                "Puxado da rede Equatorial": energy(month.rede),
                "Enviado pra rede (sobra do dia)": energy(month.injetado),
                "Abatido pela geração do mês": energy(month.compensadoNoMes),
                "Créditos usados / guardados": `${energy(month.usado)} / ${energy(month.novo)}`,
                "Total de créditos guardados": energy(month.saldo),
                "Energia consumida (TE)": `${money(month.com.te)} (sem: ${money(month.sem.te)})`,
                "Postes e fios (TUSD)": `${money(month.com.tusd)} (sem: ${money(month.sem.tusd)})`,
                ["Taxa da rede solar · Fio B (" + month.fioPercentual + "%)"]:
                  money(month.com.fioB),
                "Taxa mínima do padrão": money(month.com.complemento),
                [`Bandeira ${bandeiraInfo.shortLabel}`]: `${money(month.com.bandeira)} (sem: ${money(month.sem.bandeira)})`,
                [`PIS (${num(taxes.pis, 2)}%)`]: `${money(month.com.pis)} (sem: ${money(month.sem.pis)})`,
                [`COFINS (${num(taxes.cofins, 2)}%)`]: `${money(month.com.cofins)} (sem: ${money(month.sem.cofins)})`,
                [`ICMS Piauí (${month.com.isentoIcms ? "isento" : num(taxes.icms, 1) + "%"})`]: `${money(month.com.icms)} (sem: ${money(month.sem.icms)})`,
                "Iluminação pública (COSIP)": `${money(month.com.cosip)} (sem: ${money(month.sem.cosip)})`,
                "Outros valores fixos": money(month.com.extras),
                "TOTAL COM SOLAR": money(month.comSolar),
                "Economia nesse mês": money(month.economia),
              }).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Copy />
        </Modal>
      )}
    </div>
  );
}
