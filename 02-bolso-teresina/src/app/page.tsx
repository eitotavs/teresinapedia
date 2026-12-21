"use client";
import { useMemo, useState } from "react";
import {
  MapPin,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Minus,
} from "lucide-react";
import data from "../../public/data/gasolina.json";
import manifest from "../../public/data/manifest.json";
import { avg, changes, label, neighborhood, type Week } from "@/lib/model";
import {
  Intro,
  Active,
  Panel,
  Select,
  date,
  short,
  money,
  num,
  Modal,
  Copy,
  useQuery,
} from "@/components/shared";
import { Trend } from "@/components/Trend";
import { StationArt } from "@/components/StationArt";
import {
  aggregateGasolina,
  AnnualSummary,
  bucketsToPoints,
  DumbbellChart,
  PeriodBars,
  type Granularity,
} from "@/components/GasolinaCharts";

const weeks: Week[] = data;
const all = weeks.flatMap((w) => w.postos);
const unique = (values: string[]) =>
  Array.from(new Set(values)).sort((a, b) => a.localeCompare(b, "pt-BR"));
const areas = unique(all.map((p) => neighborhood(p.bairro)));
const brands = unique(all.map((p) => label(p.bandeira)));
const periods = weeks.map((w) => short(w.inicio) + " a " + date(w.fim));

const GRAN_LABELS: [Granularity, string][] = [
  ["semana", "Semana"],
  ["mes", "Mês"],
  ["tri", "Tri"],
  ["ano", "Ano"],
];

export default function Radar() {
  const { query, change } = useQuery();
  const [expanded, show] = useState(false);
  const [dumbbellMode, setDumbbellMode] = useState<"bandeira" | "bairro">(
    "bandeira",
  );
  const [selectedTri, setSelectedTri] = useState("2026-Q4");
  const [selectedMonth, setSelectedMonth] = useState("");

  const granParam = query.get("visao");
  const gran: Granularity =
    granParam === "mes" || granParam === "tri" || granParam === "ano"
      ? granParam
      : "semana";

  const area = areas.find((x) => x === query.get("bairro")) ?? "";
  const brand = brands.find((x) => x === query.get("bandeira")) ?? "";
  const compareRaw = query.get("comparar") ?? "";
  const compareOn = compareRaw !== "";
  const selected = weeks.findIndex((w) => w.inicio === query.get("semana"));
  const i = selected === -1 ? weeks.length - 1 : selected;

  const series = useMemo(
    () =>
      weeks.map((w) => ({
        ...w,
        postos: w.postos.filter(
          (p) =>
            (!area || neighborhood(p.bairro) === area) &&
            (!brand || label(p.bandeira) === brand),
        ),
      })),
    [area, brand],
  );

  // Série de comparação: cidade inteira ("cidade"), bairro ("b:Centro") ou bandeira ("f:Vibra")
  const compareSeries = useMemo(() => {
    if (!compareOn) return null;
    if (compareRaw.startsWith("b:")) {
      const target = compareRaw.slice(2);
      return {
        label: target,
        weeks: weeks.map((w) => ({
          ...w,
          postos: w.postos.filter((p) => neighborhood(p.bairro) === target),
        })),
      };
    }
    if (compareRaw.startsWith("f:")) {
      const target = compareRaw.slice(2);
      return {
        label: `Bandeira ${target}`,
        weeks: weeks.map((w) => ({
          ...w,
          postos: w.postos.filter((p) => label(p.bandeira) === target),
        })),
      };
    }
    return { label: "Média Teresina", weeks };
  }, [compareOn, compareRaw]);

  const monthBuckets = useMemo(
    () => aggregateGasolina(series, "mes"),
    [series],
  );
  const triBuckets = useMemo(
    () => aggregateGasolina(series, "tri"),
    [series],
  );
  const anoBuckets = useMemo(
    () => aggregateGasolina(series, "ano"),
    [series],
  );

  const compMonthBuckets = useMemo(
    () =>
      compareSeries ? aggregateGasolina(compareSeries.weeks, "mes") : null,
    [compareSeries],
  );

  const monthIdx = useMemo(() => {
    const found = monthBuckets.findIndex((b) => b.id === selectedMonth);
    return found === -1 ? Math.max(0, monthBuckets.length - 1) : found;
  }, [monthBuckets, selectedMonth]);

  const { postos } = series[i];
  const mean = avg(postos);
  const cityMean = avg(weeks[i].postos);
  const diff = changes(series[i], series[i - 1]);
  const comparisons = series
    .slice(1)
    .map((w, n) => ({ inicio: w.inicio, ...movement(w, series[n]) }));
  const paired = comparisons[i - 1];
  const place = postos.find((p) => p.cnpj === query.get("ficha"));
  const history = weeks.map((w) => ({
    ...w,
    postos: w.postos.filter((p) => p.cnpj === place?.cnpj),
  }));

  const filter = (k: string, v: string) => {
    change({ [k]: v, ficha: "" });
    show(false);
  };
  const select = (index: number) => filter("semana", weeks[index].inicio);

  const scope = [area || "Teresina", brand || "Todas as bandeiras"].join(" · ");
  const source = "ANP · Gasolina comum · " + periods[i] + " · " + scope;
  const csv = postos.map((p) => ({
    ...p,
    litros40: Number((p.preco * 40).toFixed(2)),
  }));

  // Comparação direta no período ativo (semana ou mês)
  const activeCompValue =
    compareSeries && gran === "semana"
      ? avg(compareSeries.weeks[i].postos)
      : compareSeries && gran === "mes"
        ? compMonthBuckets?.find((b) => b.id === monthBuckets[monthIdx]?.id)
            ?.mean ?? null
        : null;
  const activePrimaryValue =
    gran === "semana" ? mean : monthBuckets[monthIdx]?.mean ?? null;
  const activeDelta =
    activePrimaryValue !== null && activeCompValue !== null
      ? activePrimaryValue - activeCompValue
      : null;

  // Alerta de viés amostral para semanas com queda brusca de cobertura
  const lowCoverage = weeks[i].postos.length <= 15;
  const simpleWeekDiff =
    i > 0 && mean !== null && avg(series[i - 1].postos) !== null
      ? (mean - avg(series[i - 1].postos)!) * 100
      : null;
  const pairedMeanDiff =
    diff.length > 0
      ? diff.reduce((acc, r) => acc + r.centavos, 0) / diff.length
      : null;

  // Linhas CSV do primeiro Panel sempre começando por "inicio" (contrato tests/browser.mjs)
  const trendCsv = series.map((w) => ({
    inicio: w.inicio,
    fim: w.fim,
    postos: w.postos.length,
    media_R_por_litro: avg(w.postos),
    recorte: scope,
  }));

  const pairedTotal =
    paired && paired.comuns > 0 ? paired.comuns : 0;
  const altaPct = pairedTotal ? ((paired.alta ?? 0) * 100) / pairedTotal : 0;
  const quedaPct = pairedTotal ? ((paired.queda ?? 0) * 100) / pairedTotal : 0;
  const igualPct = pairedTotal ? ((paired.igual ?? 0) * 100) / pairedTotal : 0;

  return (
    <>
      <Intro
        title="Onde a gasolina está mais barata em Teresina?"
        source="ANP · Radar da Gasolina"
        href={manifest.gasolina.origem}
        art={<StationArt />}
      >
        A pesquisa semanal cobre uma amostra variável de postos. Confira a data
        de coleta antes de sair. Use os botões <strong>Semana / Mês / Tri / Ano</strong>{" "}
        para alternar a agregação (média por CNPJ único nos períodos maiores) e{" "}
        <strong>Comparar</strong> para colocar outro bairro, bandeira ou a média
        de Teresina lado a lado no gráfico.
      </Intro>
      <div className="filters">
        <Select
          title="Semana da pesquisa"
          value={periods[i]}
          options={[...periods].reverse()}
          set={(s) => select(periods.indexOf(s))}
        />
        <Select
          title="Bairro"
          all="Todos os bairros"
          options={areas}
          value={area}
          set={(v) => filter("bairro", v)}
        />
        <Select
          title="Bandeira"
          all="Todas as bandeiras"
          options={brands}
          value={brand}
          set={(v) => filter("bandeira", v)}
        />
      </div>
      <Active
        text={
          scope +
          " · " +
          postos.length +
          " de " +
          weeks[i].postos.length +
          " postos"
        }
      />
      <div className="columns radar">
        <div className="stack">
          <Panel
            title="Preço médio por litro"
            source={"ANP · Gasolina comum · " + scope + " · " + periods[i]}
            metric="serie"
            rows={trendCsv}
          >
            <div className="chart-controls-row" data-skip>
              <div
                className="seg-group"
                role="group"
                aria-label="Granularidade temporal"
              >
                {GRAN_LABELS.map(([id, title]) => (
                  <button
                    key={id}
                    type="button"
                    className="seg-btn"
                    aria-pressed={gran === id}
                    onClick={() =>
                      change({ visao: id === "semana" ? "" : id }, true)
                    }
                  >
                    {title}
                  </button>
                ))}
              </div>

              {(gran === "semana" || gran === "mes") && (
                <div className="compare-row">
                  <button
                    type="button"
                    className="compare-pill"
                    aria-pressed={compareOn}
                    onClick={() =>
                      change(
                        { comparar: compareOn ? "" : "cidade" },
                        true,
                      )
                    }
                  >
                    <i aria-hidden="true" />
                    Comparar
                  </button>
                  {compareOn && (
                    <select
                      aria-label="Série de comparação"
                      className="compare-select"
                      value={compareRaw}
                      onChange={(e) =>
                        change({ comparar: e.target.value }, true)
                      }
                    >
                      <option value="cidade">Média Teresina</option>
                      <optgroup label="Bandeiras">
                        {brands.map((b) => (
                          <option key={`f:${b}`} value={`f:${b}`}>
                            Bandeira {b}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Bairros">
                        {areas.map((a) => (
                          <option key={`b:${a}`} value={`b:${a}`}>
                            {a}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  )}
                </div>
              )}
            </div>

            {gran === "semana" && (
              <>
                <Trend
                  weeks={series}
                  index={i}
                  select={select}
                  primaryLabel={
                    area || brand
                      ? [area, brand].filter(Boolean).join(" · ")
                      : "Média do recorte"
                  }
                  showBand={postos.length >= 2}
                  comparison={
                    compareSeries
                      ? compareSeries.weeks.map((w) => avg(w.postos))
                      : undefined
                  }
                  comparisonLabel={compareSeries?.label}
                />
                {lowCoverage && (
                  <p className="compare-summary" style={{ marginTop: 8 }}>
                    <span>
                      <span className="sample-badge">
                        Amostra reduzida (n={weeks[i].postos.length})
                      </span>{" "}
                      A semana de {short(weeks[i].inicio)} teve menos postos
                      coletados.{" "}
                      {pairedMeanDiff !== null && simpleWeekDiff !== null && (
                        <>
                          Média simples:{" "}
                          <strong>
                            {simpleWeekDiff >= 0 ? "+" : ""}
                            {num(simpleWeekDiff, 1)}¢
                          </strong>{" "}
                          · nos {diff.length} CNPJs em comum:{" "}
                          <strong>
                            {pairedMeanDiff >= 0 ? "+" : ""}
                            {num(pairedMeanDiff, 1)}¢
                          </strong>
                          .
                        </>
                      )}
                    </span>
                  </p>
                )}
              </>
            )}

            {gran === "mes" && (
              <Trend
                points={bucketsToPoints(monthBuckets)}
                index={monthIdx}
                select={(idx) => setSelectedMonth(monthBuckets[idx]?.id ?? "")}
                primaryLabel="Média/CNPJ no mês"
                showBand
                comparison={
                  compMonthBuckets
                    ? monthBuckets.map(
                        (b) =>
                          compMonthBuckets.find((cb) => cb.id === b.id)?.mean ??
                          null,
                      )
                    : undefined
                }
                comparisonLabel={compareSeries?.label}
              />
            )}

            {gran === "tri" && (
              <PeriodBars
                buckets={triBuckets}
                selectedId={selectedTri}
                onSelect={setSelectedTri}
              />
            )}

            {gran === "ano" && <AnnualSummary bucket={anoBuckets[0]} />}

            {compareSeries && activeDelta !== null && (gran === "semana" || gran === "mes") && (
              <div className="compare-summary">
                <span>
                  Diferença para <strong>{compareSeries.label}</strong>{" "}
                  ({gran === "semana" ? short(weeks[i].inicio) : monthBuckets[monthIdx]?.label}):
                </span>
                <strong
                  style={{
                    color:
                      activeDelta > 0.004
                        ? "var(--chart-rose-ink)"
                        : activeDelta < -0.004
                          ? "var(--chart-emerald-ink)"
                          : "var(--ink)",
                  }}
                >
                  {activeDelta >= 0 ? "+" : ""}
                  {money(activeDelta)}/L · {activeDelta >= 0 ? "+" : ""}
                  {money(activeDelta * 40)} (40 L)
                </strong>
              </div>
            )}

            <div className="figures" style={{ marginTop: 18, marginBottom: 6 }}>
              <div>
                <strong>{mean === null ? "—" : money(mean)}</strong>
                <small>Média da semana</small>
              </div>
              <div>
                <strong style={{ color: "var(--chart-emerald-ink)" }}>
                  {postos.length ? money(postos[0].preco) : "—"}
                </strong>
                <small>Menor preço</small>
              </div>
              <div>
                <strong>
                  {postos.length ? money(postos[postos.length - 1].preco) : "—"}
                </strong>
                <small>Maior preço</small>
              </div>
            </div>
            <small>
              {gran === "semana"
                ? `Selecione um ponto para consultar a semana.${cityMean !== null && (area || brand) && !compareOn ? ` Média geral de Teresina na semana: ${money(cityMean)}.` : ""}`
                : "Mês e trimestre usam média por CNPJ único para evitar peso extra em postos coletados toda semana."}
            </small>
          </Panel>

          <Panel
            title="Dispersão por bandeira e bairro"
            source={"ANP · Gasolina comum · " + periods[i]}
            metric="preco"
            rows={weeks[i].postos.map((p) => ({
              bandeira: label(p.bandeira),
              bairro: neighborhood(p.bairro),
              posto: label(p.nome),
              preco: p.preco,
            }))}
          >
            <div className="chart-controls-row" style={{ marginTop: 4 }} data-skip>
              <div
                className="seg-group"
                role="group"
                aria-label="Agrupamento da dispersão"
              >
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={dumbbellMode === "bandeira"}
                  onClick={() => setDumbbellMode("bandeira")}
                >
                  Por bandeira
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={dumbbellMode === "bairro"}
                  onClick={() => setDumbbellMode("bairro")}
                >
                  Por bairro
                </button>
              </div>
            </div>
            <DumbbellChart
              stations={weeks[i].postos}
              mode={dumbbellMode}
              activeValue={dumbbellMode === "bandeira" ? brand : area}
              onSelect={(v) => filter(dumbbellMode, v)}
            />
          </Panel>

          <Panel
            title="Reajustes na mesma semana"
            source={source}
            metric="mudancas"
            rows={diff.map((p) => ({
              ...p,
              semana_anterior: weeks[i - 1].inicio,
            }))}
          >
            {diff.length ? (
              <>
                <p>
                  Dos {postos.length} postos desta semana,{" "}
                  <mark>{diff.length}</mark> também aparecem na pesquisa de{" "}
                  {short(weeks[i - 1].inicio)} a {short(weeks[i - 1].fim)}.
                </p>
                <div
                  className="stack-bar"
                  style={{ margin: "12px 0" }}
                  role="img"
                  aria-label={`${paired.alta} em alta, ${paired.igual} sem mudança e ${paired.queda} em queda`}
                >
                  {altaPct > 0 && (
                    <span
                      style={{
                        width: `${altaPct}%`,
                        background: "var(--chart-rose)",
                      }}
                    />
                  )}
                  {igualPct > 0 && (
                    <span
                      style={{
                        width: `${igualPct}%`,
                        background: "var(--ink-muted)",
                        opacity: 0.55,
                      }}
                    />
                  )}
                  {quedaPct > 0 && (
                    <span
                      style={{
                        width: `${quedaPct}%`,
                        background: "var(--chart-emerald)",
                      }}
                    />
                  )}
                </div>
                <div className="counts">
                  <span style={{ color: "var(--chart-rose-ink)" }}>
                    <TrendingUp />
                    {paired.alta} em alta
                  </span>
                  <span style={{ color: "var(--chart-emerald-ink)" }}>
                    <TrendingDown />
                    {paired.queda} em queda
                  </span>
                  <span>
                    <Minus />
                    {paired.igual} sem mudança
                  </span>
                </div>
                <p>
                  As coletas não mostram o momento exato do reajuste. Mudanças
                  na mesma semana não comprovam combinação de preços.
                </p>
              </>
            ) : (
              <p>
                {i === 0
                  ? "Primeira semana do histórico. Selecione outra semana para comparar."
                  : "Sem postos em comum com a semana anterior neste recorte."}
              </p>
            )}
          </Panel>

          <Panel
            title="Comparação entre semanas"
            source={
              "ANP · Gasolina comum · " +
              scope +
              " · " +
              periods[0] +
              " até " +
              periods.at(-1)
            }
            metric="mudancas"
            rows={comparisons}
          >
            <p>
              Quantos postos mudaram o preço na mesma direção em relação à
              semana anterior (apenas CNPJs em comum)?
            </p>
            <div className="movement">
              <span>Início</span>
              <span>Em comum</span>
              <span>Alta</span>
              <span>Queda</span>
              <span>Igual</span>
            </div>
            {comparisons.map((m, n) => {
              return (
                <button
                  className="movement"
                  key={m.inicio}
                  onClick={() => select(n + 1)}
                  aria-pressed={i === n + 1}
                >
                  <span>{short(m.inicio)}</span>
                  <span>{m.comuns}</span>
                  <span>{m.alta ?? "—"}</span>
                  <span>{m.queda ?? "—"}</span>
                  <span>{m.igual ?? "—"}</span>
                </button>
              );
            })}
          </Panel>
        </div>
        <div className="stack">
          <Panel
            title="Menores preços"
            metric="preco"
            source={source}
            rows={csv}
          >
            {postos.length ? (
              <>
                <div className="listhead">
                  <span>Posto e bairro</span>
                  <span>R$/litro</span>
                </div>
                {(expanded ? postos : postos.slice(0, 5)).map((p, n) => (
                  <button
                    key={p.cnpj}
                    className="station"
                    onClick={() => change({ ficha: p.cnpj })}
                  >
                    <span className="rank">
                      {String(n + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <b>{label(p.nome)}</b>
                      <small>
                        <MapPin />
                        {neighborhood(p.bairro)} · {label(p.bandeira)}
                      </small>
                    </span>
                    <strong>{money(p.preco)}</strong>
                    <ChevronRight />
                  </button>
                ))}
                {postos.length > 5 && (
                  <button
                    className="more"
                    data-skip
                    onClick={() => show(!expanded)}
                  >
                    {expanded
                      ? "Mostrar só os cinco primeiros"
                      : "Ver todos os " + postos.length + " postos"}
                  </button>
                )}
              </>
            ) : (
              <p>
                Nenhum posto pesquisado com esses filtros. Tente outra semana ou
                limpe o recorte.
              </p>
            )}
          </Panel>
          {mean !== null && (
            <Panel
              title="O que os dados mostram"
              metric="preco"
              source={source}
              rows={csv}
            >
              <p>
                Na amostra de{" "}
                <mark>
                  {postos.length} {postos.length === 1 ? "posto" : "postos"}
                </mark>
                , 40 litros pelo menor preço custariam{" "}
                <mark>{money(postos[0].preco * 40)}</mark>.{" "}
                {postos.length > 1 && (
                  <>
                    A diferença para o maior preço seria de{" "}
                    <mark>
                      {money(
                        (postos[postos.length - 1].preco - postos[0].preco) *
                          40,
                      )}
                    </mark>
                    .
                  </>
                )}
              </p>
            </Panel>
          )}
        </div>
      </div>
      {place && (
        <Modal
          title={label(place.nome)}
          close={() => change({ ficha: "" }, true)}
        >
          <p>
            {place.endereco} · {place.bairro ?? "Bairro não informado"}
            <br />
            Bandeira {place.bandeira ?? "não informada"} · CNPJ {place.cnpj}
          </p>
          <Panel
            title={money(place.preco) + " por litro"}
            metric="preco"
            source={"ANP · Gasolina comum · " + place.nome + " · " + place.cnpj}
            rows={history.flatMap((w) => w.postos)}
          >
            <p>
              Coleta em {date(place.coleta)}. Histórico deste CNPJ comparado à
              média geral de Teresina na amostra da ANP.
            </p>
            <Trend
              weeks={history}
              index={i}
              select={select}
              primaryLabel={label(place.nome)}
              comparison={weeks.map((w) => avg(w.postos))}
              comparisonLabel="Média Teresina"
            />
          </Panel>
          <Copy />
        </Modal>
      )}
    </>
  );
}

function movement(current: Week, previous: Week) {
  const paired = changes(current, previous);
  const comuns = paired.length;
  if (!comuns) return { comuns, alta: null, queda: null, igual: null };
  const alta = paired.filter((r) => r.centavos > 0).length;
  const queda = paired.filter((r) => r.centavos < 0).length;
  return { comuns, alta, queda, igual: comuns - alta - queda };
}
