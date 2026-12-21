import ref from "../../public/data/solar.json";
import { compare, type Scenario } from "@/lib/solar";
import { Panel, Modal, Copy, num, money, useQuery } from "./shared";
import {
  AlternativesChart,
  PaybackCurveChart,
  SolarMonthlyChart,
} from "./SolarCharts";

const energy = (n: number) => num(n, 1) + " kWh";
const monthName = (m: string) => m.slice(5) + "/" + m.slice(2, 4);

export function SolarResults({
  scenario: s,
  kwp,
  apply,
}: {
  scenario: Scenario;
  kwp: number;
  apply: (value: number) => void;
}) {
  const { query, change } = useQuery();
  const {
    current: c,
    suggestion: pick,
    alternatives,
    best,
    baseline,
  } = compare(ref, s, kwp);
  const month = c.rows.find((r) => r.mes === query.get("ciclo"));
  const source =
    "Projeção · INPE e ANEEL · B1 GD " +
    s.gd +
    " · " +
    num(kwp, 3) +
    " kWp · dez/26 a nov/27";
  const rows = c.rows.map((r) => ({
    ...r,
    kwp,
    gd: s.gd,
    minimoKwh: s.floor,
    tarifa: s.price,
    custoKwp: s.cost,
    desempenho: s.performance,
    autoconsumo: s.selfUse,
  }));
  const options = alternatives.map((v) => ({
    kwp: v.kwp,
    investimento: v.investment,
    economia: v.savings,
    retornoAnos: v.years,
    saldoFinal: v.balance,
  }));

  return (
    <div className="stack results">
      <Panel
        title="O que os dados mostram"
        source={source}
        metric="solar"
        rows={[
          {
            kwp,
            investimento: c.investment,
            economia: c.savings,
            retornoAnos: c.years,
            saldoFinal: c.balance,
            tarifa: s.price,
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
            <small>Economia em 12 meses</small>
          </div>
          <div>
            <strong>
              {c.years === null ? "—" : num(c.years, 1) + " anos"}
            </strong>
            <small>Retorno simples</small>
          </div>
        </div>

        <SolarMonthlyChart
          rows={c.rows}
          onSelectMonth={(mes) => change({ ciclo: mes })}
        />

        <p style={{ marginTop: 12 }}>
          Com <mark>{num(kwp, 3)} kWp</mark>, a geração estimada é de{" "}
          {energy(c.annual)} em 12 meses. O investimento seria de{" "}
          {money(c.investment)}.
        </p>
        <p>
          A conta média mensal passaria de <b>{money(baseline.bill / 12)}</b>{" "}
          para <mark>{money(c.bill / 12)}</mark>.{" "}
          {s.opening > 0 &&
            "Para isolar o ganho do sistema, a comparação anual permite usar o saldo anterior também no cenário sem nova geração."}
        </p>
        <small>
          Estimativa sem impostos, bandeiras tarifárias, demanda de injeção,
          financiamento ou manutenção. O retorno repete a economia do primeiro
          ano. Reajustes, mudanças futuras do Fio B e condições do telhado
          alteram o resultado.
        </small>
      </Panel>

      <Panel
        title="Retorno simples acumulado"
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

      <Panel
        title="Qual potência vale comparar?"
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
              Compare uma proposta de <mark>{num(pick.kwp, 2)} kWp</mark>.
              Testamos de 60% a 100% da potência automática, até 75 kWp. Essa é
              a menor opção que alcança pelo menos 95% da maior economia anual
              desse grupo ({money(best)}).
            </p>
            <p>
              Nessa opção, o investimento estimado é de {money(pick.investment)}{" "}
              e a economia de {money(pick.savings)} em 12 meses. Sobram{" "}
              {energy(pick.balance)} em créditos, sem valor em dinheiro no
              cálculo.
            </p>
            {kwp > pick.kwp && c.investment > pick.investment && (
              <p>
                Em relação à potência informada, essa opção reduz o custo
                inicial em {money(c.investment - pick.investment)}. A diferença
                de economia no primeiro ano é de{" "}
                {money(Math.abs(c.savings - pick.savings))}.
              </p>
            )}
            {pick.kwp !== kwp && (
              <button
                data-skip
                className="more"
                onClick={() => apply(pick.kwp)}
              >
                Simular {num(pick.kwp, 3)} kWp
              </button>
            )}
          </>
        ) : (
          <p>
            Nenhuma das potências testadas reduziu o custo anual. Confira se o
            piso de disponibilidade ou os créditos anteriores já cobrem seu
            consumo antes de investir.
          </p>
        )}
        <small>
          Critério de comparação da Teresinapédia. O CSV mostra todas as
          alternativas. Confirme a viabilidade com um profissional.
        </small>
      </Panel>

      <Panel
        title="Conta mês a mês"
        metric="credits"
        source={source}
        rows={rows}
      >
        <p>
          Abra um mês para conferir o cálculo. As duas colunas consideram os
          créditos anteriores informados.
        </p>
        <div className="bill-line">
          <span>Mês</span>
          <span>Sem solar</span>
          <span>Com solar</span>
          <span>Saldo (kWh)</span>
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
            ? "GD I sem cobrança de Fio B sobre a compensação nesta projeção."
            : "GD II com 60% do Fio B em dezembro de 2026 e 75% em 2027."}{" "}
          O piso mensal equivale a {s.floor} kWh ({money(s.floor * s.price)}).
        </p>
        <small>
          O saldo final de {energy(c.balance)} fica disponível para ciclos
          futuros, sujeito a vencimento.
        </small>
      </Panel>

      {month && (
        <Modal
          title={"Conta de " + monthName(month.mes)}
          close={() => change({ ciclo: "" }, true)}
        >
          <Panel
            title={money(month.comSolar) + " com solar"}
            metric="credits"
            source={source + " · " + month.mes}
            rows={rows.filter((r) => r.mes === month.mes)}
          >
            <dl className="ledger">
              {Object.entries({
                "Consumo da casa": energy(month.consumo),
                "Geração estimada": energy(month.geracao),
                "Uso direto": energy(month.direto),
                "Energia da rede": energy(month.rede),
                "Injeção na rede": energy(month.injetado),
                "Compensação no ciclo": energy(month.compensadoNoMes),
                "Saldo inicial": energy(month.saldoInicial),
                "Créditos vencidos": energy(month.expirado),
                "Créditos usados": energy(month.usado),
                "Créditos novos": energy(month.novo),
                "Saldo final": energy(month.saldo),
                "Energia líquida": money(month.energiaReais),
                ["Fio B (" + month.fioPercentual + "%)"]: money(month.fioReais),
                "Complemento até o piso": money(month.complementoReais),
                "Valores fixos": money(month.extras),
                "Conta projetada": money(month.comSolar),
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
