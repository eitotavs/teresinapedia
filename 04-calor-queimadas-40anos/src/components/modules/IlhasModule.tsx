"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ChevronRight,
  Flame,
  Info,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  ThermometerSun,
} from "lucide-react";
import type {
  BairroCalor,
  IlhasCalorDataset,
  MapBiomasDataset,
  TeresinaGeoDataset,
} from "@/lib/types";
import {
  applyIlhasStress,
  compareBairros,
  filterBairros,
  type CalorMetricKey,
} from "@/lib/model";
import {
  formatDec,
  formatPct,
  formatSigned,
  formatTemp,
  plural,
} from "@/lib/format";
import { useQueryState } from "@/lib/useQueryState";
import { CalorArt } from "@/components/ui/AmbienteArts";
import {
  ActiveFilterBar,
  CopyLinkButton,
  DataPanel,
  DetailModal,
  InsightsSummary,
  PageIntro,
  StressBanner,
} from "@/components/ui/SharedPrimitives";
import { CalorArvoresScatter } from "@/components/viz/CalorArvoresScatter";
import { HeatChoropleth } from "@/components/viz/HeatChoropleth";
import { WrappedAmbientalCard } from "@/components/viz/WrappedAmbientalCard";

const METRIC_OPTIONS: Array<{ key: CalorMetricKey; label: string; short: string }> = [
  { key: "indice_forno", label: "Índice de Forno (calor + falta de sombra)", short: "Índice de Forno" },
  {
    key: "temp_superficie_c",
    label: "Calor no chão e telhados (°C)",
    short: "Calor no chão (°C)",
  },
  {
    key: "temp_superficie_p90_c",
    label: "Pontos mais quentes do bairro (°C)",
    short: "Pontos mais quentes",
  },
  { key: "deficit_sombra", label: "Falta de árvores nas ruas (%)", short: "Falta de árvores" },
  {
    key: "risco_duplo_60plus",
    label: "Risco para idosos 60+ (calor × idade)",
    short: "Risco 60+",
  },
];

const ZONAS = ["Todas", "Centro", "Norte", "Sul", "Leste", "Sudeste"] as const;

function formatMetricCell(metric: CalorMetricKey, b: BairroCalor): string {
  const val = b[metric];
  if (val === null || val === undefined) return "Sem medição";
  if (metric === "temp_superficie_c" || metric === "temp_superficie_p90_c") {
    return formatTemp(val);
  }
  if (metric === "deficit_sombra") return formatPct(val, 1);
  return `${formatDec(val, 1)}`;
}

export function IlhasModule({
  dataset,
  geo,
  mapbiomas,
}: {
  dataset: IlhasCalorDataset;
  geo: TeresinaGeoDataset;
  mapbiomas: MapBiomasDataset;
}) {
  const { query, setParams, clearParams } = useQueryState();
  const [showAll, setShowAll] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const stressActive = query.get("stress") === "1";
  const activeData = useMemo(
    () => (stressActive ? applyIlhasStress(dataset) : dataset),
    [dataset, stressActive],
  );

  const zona = ZONAS.includes((query.get("zona") ?? "Todas") as (typeof ZONAS)[number])
    ? (query.get("zona") ?? "Todas")
    : "Todas";
  const metricParam = query.get("metrica") as CalorMetricKey | null;
  const metricKey: CalorMetricKey = METRIC_OPTIONS.some((m) => m.key === metricParam)
    ? (metricParam as CalorMetricKey)
    : "indice_forno";
  const busca = query.get("busca") ?? "";
  const fichaId = query.get("ficha");

  const defaultA = activeData.resumo.mais_critico_forno.id;
  const defaultB = activeData.resumo.mais_ameno_elegivel.id;
  const idA = query.get("a") ?? defaultA;
  const idB = query.get("b") ?? defaultB;

  const metricInfo =
    METRIC_OPTIONS.find((m) => m.key === metricKey) ?? METRIC_OPTIONS[0];

  const filtered = useMemo(
    () =>
      filterBairros(activeData.bairros, {
        zona,
        busca,
        metric: metricKey,
        incluirInelegiveis: true,
      }),
    [activeData.bairros, zona, busca, metricKey],
  );

  const visibleList = showAll ? filtered : filtered.slice(0, 14);

  const bairroA =
    activeData.bairros.find((b) => b.id === idA) ??
    activeData.bairros.find((b) => b.id === defaultA) ??
    activeData.bairros[0];
  const bairroB =
    activeData.bairros.find((b) => b.id === idB) ??
    activeData.bairros.find((b) => b.id === defaultB) ??
    activeData.bairros[1];

  const comparison = useMemo(
    () => compareBairros(bairroA, bairroB),
    [bairroA, bairroB],
  );

  const fichaBairro = fichaId
    ? activeData.bairros.find((b) => b.id === fichaId) ?? null
    : null;

  const hasFilters =
    zona !== "Todas" ||
    metricKey !== "indice_forno" ||
    Boolean(busca) ||
    idA !== defaultA ||
    idB !== defaultB;

  const activeSummary = [
    zona === "Todas" ? "Todas as 5 zonas" : `Zona ${zona}`,
    metricInfo.short,
    busca ? `Busca: "${busca}"` : null,
    `${plural(filtered.length, "bairro", "bairros")}`,
  ]
    .filter(Boolean)
    .join(" · ");

  const rankingCsvRows = useMemo(
    () =>
      filtered.map((b) => ({
        id_ibge: b.id,
        bairro: b.nome,
        zona: b.zona,
        elegivel: b.elegivel,
        rank_forno: b.rank_forno ?? "",
        indice_forno: b.indice_forno ?? "",
        faixa_forno: b.faixa_forno,
        temp_superficie_c: b.temp_superficie_c ?? "",
        pico_p90_c: b.temp_superficie_p90_c ?? "",
        delta_ilha_calor_c: b.delta_ilha_calor_c ?? "",
        arborizacao_pct: b.arborizacao_pct ?? "",
        arborizacao_5plus_pct: b.arborizacao_5plus_pct ?? "",
        deficit_sombra: b.deficit_sombra ?? "",
        pct_idosos_60plus: b.pct_idosos_60plus ?? "",
        risco_duplo_60plus: b.risco_duplo_60plus ?? "",
        populacao: b.populacao,
        domicilios: b.domicilios,
        motivo_inelegivel: b.motivo_inelegivel ?? "",
      })),
    [filtered],
  );

  const compareCsvRows = useMemo(
    () => [
      {
        indicador: "Índice de Forno (0-100)",
        [bairroA.nome]: bairroA.indice_forno ?? "",
        [bairroB.nome]: bairroB.indice_forno ?? "",
        diferenca_a_menos_b: comparison.delta_forno ?? "",
      },
      {
        indicador: "Temperatura de superfície (°C)",
        [bairroA.nome]: bairroA.temp_superficie_c ?? "",
        [bairroB.nome]: bairroB.temp_superficie_c ?? "",
        diferenca_a_menos_b: comparison.delta_temp_c ?? "",
      },
      {
        indicador: "Pico térmico p90 (°C)",
        [bairroA.nome]: bairroA.temp_superficie_p90_c ?? "",
        [bairroB.nome]: bairroB.temp_superficie_p90_c ?? "",
        diferenca_a_menos_b: comparison.delta_p90_c ?? "",
      },
      {
        indicador: "Arborização no entorno (%)",
        [bairroA.nome]: bairroA.arborizacao_pct ?? "",
        [bairroB.nome]: bairroB.arborizacao_pct ?? "",
        diferenca_a_menos_b: comparison.delta_arborizacao_pp ?? "",
      },
      {
        indicador: "Entorno com 5+ árvores (%)",
        [bairroA.nome]: bairroA.arborizacao_5plus_pct ?? "",
        [bairroB.nome]: bairroB.arborizacao_5plus_pct ?? "",
        diferenca_a_menos_b: comparison.delta_arborizacao_5plus_pp ?? "",
      },
      {
        indicador: "Déficit de sombra (%)",
        [bairroA.nome]: bairroA.deficit_sombra ?? "",
        [bairroB.nome]: bairroB.deficit_sombra ?? "",
        diferenca_a_menos_b: comparison.delta_deficit_sombra ?? "",
      },
      {
        indicador: "População idosa 60+ (%)",
        [bairroA.nome]: bairroA.pct_idosos_60plus ?? "",
        [bairroB.nome]: bairroB.pct_idosos_60plus ?? "",
        diferenca_a_menos_b: comparison.delta_idosos_pp ?? "",
      },
      {
        indicador: "Risco Duplo 60+ (0-100)",
        [bairroA.nome]: bairroA.risco_duplo_60plus ?? "",
        [bairroB.nome]: bairroB.risco_duplo_60plus ?? "",
        diferenca_a_menos_b: comparison.delta_risco_duplo ?? "",
      },
    ],
    [bairroA, bairroB, comparison],
  );

  const climaCsvRows = useMemo(
    () =>
      activeData.climatologia_mensal.map((m) => ({
        mes: m.mes,
        label: m.label,
        bro_bro: m.is_bro_bro,
        temp_max_media_c: m.temp_max_media,
        temp_media_c: m.temp_media,
        umid_media_pct: m.umid_media,
        chuva_media_mm: m.chuva_media_mm,
        dias_acima_36_ano: m.dias_acima_36_ano,
        dias_acima_38_ano: m.dias_acima_38_ano,
      })),
    [activeData.climatologia_mensal],
  );

  const r = activeData.resumo;
  const maxClimaTemp = Math.max(
    ...activeData.climatologia_mensal.map((m) => m.temp_max_media),
    40,
  );

  return (
    <div>
      {stressActive && (
        <StressBanner onExit={() => setParams({ stress: null })} />
      )}

      <PageIntro
        question="Por que alguns bairros de Teresina viram forno no B-R-O Bró?"
        subtitle="Cruzamos o calor medido no chão e telhados pelo satélite Landsat 9 (10/09/2025, 0% de nuvens) com as árvores na rua e a população 60+ dos 123 bairros no Censo 2022 do IBGE."
        sourceLabel="NASA/USGS Landsat 9 + IBGE Censo 2022 + Open-Meteo"
        sourceHref="https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2"
        updatedAt={activeData.updated_at}
        art={<CalorArt />}
        methodology={
          <>
            <p>
              <strong>Calor do chão ≠ temperatura do ar:</strong> o satélite
              Landsat 9 mediu às ~10h15 de 10/09/2025 o calor que telhados,
              asfalto e solo exposto devolvem para cima (por isso chega a
              38,8°C–51,4°C). Isso mostra exatamente quais bairros esquentam
              mais.
            </p>
            <p>
              <strong>Índice de Forno (0 a 100):</strong> nota simples que junta
              o calor do bairro no satélite (65% do peso) com a falta de árvores
              nas ruas medida no Censo 2022 do IBGE (35% do peso). Quanto maior
              a nota, mais quente e sem sombra é o bairro.
            </p>
            <p>
              <strong>Quem entra no ranking:</strong> os{" "}
              <strong>{r.bairros_elegiveis} bairros</strong> com leitura limpa
              do satélite e pelo menos 50 casas no Censo 2022. Santa Rosa (só 2
              casas), Redonda (22 casas) e Árvores Verdes (sem leitura de
              satélite) continuam no mapa, mas sem nota oficial.
            </p>
          </>
        }
      />

      {/* Toggle compacto de filtros no mobile para o Mapa de Calor abrir já na 1ª tela */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 md:hidden">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="btn-press hover-surface inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] shadow-[var(--glass-highlight)] backdrop-blur-md"
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal className="size-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
            <span>{mobileFiltersOpen ? "Ocultar filtros" : `Filtros (${metricInfo.short})`}</span>
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={() => clearParams(true)}
              className="btn-press hover-surface inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--ink-secondary)]"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Limpar</span>
            </button>
          )}
        </div>
        <CopyLinkButton compact />
      </div>

      {/* Filtros sincronizados via URL */}
      <div className={`${mobileFiltersOpen ? "grid" : "hidden"} mb-3 grid-cols-1 gap-3 sm:grid-cols-3 md:grid`}>
        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Zona de Teresina</span>
          <select
            aria-label="Filtrar por zona"
            value={zona}
            onChange={(e) =>
              setParams({
                zona: e.target.value === "Todas" ? null : e.target.value,
              })
            }
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--ink)] shadow-[var(--glass-highlight)] backdrop-blur-md"
          >
            {ZONAS.map((z) => (
              <option key={z} value={z}>
                {z === "Todas" ? "Todas as zonas (5)" : `Zona ${z}`}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>O que mostrar no mapa</span>
          <select
            aria-label="Escolher métrica do mapa"
            value={metricKey}
            onChange={(e) =>
              setParams({
                metrica:
                  e.target.value === "indice_forno" ? null : e.target.value,
              })
            }
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--ink)] shadow-[var(--glass-highlight)] backdrop-blur-md"
          >
            {METRIC_OPTIONS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Buscar bairro</span>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busca}
              onChange={(e) =>
                setParams({ busca: e.target.value || null }, true)
              }
              placeholder="Ex.: Redenção, Itararé, Centro…"
              enterKeyHint="search"
              className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pr-3 pl-9 text-[var(--ink)] placeholder:text-[var(--ink-muted)] shadow-[var(--glass-highlight)] backdrop-blur-md"
            />
          </div>
        </label>
      </div>

      <div className="hidden md:block">
        <ActiveFilterBar
          summary={activeSummary}
          hasFilters={hasFilters}
          onClear={() => clearParams(true)}
        />
      </div>

      {/* Painel principal: Mapa + Ranking clicável — abre logo na primeira dobra */}
      <DataPanel
        title="Mapa de calor e ranking dos 123 bairros"
        subtitle="Calor medido nos telhados e asfalto pelo satélite em 10/09/2025 (~10h15, céu limpo — não é temperatura do ar). O Índice de Forno (0 a 100) junta calor + falta de árvores."
        sourceCredit="NASA/USGS Landsat 9 (ST_B10) + IBGE Censo 2022"
        metricId={metricKey === "risco_duplo_60plus" ? "risco_duplo" : "indice_forno"}
        csvRows={rankingCsvRows}
        exportSlug={`teresina-ilhas-calor-${metricKey}`}
        testId="panel-mapa-calor"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
          <HeatChoropleth
            geo={geo}
            bairros={activeData.bairros}
            metricKey={metricKey}
            metricLabel={metricInfo.short}
            selectedZona={zona}
            selectedBairroId={fichaId}
            onSelectBairro={(b) => setParams({ ficha: b.id })}
            onSelectZona={(z) =>
              setParams({ zona: z === "Todas" ? null : z })
            }
          />

          <div className="flex min-w-0 flex-col rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-[var(--ink)]">
                Ranking · {metricInfo.short}
              </span>
              <span className="font-mono-num text-[var(--ink-muted)]">
                {plural(filtered.length, "bairro", "bairros")}
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-sm text-[var(--ink-secondary)]">
                <p>Nenhum bairro encontrado para este filtro.</p>
                <button
                  type="button"
                  onClick={() => clearParams(true)}
                  className="btn-press mt-3 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)] overflow-x-hidden overflow-y-auto overscroll-contain lg:max-h-[455px]">
                {visibleList.map((b) => {
                  const pctBar =
                    metricKey === "temp_superficie_c"
                      ? Math.max(
                          6,
                          Math.min(
                            100,
                            (((b.temp_superficie_c ?? 38) - 38) / 14) * 100,
                          ),
                        )
                      : metricKey === "temp_superficie_p90_c"
                        ? Math.max(
                            6,
                            Math.min(
                              100,
                              (((b.temp_superficie_p90_c ?? 40) - 40) / 15) *
                                100,
                            ),
                          )
                        : Math.max(4, Math.min(100, b[metricKey] ?? 0));

                  const rankLabel =
                    metricKey === "temp_superficie_c"
                      ? b.rank_temp
                      : metricKey === "risco_duplo_60plus"
                        ? b.rank_risco_duplo
                        : b.rank_forno;

                  return (
                    <button
                      key={b.id}
                      type="button"
                      data-testid="bairro-row"
                      onClick={() => setParams({ ficha: b.id })}
                      className="hover-surface flex w-full cursor-pointer items-start justify-between gap-3 px-3.5 py-2.5 text-left"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <span className="mt-0.5 inline-flex min-w-8 shrink-0 justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-[var(--ink-secondary)]">
                          {b.elegivel && rankLabel ? `#${rankLabel}` : "—"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="break-words font-display text-sm font-semibold text-[var(--ink)]">
                              {b.nome}
                            </span>
                            {!b.elegivel && (
                              <span className="shrink-0 whitespace-nowrap rounded-full border border-amber-500/40 bg-[var(--sem-amber-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sem-amber)]">
                                Sem nota no ranking
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--ink-muted)]">
                            <span>Zona {b.zona}</span>
                            <span>·</span>
                            <span className="font-mono-num">
                              {formatTemp(b.temp_superficie_c)}
                            </span>
                            <span>·</span>
                            <span className="font-mono-num">
                              {formatPct(b.arborizacao_pct)} árvores
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${b[metricKey] === null ? 0 : pctBar}%`,
                                backgroundColor:
                                  (b.indice_forno ?? 0) >= 75
                                    ? "var(--sem-rose)"
                                    : (b.indice_forno ?? 0) >= 60
                                      ? "var(--sem-amber)"
                                      : "var(--accent)",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1 pt-0.5">
                        <span className="font-mono-num text-xs font-bold text-[var(--ink)]">
                          {formatMetricCell(metricKey, b)}
                        </span>
                        <ChevronRight
                          className="size-4 text-[var(--ink-muted)]"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {filtered.length > 14 && (
              <div
                data-skip="true"
                className="border-t border-[var(--border)] bg-[var(--surface)] p-2 text-center"
              >
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  className="btn-press inline-flex min-h-9 cursor-pointer items-center rounded-full border border-[var(--border)] bg-[var(--glass-inner)] px-4 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  {showAll
                    ? "Mostrar top 14"
                    : `Ver todos os ${filtered.length} bairros`}
                </button>
              </div>
            )}
          </div>
        </div>
      </DataPanel>

      {/* KPIs coloridos */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          className="card-surface min-w-0 border-t-2 p-4"
          style={{ borderTopColor: "var(--sem-amber)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Diferença entre bairros</span>
            <ThermometerSun
              className="size-4 shrink-0 text-[var(--sem-amber)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--sem-amber)]">
            {formatDec(r.amplitude_elegivel_c)}°C
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            De {formatTemp(r.min_elegivel_c)} a {formatTemp(r.max_elegivel_c)} na
            mesma manhã ({formatDec(r.amplitude_total_c)}°C c/ Santa Rosa)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setParams({ ficha: r.mais_critico_forno.id })}
          className="card-surface hover-card btn-press min-w-0 cursor-pointer border-t-2 p-4 text-left"
          style={{ borderTopColor: "var(--sem-rose)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Topo do Índice de Forno</span>
            <Flame
              className="size-4 shrink-0 text-[var(--sem-rose)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 truncate text-[var(--sem-rose)]">
            {r.mais_critico_forno.nome}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            Calor + falta de sombra: {formatDec(r.mais_critico_forno.indice_forno)}/100 ·{" "}
            {formatTemp(r.mais_critico_forno.temp_superficie_c)} ·{" "}
            {formatPct(r.mais_critico_forno.arborizacao_pct)} árvores
          </p>
        </button>

        <button
          type="button"
          onClick={() => setParams({ ficha: r.maior_risco_duplo.id })}
          className="card-surface hover-card btn-press min-w-0 cursor-pointer border-t-2 p-4 text-left"
          style={{ borderTopColor: "var(--sem-amber)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Maior Risco Duplo 60+</span>
            <ShieldAlert
              className="size-4 shrink-0 text-[var(--sem-amber)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 truncate text-[var(--sem-amber)]">
            {r.maior_risco_duplo.nome}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            Calor alto + idosos: {formatDec(r.maior_risco_duplo.risco_duplo_60plus)}/100 ·{" "}
            {formatPct(r.maior_risco_duplo.pct_idosos_60plus)} moradores 60+
          </p>
        </button>

        <div
          className="card-surface min-w-0 border-t-2 p-4"
          style={{ borderTopColor: "var(--accent)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Dias acima de 36°C no B-R-O Bró</span>
            <Flame
              className="size-4 shrink-0 text-[var(--accent-ink)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--accent-ink)]">
            {formatDec(r.bro_bro_dias_acima_36, 0)} dias/ano
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            Temperatura do ar entre set e dez · pico em Out (
            {r.pico_mensal_ar ? formatTemp(r.pico_mensal_ar.temp_max_media) : "—"})
          </p>
        </div>
      </div>

      {/* Gráfico visual de dispersão: Calor × Arborização nos 120 bairros */}
      <DataPanel
        title="Mais árvores = menos calor no chão? Veja os 120 bairros"
        subtitle={`Cada bolha é um bairro (quanto maior, mais gente mora lá). A linha tracejada confirma a tendência real: onde tem mais árvores na rua, o calor no chão tende a cair (correlação r = ${formatSigned(r.correlacao_arborizacao_temp, "", 2)}). Toque numa bolha para ver o bairro.`}
        sourceCredit="NASA/USGS Landsat 9 (10/09/2025) + IBGE Censo 2022"
        metricId="indice_forno"
        csvRows={rankingCsvRows}
        exportSlug="teresina-dispersao-calor-arvores"
        testId="panel-scatter-calor"
      >
        <CalorArvoresScatter
          bairros={activeData.bairros}
          highlightAId={bairroA.id}
          highlightBId={bairroB.id}
          selectedZona={zona}
          onSelectBairro={(b) => setParams({ ficha: b.id })}
        />
      </DataPanel>

      {/* Comparador A vs B */}
      <DataPanel
        title="Comparador térmico A vs B"
        subtitle="Coloque dois bairros lado a lado na mesma passagem do Landsat 9 e no Censo 2022."
        sourceCredit="NASA/USGS Landsat 9 (10/09/2025) + IBGE Censo 2022"
        metricId="comparador_bairros"
        csvRows={compareCsvRows}
        exportSlug="teresina-comparador-bairros"
        testId="panel-comparador"
        headerRight={
          <button
            type="button"
            onClick={() => setParams({ a: bairroB.id, b: bairroA.id })}
            className="btn-press hover-surface inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--glass-inner)] px-3 text-xs font-semibold text-[var(--ink-secondary)]"
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
            <span>Inverter A/B</span>
          </button>
        }
      >
        <div
          data-skip="true"
          className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Bairro A</span>
            <select
              aria-label="Selecionar Bairro A"
              value={bairroA.id}
              onChange={(e) => setParams({ a: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] px-3 text-[var(--ink)]"
            >
              {activeData.bairros.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nome} ({b.zona})
                </option>
              ))}
            </select>
          </label>

          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Bairro B</span>
            <select
              aria-label="Selecionar Bairro B"
              value={bairroB.id}
              onChange={(e) => setParams({ b: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] px-3 text-[var(--ink)]"
            >
              {activeData.bairros.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nome} ({b.zona})
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Barras comparativas visuais coloridas (Bairro A vs Bairro B) */}
        <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
            <span className="size-2.5 rounded-full bg-[var(--sem-rose)]" />
            {bairroA.nome} (A)
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
            <span className="size-2.5 rounded-full bg-[var(--accent)]" />
            {bairroB.nome} (B)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {[
            {
              label: "Índice de Forno (0–100)",
              va:
                bairroA.indice_forno !== null
                  ? formatDec(bairroA.indice_forno, 1)
                  : "—",
              vb:
                bairroB.indice_forno !== null
                  ? formatDec(bairroB.indice_forno, 1)
                  : "—",
              pa: Math.min(100, Math.max(4, bairroA.indice_forno ?? 0)),
              pb: Math.min(100, Math.max(4, bairroB.indice_forno ?? 0)),
              delta: formatSigned(comparison.delta_forno, " pts"),
            },
            {
              label: "Calor no chão e telhados",
              va: formatTemp(bairroA.temp_superficie_c),
              vb: formatTemp(bairroB.temp_superficie_c),
              pa: Math.min(100, Math.max(8, (((bairroA.temp_superficie_c ?? 38) - 36) / 16) * 100)),
              pb: Math.min(100, Math.max(8, (((bairroB.temp_superficie_c ?? 38) - 36) / 16) * 100)),
              delta: formatSigned(comparison.delta_temp_c, "°C"),
            },
            {
              label: "Pontos mais quentes do bairro",
              va: formatTemp(bairroA.temp_superficie_p90_c),
              vb: formatTemp(bairroB.temp_superficie_p90_c),
              pa: Math.min(100, Math.max(8, (((bairroA.temp_superficie_p90_c ?? 40) - 38) / 17) * 100)),
              pb: Math.min(100, Math.max(8, (((bairroB.temp_superficie_p90_c ?? 40) - 38) / 17) * 100)),
              delta: formatSigned(comparison.delta_p90_c, "°C"),
            },
            {
              label: "Ruas com árvores",
              va: formatPct(bairroA.arborizacao_pct),
              vb: formatPct(bairroB.arborizacao_pct),
              pa: Math.min(100, Math.max(4, bairroA.arborizacao_pct ?? 0)),
              pb: Math.min(100, Math.max(4, bairroB.arborizacao_pct ?? 0)),
              delta: formatSigned(comparison.delta_arborizacao_pp, " pts %"),
            },
            {
              label: "Ruas bem sombreadas (5+ árvores)",
              va: formatPct(bairroA.arborizacao_5plus_pct),
              vb: formatPct(bairroB.arborizacao_5plus_pct),
              pa: Math.min(100, Math.max(4, bairroA.arborizacao_5plus_pct ?? 0)),
              pb: Math.min(100, Math.max(4, bairroB.arborizacao_5plus_pct ?? 0)),
              delta: formatSigned(comparison.delta_arborizacao_5plus_pp, " pts %"),
            },
            {
              label: "Falta de sombra na rua",
              va: formatPct(bairroA.deficit_sombra),
              vb: formatPct(bairroB.deficit_sombra),
              pa: Math.min(100, Math.max(4, bairroA.deficit_sombra ?? 0)),
              pb: Math.min(100, Math.max(4, bairroB.deficit_sombra ?? 0)),
              delta: formatSigned(comparison.delta_deficit_sombra, " pts %"),
            },
            {
              label: "Moradores idosos (60+)",
              va: formatPct(bairroA.pct_idosos_60plus),
              vb: formatPct(bairroB.pct_idosos_60plus),
              pa: Math.min(100, Math.max(4, (bairroA.pct_idosos_60plus ?? 0) * 2.5)),
              pb: Math.min(100, Math.max(4, (bairroB.pct_idosos_60plus ?? 0) * 2.5)),
              delta: formatSigned(comparison.delta_idosos_pp, " pts %"),
            },
            {
              label: "Risco Térmico Duplo 60+",
              va:
                bairroA.risco_duplo_60plus !== null
                  ? formatDec(bairroA.risco_duplo_60plus, 1)
                  : "—",
              vb:
                bairroB.risco_duplo_60plus !== null
                  ? formatDec(bairroB.risco_duplo_60plus, 1)
                  : "—",
              pa: Math.min(100, Math.max(4, bairroA.risco_duplo_60plus ?? 0)),
              pb: Math.min(100, Math.max(4, bairroB.risco_duplo_60plus ?? 0)),
              delta: formatSigned(comparison.delta_risco_duplo, " pts"),
            },
          ].map((row) => (
            <div
              key={row.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--ink)]">{row.label}</span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[var(--accent-ink)]">
                  {row.delta}
                </span>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 font-mono-num font-bold text-[var(--sem-rose)]">
                    {row.va}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${row.pa}%`,
                        background: "linear-gradient(90deg, #f59e0b, #e11d48)",
                      }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 font-mono-num font-bold text-[var(--accent-ink)]">
                    {row.vb}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${row.pb}%`,
                        background: "linear-gradient(90deg, #059669, #2563eb)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </DataPanel>

      {/* Card Wrapped Ambiental + Climatologia do B-R-O Bró */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <WrappedAmbientalCard
          bairro={bairroA}
          allBairros={activeData.bairros}
          onSelectId={(id) => setParams({ a: id })}
          medianaTeresina={r.mediana_teresina_c}
          bairrosElegiveis={r.bairros_elegiveis}
          urbanaFator={mapbiomas.resumo.urbana_fator ?? 2.7}
          vegetacaoDeltaPct={mapbiomas.resumo.vegetacao_delta_pct ?? -21.0}
        />

        <DataPanel
          title="Meses mais quentes do ano em Teresina (2023–2026)"
          subtitle="Temperatura máxima média do ar em cada mês e quantos dias passam de 36°C. Em laranja: os 4 meses do B-R-O Bró (setembro a dezembro)."
          sourceCredit="Open-Meteo Archive (2023–2026 · Teresina)"
          metricId="climatologia_bro"
          csvRows={climaCsvRows}
          exportSlug="teresina-climatologia-bro-bro"
          testId="panel-climatologia"
        >
          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 600 260"
              role="img"
              aria-label="Temperatura máxima média mensal do ar em Teresina de janeiro a dezembro"
              className="h-auto w-full min-w-[300px]"
            >
              {[30, 34, 38].map((tick) => {
                const y = 210 - ((tick - 26) / (maxClimaTemp - 24)) * 175;
                return (
                  <g key={tick}>
                    <line
                      x1="36"
                      x2="588"
                      y1={y}
                      y2={y}
                      stroke="var(--chart-grid)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="30"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="var(--ink-muted)"
                      className="font-mono-num"
                    >
                      {tick}°
                    </text>
                  </g>
                );
              })}

              {activeData.climatologia_mensal.map((m, i) => {
                const slotW = 548 / 12;
                const x = 42 + i * slotW;
                const barW = slotW - 10;
                const barH = Math.max(
                  12,
                  ((m.temp_max_media - 26) / (maxClimaTemp - 24)) * 175,
                );
                const y = 210 - barH;
                const fill = m.is_bro_bro ? "var(--sem-amber)" : "var(--accent)";

                return (
                  <g key={m.mes}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={5}
                      fill={fill}
                      fillOpacity={m.is_bro_bro ? 0.92 : 0.72}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="var(--ink)"
                      className="font-mono-num"
                    >
                      {formatDec(m.temp_max_media, 1)}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={228}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={m.is_bro_bro ? "700" : "500"}
                      fill={m.is_bro_bro ? "var(--ink)" : "var(--ink-muted)"}
                    >
                      {m.label}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={244}
                      textAnchor="middle"
                      fontSize="9"
                      fill="var(--ink-muted)"
                      className="font-mono-num"
                    >
                      {m.dias_acima_36_ano >= 1
                        ? `${Math.round(m.dias_acima_36_ano)}d`
                        : "—"}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Linha inferior indica a média anual de dias com máxima ≥ 36°C em cada
            mês (total de {formatDec(r.bro_bro_dias_acima_36, 1)} dias só no
            B-R-O Bró).
          </p>
        </DataPanel>
      </div>

      {/* Nota explícita de bairros inelegíveis / cobertura ausente */}
      <section className="card-surface mb-6 p-4 sm:p-5">
        <div className="flex items-start gap-2.5">
          <Info
            className="mt-0.5 size-4 shrink-0 text-[var(--accent-ink)]"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold text-[var(--ink)]">
              Por que {activeData.inelegiveis.length} bairros não têm nota no ranking?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Eles continuam no mapa com ficha própria, mas ficaram sem nota
              porque tinham poucas casas no Censo 2022 ou não tiveram leitura
              limpa do satélite nesse dia.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {activeData.inelegiveis.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setParams({ ficha: item.id })}
                  className="hover-surface btn-press flex cursor-pointer flex-col rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[var(--ink)]">
                      {item.nome}
                    </span>
                    <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                      Zona {item.zona}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-snug text-[var(--ink-secondary)]">
                    {item.motivo}
                  </p>
                  <span className="mt-1.5 font-mono-num text-[11px] text-[var(--accent-ink)]">
                    {item.temp_superficie_c !== null
                      ? `Superfície: ${formatTemp(item.temp_superficie_c)}`
                      : "Sem medição térmica"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Resumo editorial no final (padrão da Rede Teresinapédia) */}
      <InsightsSummary
        sourceCredit="Landsat 9 (10/09/2025) + IBGE Censo 2022 + Open-Meteo (2023–2026)"
        exportName="teresina-ilhas-de-calor-resumo"
      >
        <p>
          Na mesma manhã de B-R-O Bró, a superfície de Teresina variou{" "}
          <span className="hl-mark">{formatDec(r.amplitude_total_c)}°C</span> de
          um bairro ao outro (
          <span className="hl-mark">{formatDec(r.amplitude_elegivel_c)}°C</span>{" "}
          entre os 120 bairros elegíveis: de{" "}
          <span className="hl-mark">
            {r.mais_ameno_elegivel.nome} ({formatTemp(r.mais_ameno_elegivel.temp_superficie_c)})
          </span>{" "}
          até{" "}
          <span className="hl-mark">
            {r.mais_quente_elegivel.nome} ({formatTemp(r.mais_quente_elegivel.temp_superficie_c)})
          </span>
          ).
        </p>
        <p>
          Cruzando calor de superfície com falta de árvores,{" "}
          <span className="hl-mark">
            {r.mais_critico_forno.nome} ({formatDec(r.mais_critico_forno.indice_forno)}/100)
          </span>{" "}
          lidera o Índice de Forno com apenas{" "}
          <span className="hl-mark">
            {formatPct(r.mais_critico_forno.arborizacao_pct)}
          </span>{" "}
          de entorno arborizado. Quando somamos população idosa (60+), o maior{" "}
          <strong>Risco Térmico Duplo</strong> aparece no{" "}
          <span className="hl-mark">
            {r.maior_risco_duplo.nome} ({formatDec(r.maior_risco_duplo.risco_duplo_60plus)}/100 ·{" "}
            {formatPct(r.maior_risco_duplo.pct_idosos_60plus)} idosos)
          </span>
          .
        </p>
      </InsightsSummary>

      {/* Ficha detalhada do bairro (?ficha=...) */}
      {fichaBairro && (
        <DetailModal
          title={fichaBairro.nome}
          subtitle={`Zona ${fichaBairro.zona} · IBGE ${fichaBairro.id} · ${plural(fichaBairro.populacao, "morador", "moradores")} (${plural(fichaBairro.domicilios, "domicílio", "domicílios")})`}
          onClose={() => setParams({ ficha: null })}
        >
          <div className="space-y-4 text-sm">
            {!fichaBairro.elegivel && fichaBairro.motivo_inelegivel && (
              <div className="rounded-xl border border-amber-500/40 bg-[var(--sem-amber-soft)] p-3 text-xs text-[var(--ink)]">
                <strong>Fora do ranking oficial:</strong>{" "}
                {fichaBairro.motivo_inelegivel}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Índice de Forno
                </div>
                <div className="mt-1 font-display text-xl font-bold tabular-nums text-[var(--ink)]">
                  {fichaBairro.indice_forno !== null
                    ? `${formatDec(fichaBairro.indice_forno, 1)}/100`
                    : "—"}
                </div>
                <div className="text-[11px] text-[var(--ink-secondary)]">
                  {fichaBairro.faixa_forno}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Calor no chão (médio)
                </div>
                <div className="mt-1 font-display text-xl font-bold tabular-nums text-[var(--ink)]">
                  {formatTemp(fichaBairro.temp_superficie_c)}
                </div>
                <div className="font-mono-num text-[11px] text-[var(--ink-secondary)]">
                  {fichaBairro.delta_ilha_calor_c !== null
                    ? `${formatSigned(fichaBairro.delta_ilha_calor_c, "°C")} vs média`
                    : "Sem leitura"}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Pontos mais quentes
                </div>
                <div className="mt-1 font-display text-xl font-bold tabular-nums text-[var(--ink)]">
                  {formatTemp(fichaBairro.temp_superficie_p90_c)}
                </div>
                <div className="font-mono-num text-[11px] text-[var(--ink-secondary)]">
                  Mais frescos: {formatTemp(fichaBairro.temp_superficie_p10_c)}
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs">
              <div className="font-semibold text-[var(--ink)]">
                Como a nota do Índice de Forno foi calculada
              </div>
              {[
                {
                  label: "Calor normal do bairro (peso 45%)",
                  val: fichaBairro.calor_mediano_score,
                },
                {
                  label: "Pontos mais quentes do bairro (peso 20%)",
                  val: fichaBairro.pico_p90_score,
                },
                {
                  label: "Falta de árvores na rua (peso 35%)",
                  val: fichaBairro.deficit_sombra,
                },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between gap-2 text-[var(--ink-secondary)]">
                    <span>{item.label}</span>
                    <span className="font-mono-num font-semibold text-[var(--ink)]">
                      {item.val !== null ? `${formatDec(item.val, 1)}/100` : "—"}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${item.val ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[var(--ink-muted)]">Arborização IBGE</div>
                <div className="mt-1 font-mono-num text-sm font-bold text-[var(--ink)]">
                  {formatPct(fichaBairro.arborizacao_pct)}
                </div>
                <div className="text-[var(--ink-secondary)]">
                  5+ árvores: {formatPct(fichaBairro.arborizacao_5plus_pct)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[var(--ink-muted)]">Risco Duplo 60+</div>
                <div className="mt-1 font-mono-num text-sm font-bold text-[var(--ink)]">
                  {fichaBairro.risco_duplo_60plus !== null
                    ? `${formatDec(fichaBairro.risco_duplo_60plus, 1)}/100`
                    : "—"}
                </div>
                <div className="text-[var(--ink-secondary)]">
                  Idosos 60+: {formatPct(fichaBairro.pct_idosos_60plus)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                {plural(fichaBairro.pixels_validos, "pixel Landsat", "pixels Landsat")}
              </span>
              <button
                type="button"
                onClick={() =>
                  setParams({ a: fichaBairro.id, ficha: null })
                }
                className="btn-press inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white"
              >
                <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                <span>Usar no Comparador e Wrapped</span>
              </button>
            </div>
          </div>
        </DetailModal>
      )}
    </div>
  );
}
