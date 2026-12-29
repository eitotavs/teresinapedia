"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Search, SlidersHorizontal } from "lucide-react";
import type { ApagoesDataset, TeresinaGeoDataset } from "@/lib/types";
import {
  filterConjuntos,
  findConjuntoByFicha,
  fmtBRL,
  fmtDateBR,
  fmtHours,
  fmtInt,
  fmtNum,
  fmtYmBR,
  pluralize,
  summarizeConjuntos,
  type EscopoConjunto,
} from "@/lib/model";
import type { Row } from "@/lib/export";
import {
  ActiveFilterBar,
  CopyLinkButton,
  Drawer,
  PageIntro,
  Panel,
  StressBanner,
  SummaryCard,
  useQuery,
} from "./shared";
import { EnergiaArt } from "./InfraArts";
import {
  ApagaoClimaChart,
  ApagoesHeatmap,
  ConjuntoCompensacaoGuide,
  ConjuntoMiniMensal,
  ConjuntosBarChart,
  HistoricoAnualChart,
} from "./ApagoesCharts";
import { ApagoesMap } from "./ApagoesMap";
import { MetricIcon } from "./ui/MetricIcons";

const ANEEL_PORTAL_URL =
  "https://dadosabertos.aneel.gov.br/dataset/indicadores-coletivos-de-continuidade-dec-e-fec";

export function ApagoesClient({
  data,
  geo,
}: {
  data: ApagoesDataset;
  geo: TeresinaGeoDataset;
}) {
  const { query, change, clear } = useQuery();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const r = data.resumo;
  const cc = data.clima_cruzamento;

  const anoParam = Number(query.get("ano"));
  const ano = data.anos_disponiveis.includes(anoParam)
    ? anoParam
    : r.ano_completo_mais_recente;

  const escopoRaw = query.get("escopo");
  const escopo: EscopoConjunto =
    escopoRaw === "exclusivo_teresina" ||
    escopoRaw === "compartilhado" ||
    escopoRaw === "todos"
      ? escopoRaw
      : "todos";

  const busca = query.get("busca") ?? "";
  const somenteViolacao = query.get("violacao") === "1";
  const fichaId = query.get("ficha") ?? "";
  const abaClima: "chuva" | "temp" =
    query.get("aba") === "calor" ? "temp" : "chuva";
  const stress = query.get("stress") === "1";

  const filtered = filterConjuntos(data, {
    ano,
    escopo,
    busca,
    somenteViolacao,
    stress,
  });
  const stats = summarizeConjuntos(filtered);
  const selectedConjunto = findConjuntoByFicha(data, fichaId, ano, stress);
  const selectedSerie = selectedConjunto
    ? selectedConjunto.serie_anual.find((s) => s.ano === ano) ??
      selectedConjunto.serie_anual[selectedConjunto.serie_anual.length - 1]
    : null;

  const historicoSeries =
    escopo === "exclusivo_teresina"
      ? data.serie_anual_exclusivos
      : data.serie_anual_todos;

  const hasFilters =
    ano !== r.ano_completo_mais_recente ||
    escopo !== "todos" ||
    Boolean(busca) ||
    somenteViolacao;

  const escopoLabel =
    escopo === "exclusivo_teresina"
      ? "Exclusivos de Teresina"
      : escopo === "compartilhado"
        ? "Compartilhados (borda/rural)"
        : "Todos os conjuntos ligados a Teresina";

  const recorteTexto = [
    `Ano ${ano}${stats.mesesApurados < 12 && stats.mesesApurados > 0 ? ` (${stats.mesesApurados} meses)` : ""}`,
    escopoLabel,
    somenteViolacao ? "Somente acima do limite ANEEL" : null,
    busca ? `Busca: "${busca}"` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // CSV rows para exportações
  const rankingCsv: Row[] = filtered.map(({ conjunto, serie }) => ({
    ide_conjunto: conjunto.id,
    conjunto: conjunto.nome,
    escopo: conjunto.escopo,
    municipios: conjunto.municipios.join(" / "),
    ano: serie.ano,
    meses_apurados: serie.meses_apurados,
    dec_horas: serie.dec,
    limite_dec_horas: serie.limite_dec,
    violou_dec: serie.violou_dec ? "Sim" : "Não",
    fec_vezes: serie.fec,
    limite_fec_vezes: serie.limite_fec,
    consumidores_medio: serie.ucs_media,
    compensacao_rs: serie.compensacao_rs,
    compensacao_ucs: serie.compensacao_ucs,
  }));

  const climaCsv: Row[] = cc.sazonalidade.map((m) => ({
    mes: m.mes,
    mes_label: m.label,
    estacao: m.is_chuvoso ? "Chuvoso" : m.is_bro_bro ? "B-R-O Bró" : "Transição",
    dec_medio_exclusivos_h: m.dec_medio_exclusivos,
    fec_medio_exclusivos: m.fec_medio_exclusivos,
    dec_medio_todos_h: m.dec_medio_todos,
    temp_max_media_c: m.temp_max_media,
    chuva_media_mm: m.chuva_media_mm,
    umid_media_pct: m.umid_media,
  }));

  const historicoCsv: Row[] = historicoSeries.map((s) => ({
    ano: s.ano,
    meses_apurados: s.meses_apurados,
    conjuntos_ativos: s.conjuntos_ativos,
    ucs_total: s.ucs_total,
    dec_medio_h: s.dec_medio,
    limite_dec_medio_h: s.limite_dec_medio,
    fec_medio: s.fec_medio,
    limite_fec_medio: s.limite_fec_medio,
    conjuntos_acima_limite_dec: s.conjuntos_acima_limite_dec,
    compensacao_rs: s.compensacao_rs,
  }));

  const piorRecorte = filtered[0] ?? null;

  return (
    <div className="pb-4">
      {stress && (
        <StressBanner onDisable={() => change({ stress: null })} />
      )}

      <PageIntro
        editionLabel="Especial #03 · Luz e Linha / Energia Elétrica (ANEEL)"
        title="Onde a luz cai mais em Teresina — e quanto tempo ficamos no escuro?"
        subtitle="Indicadores oficiais de duração (DEC) e frequência (FEC) dos apagões, limites regulatórios e compensações pagas pela Equatorial Piauí nos conjuntos elétricos vinculados a Teresina."
        sourceLabel="Dados oficiais ANEEL + Open-Meteo"
        sourceHref={ANEEL_PORTAL_URL}
        updatedLabel={`${fmtDateBR(data.aneel_data_geracao)} (série até ${fmtYmBR(r.ultimo_mes_apurado)})`}
        art={<EnergiaArt />}
        methodology={
          <>
            <p>
              <strong>DEC (Duração Equivalente)</strong> mede quantas horas, em
              média, cada consumidor ficou sem energia no período (interrupções
              acima de 3 minutos). <strong>FEC (Frequência)</strong> mede quantas
              vezes a luz faltou.
            </p>
            <p>
              Os conjuntos elétricos da ANEEL são vinculados a subestações e
              filtrados pela tabela oficial <strong>IndQual Município</strong>{" "}
              (código IBGE <code>2211001</code>). Em 2024 a ANEEL reconfigurou
              parte dos conjuntos da Equatorial Piauí (ciclo 2024–2028), por isso
              separamos os 10 conjuntos exclusivos de Teresina dos 4 conjuntos
              compartilhados com municípios vizinhos.
            </p>
            <p>
              Clique em qualquer conjunto para abrir a ficha detalhada com série
              mensal, compensações efetivamente pagas e o{" "}
              <strong>Guia de Compensação na Fatura (REN 1000/2021)</strong>.
            </p>
          </>
        }
      />

      {/* Toggle de filtros no mobile para o mapa abrir já na 1ª tela */}
      <div className="mb-2.5 flex items-center justify-between gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="btn-ghost text-xs"
          aria-expanded={mobileFiltersOpen}
        >
          <SlidersHorizontal className="size-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
          <span>{mobileFiltersOpen ? "Ocultar filtros" : `Filtros (${ano})`}</span>
        </button>
        <CopyLinkButton label="Link" />
      </div>

      {/* Filtros sincronizados na URL */}
      <section
        aria-label="Filtros do Mapa dos Apagões"
        className={`${mobileFiltersOpen ? "grid" : "hidden"} mb-3 grid-cols-1 gap-3 sm:grid-cols-2 md:grid lg:grid-cols-4`}
      >
        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Ano de apuração</span>
          <select
            className="field-select"
            aria-label="Ano de apuração"
            value={String(ano)}
            onChange={(e) => change({ ano: e.target.value })}
          >
            {[...data.anos_disponiveis].reverse().map((y) => {
              const s = data.serie_anual_todos.find((x) => x.ano === y);
              const label =
                s && !s.completo ? `${y} (parcial · ${s.meses_apurados} meses)` : String(y);
              return (
                <option key={y} value={String(y)}>
                  {label}
                </option>
              );
            })}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Abrangência dos conjuntos</span>
          <select
            className="field-select"
            aria-label="Abrangência dos conjuntos"
            value={escopo}
            onChange={(e) =>
              change({
                escopo: e.target.value === "todos" ? null : e.target.value,
              })
            }
          >
            <option value="todos">Todos ligados a Teresina (14 ativos)</option>
            <option value="exclusivo_teresina">
              Somente exclusivos de Teresina (10 ativos)
            </option>
            <option value="compartilhado">
              Compartilhados com municípios vizinhos (4)
            </option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Buscar conjunto ou região</span>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              enterKeyHint="search"
              className="field-input field-input-search"
              placeholder="Ex.: Poty, Jockey, Sul…"
              value={busca}
              onChange={(e) => change({ busca: e.target.value || null }, true)}
            />
          </div>
        </label>

        <div className="flex min-w-0 flex-col justify-end gap-1.5">
          <span className="text-xs font-semibold text-[var(--ink-secondary)]">
            Status regulatório
          </span>
          <button
            type="button"
            aria-pressed={somenteViolacao}
            onClick={() =>
              change({ violacao: somenteViolacao ? null : "1" })
            }
            className={`min-h-[42px] rounded-[10px] border px-3 text-left text-xs font-semibold transition-colors ${
              somenteViolacao
                ? "border-[var(--rose-border)] bg-[var(--rose-bg)] text-[var(--rose-ink)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--glass-highlight)] backdrop-blur-md"
            }`}
          >
            {somenteViolacao
              ? "Mostrando só acima do limite ANEEL"
              : "Filtrar só quem estourou o limite"}
          </button>
        </div>
      </section>

      <div className="hidden md:block">
        <ActiveFilterBar
          summary={recorteTexto}
          hasFilters={hasFilters}
          onClear={() => clear(stress ? ["stress"] : [])}
        />
      </div>

      {/* Painel 1: Mapa Interativo + Ranking de Conjuntos Elétricos — abre logo na primeira dobra */}
      <Panel
        title={`Mapa dos apagões em Teresina (${ano}) — onde a luz cai mais?`}
        subtitle="Polos dos conjuntos ANEEL sobre a malha de Teresina + ranking por horas sem luz (DEC). Clique em qualquer polo ou linha para abrir a ficha e o Guia de Compensação."
        source={`ANEEL Dados Abertos · Equatorial Piauí (${ano})`}
        metric="dec_fec"
        rows={rankingCsv}
        exportSlug={`teresina-apagoes-conjuntos-${ano}`}
        headerRight={
          <span className="badge badge-rose">
            {stats.violouDec}/{stats.count} acima do teto
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.12fr_1fr]">
          <ApagoesMap
            geo={geo}
            items={filtered}
            selectedId={selectedConjunto?.id ?? null}
            onSelect={(id) => change({ ficha: id })}
          />
          <ConjuntosBarChart
            items={filtered}
            selectedId={selectedConjunto?.id ?? null}
            onSelect={(id) => change({ ficha: id })}
            compact
          />
        </div>
      </Panel>

      {/* 4 KPIs visuais coloridos do recorte */}
      <section
        aria-label="Indicadores principais do recorte"
        className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="kpi-card border-t-2" style={{ borderTopColor: "var(--accent)" }}>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>DEC médio ({ano})</span>
            <MetricIcon name="clock" className="size-4 text-[var(--accent-ink)]" />
          </div>
          <div className="kpi-num mt-2 text-[var(--accent-ink)]">
            {fmtHours(stats.decMedio)}
          </div>
          <p className="mt-1 font-mono-num text-[11px] text-[var(--ink-muted)]">
            Teto: {fmtHours(stats.limiteDecMedio, 1)} · FEC{" "}
            {fmtNum(stats.fecMedio, 2)}x
          </p>
        </div>

        <div
          className="kpi-card border-t-2"
          style={{
            borderTopColor:
              stats.violouDec > 0 ? "var(--rose)" : "var(--emerald)",
          }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Acima do teto ANEEL</span>
            <MetricIcon
              name="alert"
              className={`size-4 ${
                stats.violouDec > 0
                  ? "text-[var(--rose-ink)]"
                  : "text-[var(--emerald)]"
              }`}
            />
          </div>
          <div
            className="kpi-num mt-2"
            style={{
              color:
                stats.violouDec > 0 ? "var(--rose-ink)" : "var(--emerald)",
            }}
          >
            {stats.violouDec} / {stats.count}
          </div>
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
            {pluralize(stats.totalUcs, "consumidor", "consumidores")}
          </p>
        </div>

        <div className="kpi-card border-t-2" style={{ borderTopColor: "var(--amber)" }}>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Pior conjunto no recorte</span>
            <MetricIcon name="bolt" className="size-4 text-[var(--amber-ink)]" />
          </div>
          <div
            className="kpi-num mt-2 truncate text-[var(--amber-ink)]"
            title={piorRecorte ? piorRecorte.conjunto.nome : undefined}
          >
            {piorRecorte ? fmtHours(piorRecorte.serie.dec) : "—"}
          </div>
          <p className="mt-1 truncate text-[11px] text-[var(--ink-muted)]">
            {piorRecorte ? piorRecorte.conjunto.nome : "Sem registros no filtro"}
          </p>
        </div>

        <div className="kpi-card border-t-2" style={{ borderTopColor: "var(--emerald)" }}>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Compensações ({ano})</span>
            <MetricIcon name="shield" className="size-4 text-[var(--emerald)]" />
          </div>
          <div className="kpi-num mt-2 text-[var(--emerald)]">
            {stats.compensacaoRs !== null
              ? fmtBRL(stats.compensacaoRs, true)
              : "N/D"}
          </div>
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
            {stats.compensacaoUcs !== null
              ? `${fmtInt(stats.compensacaoUcs)} créditos-mês`
              : "Série inicia em 2024"}
          </p>
        </div>
      </section>

      {/* Painel 2: Heatmap Sazonal Mês × Conjunto */}
      <Panel
        title={`Calendário de apagões mês a mês em ${ano} (Heatmap por conjunto)`}
        subtitle="Cada célula mostra quantas horas de falta de luz (DEC) cada conjunto teve naquele mês — vermelho e âmbar destacam os picos de chuva e calor."
        source={`ANEEL Dados Abertos · DEC mensal por conjunto (${ano})`}
        metric="dec_fec"
        rows={rankingCsv}
        exportSlug={`teresina-apagoes-heatmap-${ano}`}
      >
        <ApagoesHeatmap
          items={filtered}
          selectedId={selectedConjunto?.id ?? null}
          onSelect={(id) => change({ ficha: id })}
        />
      </Panel>

      {/* Painel 2: Extra #03a — Apagão × Clima */}
      <Panel
        title="Apagão × Clima: a luz cai mais no B-R-O Bró ou na temporada de chuvas?"
        subtitle={`Média mensal real de DEC nos conjuntos exclusivos de Teresina (${cc.periodo_base_anos[0]}–${cc.periodo_base_anos[1]}) cruzada com chuva e temperatura máxima (Open-Meteo).`}
        source="ANEEL Dados Abertos (DEC mensal) + Open-Meteo (Teresina)"
        metric="apagao_calor"
        rows={climaCsv}
        exportSlug="teresina-apagao-x-clima"
      >
        <ApagaoClimaChart
          clima={cc}
          overlay={abaClima}
          onOverlayChange={(next) =>
            change({ aba: next === "temp" ? "calor" : null }, true)
          }
        />
      </Panel>

      {/* Painel 3: Evolução Histórica 2020–2026 */}
      <Panel
        title="A rede melhorou desde 2020? Evolução anual do DEC e das compensações"
        subtitle={`Média ponderada por consumidores (${escopoLabel}) frente ao teto regulatório anual da ANEEL.`}
        source="ANEEL Dados Abertos · Série 2020–2026 (Equatorial Piauí)"
        metric="compensacao_aneel"
        rows={historicoCsv}
        exportSlug="teresina-apagoes-evolucao-anual"
      >
        <HistoricoAnualChart
          series={historicoSeries}
          selectedYear={ano}
          onSelectYear={(y) => change({ ano: String(y) })}
        />
      </Panel>

      {/* Resumo editorial no final (padrão da Rede Teresinapédia) */}
      <SummaryCard
        exportName="teresina-resumo-apagoes-aneel"
        sourceCredit={`ANEEL Dados Abertos (geração ${fmtDateBR(data.aneel_data_geracao)}) · Equatorial Piauí`}
      >
        <p>
          Em <span className="hl-mark">{r.ano_completo_mais_recente}</span>{" "}
          (último ano fechado), o teresinense nos{" "}
          <span className="hl-mark">
            {r.conjuntos_ativos_exclusivos} conjuntos exclusivos da capital
          </span>{" "}
          ficou em média{" "}
          <span className="hl-mark">{fmtHours(r.dec_exclusivos_completo)}</span>{" "}
          sem luz (limite médio de{" "}
          {fmtHours(r.limite_dec_exclusivos_completo, 1)}), uma queda forte em
          relação ao pico de 26,88 h em 2021.
        </p>
        <p>
          Ainda assim,{" "}
          <span className="hl-mark">
            {r.conjuntos_acima_limite_dec_completo} dos{" "}
            {r.conjuntos_ativos_total} conjuntos
          </span>{" "}
          que atendem Teresina estouraram o teto da ANEEL em{" "}
          {r.ano_completo_mais_recente}: nos urbanos exclusivos,{" "}
          <span className="hl-mark">
            {r.pior_conjunto_exclusivo.nome} ({fmtHours(r.pior_conjunto_exclusivo.dec)})
          </span>{" "}
          teve quase o dobro de horas no escuro de{" "}
          <span className="hl-mark">
            {r.melhor_conjunto_exclusivo.nome} ({fmtHours(r.melhor_conjunto_exclusivo.dec)})
          </span>
          ; na borda norte/rural,{" "}
          <span className="hl-mark">
            {r.pior_conjunto_geral.nome} atingiu{" "}
            {fmtHours(r.pior_conjunto_geral.dec)}
          </span>{" "}
          (mais que o dobro do teto de {fmtHours(r.pior_conjunto_geral.limite_dec, 1)}).
        </p>
        <p>
          Entre {r.compensacao_serie_ano_inicio} e {fmtYmBR(r.ultimo_mes_apurado)},
          a Equatorial Piauí pagou{" "}
          <span className="hl-mark">
            {fmtBRL(r.compensacao_acumulada_todos_rs, true)}
          </span>{" "}
          em compensações por violação de continuidade nos conjuntos de Teresina
          — e os apagões atingem o pico no{" "}
          <span className="hl-mark">
            período chuvoso ({fmtHours(cc.dec_medio_mensal_chuvoso_jan_abr)}/mês,
            máximo em {cc.pior_mes.label})
          </span>
          , com segunda alta no B-R-O Bró (
          {fmtHours(cc.dec_medio_mensal_bro_bro_set_dez)}/mês).
        </p>
      </SummaryCard>

      {/* Chamada natural para o módulo 3.2 */}
      <section className="panel-card">
        <div className="panel-inner flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="font-mono-num text-xs text-[var(--accent-ink)]">
              Próxima parte do Especial #03
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-[var(--ink)]">
              Cadê o ônibus — e em quais bairros esperar no ponto significa fritar no sol?
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Veja o mapa dos 123 bairros de Teresina cruzando paradas do
              OpenStreetMap, entorno do IBGE 2022 e calor de superfície Landsat 9.
            </p>
          </div>
          <Link href="/onibus" prefetch={false} className="btn-primary">
            <span>Explorar Ônibus &amp; Calor</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Drawer de Ficha Detalhada do Conjunto (?ficha=...) */}
      {selectedConjunto && selectedSerie && (
        <Drawer
          title={selectedConjunto.nome}
          subtitle={`Código ANEEL ${selectedConjunto.id} · ${selectedConjunto.regiao_referencia}`}
          close={() => change({ ficha: null })}
          headerActions={<CopyLinkButton label="Link" />}
        >
          <div className="space-y-5">
            {selectedConjunto.isStressSynthetic && (
              <div
                className="rounded-xl border px-3 py-2 text-xs"
                style={{
                  borderColor: "var(--amber-border)",
                  backgroundColor: "var(--amber-bg)",
                  color: "var(--amber-ink)",
                }}
              >
                Registro sintético de teste de interface (<code>?stress=1</code>).
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`badge ${
                  selectedSerie.violou_dec
                    ? "badge-rose"
                    : selectedSerie.limite_dec === null
                      ? ""
                      : "badge-emerald"
                }`}
              >
                {selectedSerie.violou_dec
                  ? "DEC acima do limite ANEEL"
                  : selectedSerie.limite_dec === null
                    ? "Sem limite cadastrado"
                    : "DEC dentro do limite ANEEL"}
              </span>
              <span className="badge">
                {selectedConjunto.escopo === "exclusivo_teresina"
                  ? "Exclusivo de Teresina"
                  : `Compartilhado: ${selectedConjunto.municipios.join(", ")}`}
              </span>
              <span className="badge font-mono-num">
                Ano {selectedSerie.ano}
                {!selectedSerie.completo
                  ? ` (${selectedSerie.meses_apurados}m)`
                  : ""}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  DEC apurado / Limite
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[var(--ink)]">
                  {fmtHours(selectedSerie.dec)}
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  Limite:{" "}
                  {selectedSerie.limite_dec !== null
                    ? fmtHours(selectedSerie.limite_dec, 1)
                    : "—"}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  FEC apurado / Limite
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[var(--ink)]">
                  {fmtNum(selectedSerie.fec, 2)}x
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  Limite:{" "}
                  {selectedSerie.limite_fec !== null
                    ? `${fmtNum(selectedSerie.limite_fec, 1)}x`
                    : "—"}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  Unidades consumidoras
                </div>
                <div className="mt-1 font-display text-lg font-bold text-[var(--ink)]">
                  {fmtInt(selectedSerie.ucs_media)}
                </div>
                <div className="text-xs text-[var(--ink-secondary)]">
                  {pluralize(
                    selectedSerie.ucs_media,
                    "unidade consumidora",
                    "unidades consumidoras",
                    false,
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  Compensação paga ({selectedSerie.ano})
                </div>
                <div className="mt-1 font-display text-lg font-bold text-[var(--ink)]">
                  {selectedSerie.compensacao_rs !== null
                    ? fmtBRL(selectedSerie.compensacao_rs, true)
                    : "N/D"}
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {selectedSerie.compensacao_ucs !== null
                    ? `${fmtInt(selectedSerie.compensacao_ucs)} faturas-mês`
                    : "Série inicia em 2024"}
                </div>
              </div>
            </div>

            {/* Composição das interrupções */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Perfil das horas sem energia em {selectedSerie.ano}
              </h3>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-[var(--ink-muted)]">Não programada</div>
                  <div className="font-mono-num font-bold text-[var(--ink)]">
                    {fmtHours(selectedSerie.dec_nao_programada)}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--ink-muted)]">Programada</div>
                  <div className="font-mono-num font-bold text-[var(--ink)]">
                    {fmtHours(selectedSerie.dec_programada)}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--ink-muted)]">Dia crítico</div>
                  <div className="font-mono-num font-bold text-[var(--ink)]">
                    {fmtHours(selectedSerie.dec_dia_critico)}
                  </div>
                </div>
              </div>
            </div>

            {/* Série mensal do conjunto */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  DEC mês a mês em {selectedSerie.ano}
                </h3>
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  {pluralize(selectedSerie.meses_apurados, "mês", "meses")}
                </span>
              </div>
              <ConjuntoMiniMensal mensal={selectedSerie.mensal} />
            </div>

            {/* Histórico do conjunto */}
            {selectedConjunto.serie_anual.length > 1 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Histórico oficial (ID {selectedConjunto.id})
                </h3>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-left font-mono-num text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                        <th className="py-1.5 pr-2">Ano</th>
                        <th className="py-1.5 pr-2">DEC</th>
                        <th className="py-1.5 pr-2">Limite</th>
                        <th className="py-1.5 pr-2">FEC</th>
                        <th className="py-1.5 text-right">Comp.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedConjunto.serie_anual.map((s) => (
                        <tr
                          key={s.ano}
                          className="border-b border-[var(--border)] last:border-none"
                        >
                          <td className="py-1.5 pr-2 font-semibold text-[var(--ink)]">
                            {s.ano}
                            {!s.completo ? ` (${s.meses_apurados}m)` : ""}
                          </td>
                          <td
                            className={`py-1.5 pr-2 font-semibold ${
                              s.violou_dec
                                ? "text-[var(--rose-ink)]"
                                : "text-[var(--ink)]"
                            }`}
                          >
                            {fmtHours(s.dec)}
                          </td>
                          <td className="py-1.5 pr-2 text-[var(--ink-secondary)]">
                            {s.limite_dec !== null ? fmtHours(s.limite_dec, 1) : "—"}
                          </td>
                          <td className="py-1.5 pr-2 text-[var(--ink-secondary)]">
                            {fmtNum(s.fec, 2)}x
                          </td>
                          <td className="py-1.5 text-right text-[var(--ink-secondary)]">
                            {s.compensacao_rs !== null
                              ? fmtBRL(s.compensacao_rs, true)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Extra #03b — Guia Informativo de Compensação ANEEL */}
            <ConjuntoCompensacaoGuide
              conjuntoNome={selectedConjunto.nome}
              dec={selectedSerie.dec}
              limiteDec={selectedSerie.limite_dec}
              violouDec={selectedSerie.violou_dec}
              compRs={selectedSerie.compensacao_rs}
              compUcs={selectedSerie.compensacao_ucs}
              ano={selectedSerie.ano}
            />

            <a
              href={ANEEL_PORTAL_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-ghost w-full justify-center"
            >
              <span>Ver base oficial na ANEEL</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </Drawer>
      )}
    </div>
  );
}
