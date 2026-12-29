"use client";
import { useState } from "react";
import flights from "../../../public/data/voos.json";
import manifest from "../../../public/data/manifest.json";
import {
  Intro,
  Active,
  Panel,
  Select,
  num,
  useQuery,
} from "@/components/shared";
import { PlaneLanding, PlaneTakeoff } from "lucide-react";
import { VoosArt } from "@/components/VoosArt";
import { stats, type Flight } from "@/lib/model";
import {
  AirlineBreakdown,
  DelayHistogram,
  RouteRadialMap,
  ScheduleHeatmap,
} from "@/components/VoosCharts";

const companies: Record<string, string> = {
  GLO: "Gol",
  TAM: "LATAM",
  AZU: "Azul",
};
const routes: Record<string, string> = {
  SBGR: "Guarulhos",
  SBKP: "Campinas",
  SBGL: "Galeão",
  SBBR: "Brasília",
  SBFZ: "Fortaleza",
  SBRF: "Recife",
  SBCF: "Confins",
  SBSP: "Congonhas",
  SBAR: "Aracaju",
};
const months = Object.keys(manifest.voos.cobertura.porMes);
const names = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");
const monthName = (m: string) =>
  names[Number(m.slice(5)) - 1] + "/" + m.slice(2, 4);
const range = monthName(months[0]) + " a " + monthName(months.at(-1)!);
const pct = (v: number | null) => (v === null ? "—" : num(v * 100, 1) + "%");
const sources = manifest.voos;
const airport = (code: string) =>
  routes[code] ? routes[code] + " · " + code : code;

export default function Voos() {
  const { query, change } = useQuery();
  const [tableTab, setTableTab] = useState(0);
  const incoming = query.get("sentido") === "chegada";
  const direction = incoming ? "Chegada" : "Partida";
  const label = incoming ? "chegadas" : "partidas";
  const movement = flights.filter((f) => f.sentido === direction);
  const month = months.find((m) => query.get("mes") === m);
  const filters = [
    {
      key: "empresa",
      title: "Companhia",
      all: "Todas as companhias",
      name: (f: Flight) => companies[f.empresa] ?? f.empresa,
    },
    {
      key: incoming ? "origem" : "destino",
      title: incoming ? "Origem" : "Destino",
      all: incoming ? "Todas as origens" : "Todos os destinos",
      name: (f: Flight) => airport(incoming ? f.origem : f.destino),
    },
    {
      key: "horario",
      title: direction + " prevista",
      all: "Todos os horários",
      name: (f: Flight) => f.prevista.slice(11, 13) + "h",
    },
  ].map((d) => {
    const options = [...new Set(movement.map(d.name))].sort();
    return {
      ...d,
      options,
      value: options.find((v) => v === query.get(d.key)) ?? "",
    };
  });
  const filtered = movement.filter((f) =>
    filters.every((d) => !d.value || d.name(f) === d.value),
  );
  const rows = filtered.filter((f) => !month || f.prevista.startsWith(month));
  const monthly = months.map((m) => ({
    mes: m,
    sentido: direction,
    ...stats(filtered.filter((f) => f.prevista.startsWith(m))),
  }));
  const s = stats(rows);
  const context = [
    direction + "s",
    ...filters.map((d) => d.value || d.all),
  ].join(" · ");
  const scope = (month ? monthName(month) : range) + " · " + context;
  const source = "ANAC VRA · SBTE · " + scope;
  const missing = sources.cobertura.semPrevisaoNosDozeArquivos[direction];

  function switchTo(value: string) {
    if (value !== direction)
      change({
        sentido: value === "Chegada" ? "chegada" : "",
        origem: "",
        destino: "",
        empresa: "",
        horario: "",
      });
  }

  const activeFilter = filters[Math.min(tableTab, filters.length - 1)];
  const groupedActive = activeFilter.options
    .map((v) => ({
      grupo: v,
      sentido: direction,
      periodo: month ?? range,
      ...stats(rows.filter((f) => activeFilter.name(f) === v)),
    }))
    .filter((g) => g.previstos);

  const companyFilter = filters[0];
  const airportFilter = filters[1];
  const hourFilter = filters[2];

  return (
    <>
      <Intro
        title={
          incoming
            ? "Meu voo chega no horário em Teresina?"
            : "Meu voo sai no horário em Teresina?"
        }
        source={"ANAC · VRA · " + range}
        href={sources.origem}
        art={<VoosArt />}
      >
        No Petrônio Portella (SBTE), o mês e a hora são os previstos para a{" "}
        {direction.toLowerCase()} em horário de Brasília. A hora vai de 00 a 59
        minutos. Na linha N, {missing} registros sem previsão de{" "}
        {direction.toLowerCase()} ficaram de fora dos 12 arquivos mensais.
        Incluímos também chegadas no primeiro mês com partida no mês anterior.
        Antecipações contam como pontuais. Clique nos gráficos (mês, rota,
        companhia ou hora) para filtrar o recorte.
      </Intro>
      <div className="flight-controls">
        <div className="directions" role="group" aria-label="Sentido do voo">
          <button aria-pressed={!incoming} onClick={() => switchTo("Partida")}>
            <PlaneTakeoff />
            Partidas
          </button>
          <button aria-pressed={incoming} onClick={() => switchTo("Chegada")}>
            <PlaneLanding />
            Chegadas
          </button>
        </div>
        <Select
          title="Mês previsto"
          value={month ? monthName(month) : ""}
          all="Todos os meses"
          options={months.map(monthName)}
          set={(v) =>
            change({ mes: months.find((m) => monthName(m) === v) ?? "" })
          }
        />
        {filters.map(({ key, ...d }) => (
          <Select key={key} {...d} set={(v) => change({ [key]: v })} />
        ))}
      </div>
      <Active text={scope} />
      <div className="columns">
        <Panel
          title="O que os dados mostram"
          source={source}
          metric="voos"
          rows={rows}
        >
          {!rows.length ? (
            <p>
              Nenhum voo previsto neste recorte. Selecione outro mês ou limpe os
              filtros.
            </p>
          ) : (
            <>
              <p>
                Em {s.avaliados} {label} avaliáveis,{" "}
                <mark>{s.atrasos + s.cancelados}</mark> tiveram atraso superior
                a 30 minutos ou foram canceladas.
              </p>
              <div className="risk">
                <strong
                  style={{
                    color:
                      s.risco !== null && s.risco >= 0.14
                        ? "var(--chart-rose-ink)"
                        : s.risco !== null && s.risco >= 0.08
                          ? "var(--chart-amber-ink)"
                          : "var(--chart-emerald-ink)",
                  }}
                >
                  {pct(s.risco)}
                </strong>{" "}
                risco histórico
              </div>
              <div
                className="stack-bar"
                style={{ margin: "6px 0 14px" }}
                role="img"
                aria-label={`${s.pontuais} pontuais, ${Math.max(0, s.medidos - s.pontuais - s.atrasos)} entre 15 e 30 minutos e ${s.atrasos + s.cancelados} acima de 30 minutos ou cancelados`}
              >
                <span
                  style={{
                    width: `${s.avaliados ? (s.pontuais * 100) / s.avaliados : 0}%`,
                    background: "var(--chart-emerald)",
                  }}
                />
                <span
                  style={{
                    width: `${s.avaliados ? (Math.max(0, s.medidos - s.pontuais - s.atrasos) * 100) / s.avaliados : 0}%`,
                    background: "var(--chart-amber)",
                  }}
                />
                <span
                  style={{
                    width: `${s.avaliados ? ((s.atrasos + s.cancelados) * 100) / s.avaliados : 0}%`,
                    background: "var(--chart-rose)",
                  }}
                />
              </div>
              <div className="figures" style={{ marginTop: 14, marginBottom: 14 }}>
                <div>
                  <strong style={{ color: "var(--chart-emerald-ink)" }}>
                    {pct(s.medidos ? s.pontuais / s.medidos : null)}
                  </strong>
                  <small>
                    Pontuais · {s.pontuais}/{s.medidos}
                  </small>
                </div>
                <div>
                  <strong style={{ color: "var(--chart-rose-ink)" }}>
                    {pct(s.medidos ? s.atrasos / s.medidos : null)}
                  </strong>
                  <small>
                    Mais de 30 min · {s.atrasos}/{s.medidos}
                  </small>
                </div>
                <div>
                  <strong style={{ color: "var(--chart-rose-ink)" }}>
                    {pct(s.cancelados / s.previstos)}
                  </strong>
                  <small>
                    Canceladas · {s.cancelados}/{s.previstos}
                  </small>
                </div>
              </div>
              <small>
                Até 15 minutos de atraso contam como pontuais. Houve{" "}
                {s.medidos - s.pontuais - s.atrasos} {label} com atraso acima de
                15 e até 30 minutos.{" "}
                {s.previstos > s.avaliados && (
                  <>
                    Sem classificação para o risco em{" "}
                    {s.previstos - s.avaliados} casos.
                  </>
                )}
              </small>
              <p>
                O histórico não prevê um voo específico. Em amostras pequenas,
                um único caso pode mudar bastante o percentual.
              </p>
            </>
          )}
        </Panel>
        <Panel
          title="Risco por mês"
          metric="voos"
          source={"ANAC VRA · SBTE · " + range + " · " + context}
          rows={monthly}
        >
          <div className="chart-legend" style={{ marginTop: 4 }}>
            <span className="chart-legend-item">
              <span className="swatch-box" style={{ background: "var(--chart-emerald)" }} />
              ≤15 min
            </span>
            <span className="chart-legend-item">
              <span className="swatch-box" style={{ background: "var(--chart-amber)" }} />
              16–30 min
            </span>
            <span className="chart-legend-item">
              <span className="swatch-box" style={{ background: "var(--chart-rose)" }} />
              &gt;30 min / cancel.
            </span>
          </div>
          {monthly.map((g) => {
            const denom = Math.max(1, g.avaliados);
            const mid = Math.max(0, g.medidos - g.pontuais - g.atrasos);
            const bad = g.atrasos + g.cancelados;
            return (
              <button
                className="monthbar"
                key={g.mes}
                aria-pressed={g.mes === month}
                onClick={() => change({ mes: month === g.mes ? "" : g.mes })}
              >
                <span>{monthName(g.mes)}</span>
                <span className="monthbar-track" aria-hidden="true">
                  <span
                    style={{
                      width: `${g.avaliados ? (g.pontuais * 100) / denom : 0}%`,
                      background: "var(--chart-emerald)",
                    }}
                  />
                  <span
                    style={{
                      width: `${g.avaliados ? (mid * 100) / denom : 0}%`,
                      background: "var(--chart-amber)",
                    }}
                  />
                  <span
                    style={{
                      width: `${g.avaliados ? (bad * 100) / denom : 0}%`,
                      background: "var(--chart-rose)",
                    }}
                  />
                </span>
                <span>
                  {pct(g.risco)} ({g.avaliados})
                </span>
              </button>
            );
          })}
          <small>
            Selecione um mês para filtrar. À direita: risco histórico (% &gt;30
            min + cancelados) e total avaliável.
          </small>
        </Panel>
      </div>

      <div className="voos-grid-2">
        <Panel
          title="Dia da semana × hora prevista"
          source={source}
          metric="voos"
          rows={rows}
        >
          <ScheduleHeatmap
            flights={rows}
            activeHour={hourFilter.value}
            onSelectHour={(h) => change({ horario: h })}
          />
        </Panel>

        <Panel
          title="Rotas diretas em Teresina (SBTE)"
          source={source}
          metric="voos"
          rows={rows}
        >
          <RouteRadialMap
            flights={rows}
            incoming={incoming}
            activeAirport={airportFilter.value}
            onSelectAirport={(val) => change({ [airportFilter.key]: val })}
          />
        </Panel>

        <Panel
          title="Distribuição dos atrasos"
          source={source}
          metric="voos"
          rows={rows}
        >
          <DelayHistogram flights={rows} />
        </Panel>

        <Panel
          title="Pontualidade por companhia"
          source={source}
          metric="voos"
          rows={rows}
        >
          <AirlineBreakdown
            flights={rows}
            activeCompany={companyFilter.value}
            onSelectCompany={(val) => change({ empresa: val })}
          />
        </Panel>
      </div>

      <div className="stack mt-5">
        <Panel
          title={`Detalhamento por ${activeFilter.title.toLowerCase()}`}
          source={source}
          metric="voos"
          rows={groupedActive}
        >
          <div className="chart-controls-row" style={{ marginTop: 4 }} data-skip>
            <div
              className="seg-group"
              role="group"
              aria-label="Dimensão da tabela"
            >
              {filters.map((f, idx) => (
                <button
                  key={f.key}
                  type="button"
                  className="seg-btn"
                  aria-pressed={tableTab === idx}
                  onClick={() => setTableTab(idx)}
                >
                  {f.title}
                </button>
              ))}
            </div>
          </div>
          {groupedActive.length ? (
            <>
              <div className="flight labels">
                <span>Grupo</span>
                <span>Previstos</span>
                <span>Pontuais</span>
                <span>&gt;30 min</span>
                <span>Cancel.</span>
                <span>Risco (n)</span>
              </div>
              {groupedActive.map((g) => (
                <button
                  className="flight"
                  key={g.grupo}
                  aria-pressed={activeFilter.value === g.grupo}
                  onClick={() =>
                    change({ [activeFilter.key]: activeFilter.value === g.grupo ? "" : g.grupo })
                  }
                >
                  <b>
                    {g.grupo}{" "}
                    {g.avaliados < 30 && (
                      <span className="sample-badge">baixa</span>
                    )}
                  </b>
                  <span>{g.previstos}</span>
                  <span>{g.pontuais}</span>
                  <span>{g.atrasos}</span>
                  <span>{g.cancelados}</span>
                  <span>
                    {pct(g.risco)} ({g.avaliados})
                  </span>
                </button>
              ))}
            </>
          ) : (
            <p>Sem voos neste recorte.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
