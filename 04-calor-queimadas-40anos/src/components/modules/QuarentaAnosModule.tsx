"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Droplets,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Trees,
} from "lucide-react";
import type { MapBiomasDataset } from "@/lib/types";
import { applyMapBiomasStress, compareAnosMapBiomas } from "@/lib/model";
import {
  formatDec,
  formatHa,
  formatInt,
  formatMacroSimples,
  formatPct,
  formatSigned,
  formatSubclasseSimples,
  plural,
} from "@/lib/format";
import { useQueryState } from "@/lib/useQueryState";
import { QuarentaAnosArt } from "@/components/ui/AmbienteArts";
import {
  ActiveFilterBar,
  CopyLinkButton,
  DataPanel,
  DetailModal,
  InsightsSummary,
  PageIntro,
  StressBanner,
} from "@/components/ui/SharedPrimitives";
import { MapBiomasTimeline } from "@/components/viz/MapBiomasTimeline";

export function QuarentaAnosModule({
  dataset,
}: {
  dataset: MapBiomasDataset;
}) {
  const { query, setParams, clearParams } = useQueryState();
  const [showFullTable, setShowFullTable] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const stressActive = query.get("stress") === "1";
  const activeData = useMemo(
    () => (stressActive ? applyMapBiomasStress(dataset) : dataset),
    [dataset, stressActive],
  );

  const [firstYear, lastYear] = activeData.periodo;
  const rawAno = Number(query.get("ano"));
  const selectedYear =
    Number.isInteger(rawAno) && rawAno >= firstYear && rawAno <= lastYear
      ? rawAno
      : lastYear;

  const rawCompare = Number(query.get("comparar"));
  const compareYear =
    Number.isInteger(rawCompare) &&
    rawCompare >= firstYear &&
    rawCompare <= lastYear
      ? rawCompare
      : firstYear;

  const ficha = query.get("ficha");

  const comp = useMemo(
    () => compareAnosMapBiomas(activeData.serie_anual, compareYear, selectedYear),
    [activeData.serie_anual, compareYear, selectedYear],
  );

  const fichaAno = useMemo(() => {
    if (!ficha || !ficha.startsWith("ano:")) return null;
    const yr = Number(ficha.slice(4));
    return activeData.serie_anual.find((s) => s.ano === yr) ?? null;
  }, [ficha, activeData.serie_anual]);

  const hasFilters = selectedYear !== lastYear || compareYear !== firstYear;
  const activeSummary = `Ano em foco: ${selectedYear} · Comparado com ${compareYear} (${Math.abs(selectedYear - compareYear)} anos de diferença)`;

  const serieCsvRows = useMemo(
    () =>
      activeData.serie_anual.map((s) => ({
        ano: s.ano,
        area_total_ha: s.total_ha,
        urbana_ha: s.urbana_ha,
        urbana_pct: s.urbana_pct,
        vegetacao_nativa_ha: s.vegetacao_nativa_ha,
        vegetacao_nativa_pct: s.vegetacao_nativa_pct,
        floresta_ha: s.detalhe.floresta_ha,
        savana_ha: s.detalhe.savana_ha,
        agropecuaria_ha: s.agropecuaria_ha,
        agropecuaria_pct: s.agropecuaria_pct,
        pastagem_ha: s.detalhe.pastagem_ha,
        agricultura_ha: s.detalhe.agricultura_ha,
        agua_ha: s.agua_ha,
        agua_pct: s.agua_pct,
        outras_ha: s.outras_ha,
      })),
    [activeData.serie_anual],
  );

  const subclassesCsvRows = useMemo(
    () =>
      activeData.subclasses.map((sc) => ({
        subclasse: sc.classe,
        macro_classe: sc.macro_label,
        [`ha_${firstYear}`]: sc.ha_inicio,
        [`ha_${lastYear}`]: sc.ha_fim,
        variacao_ha: sc.delta_ha,
        variacao_pct: sc.delta_pct ?? "",
      })),
    [activeData.subclasses, firstYear, lastYear],
  );

  const r = activeData.resumo;
  const yearsDesc = useMemo(
    () => [...activeData.serie_anual].reverse(),
    [activeData.serie_anual],
  );
  const visibleRows = showFullTable ? yearsDesc : yearsDesc.slice(0, 12);

  return (
    <div>
      {stressActive && (
        <StressBanner onExit={() => setParams({ stress: null })} />
      )}

      <PageIntro
        question="Como Teresina trocou mata por cimento em 40 anos?"
        subtitle={`Fotos de satélite de ${firstYear} até ${lastYear} (${activeData.anos_total} anos, MapBiomas) mostram como a cidade construída avançou sobre a mata nativa, pastos e lagoas em todo o município de Teresina.`}
        sourceLabel={`MapBiomas Brasil · ${activeData.colecao} (${firstYear}–${lastYear})`}
        sourceHref="https://brasil.mapbiomas.org/estatisticas/"
        updatedAt={activeData.updated_at}
        art={<QuarentaAnosArt />}
        methodology={
          <>
            <p>
              <strong>Por que “cidade construída” dá {formatPct(r.urbana_fim_pct)}?</strong>{" "}
              Porque o satélite mede o município inteiro (~
              {formatDec(activeData.municipio.area_total_km2, 0)} km²), somando
              zona urbana e zona rural. Mesmo ocupando só {formatPct(r.urbana_fim_pct)}{" "}
              do terreno, a área urbana concentra mais de 94% dos moradores.
            </p>
            <p>
              <strong>Como ler as cores:</strong> <em>Mata nativa e cerrado</em>{" "}
              junta floresta, cerrado e campos naturais; <em>Pasto e roças</em>{" "}
              junta pastagem, plantações e sítios/chácaras.
            </p>
            <p>
              <strong>Campos de futebol:</strong> 1 hectare equivale a cerca de
              1,4 campo de futebol padrão FIFA (105 m × 68 m).
            </p>
          </>
        }
      />

      {/* Toggle de seletores no mobile para a Timeline abrir já na 1ª tela */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 md:hidden">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="btn-press hover-surface inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] shadow-[var(--glass-highlight)] backdrop-blur-md"
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal className="size-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
            <span>{mobileFiltersOpen ? "Ocultar anos" : `Comparar (${compareYear} → ${selectedYear})`}</span>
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

      {/* Seletores sincronizados via URL */}
      <div className={`${mobileFiltersOpen ? "grid" : "hidden"} mb-3 grid-cols-1 gap-3 sm:grid-cols-2 md:grid`}>
        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Ano em foco no slider</span>
          <select
            aria-label="Ano em foco"
            value={selectedYear}
            onChange={(e) =>
              setParams({
                ano: Number(e.target.value) === lastYear ? null : e.target.value,
              })
            }
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-mono-num text-[var(--ink)] shadow-[var(--glass-highlight)] backdrop-blur-md"
          >
            {yearsDesc.map((s) => (
              <option key={s.ano} value={s.ano}>
                {s.ano} — Urbana {formatPct(s.urbana_pct)} · Veg. Nativa{" "}
                {formatPct(s.vegetacao_nativa_pct)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Comparar com o ano</span>
          <select
            aria-label="Comparar com o ano"
            value={compareYear}
            onChange={(e) =>
              setParams({
                comparar:
                  Number(e.target.value) === firstYear ? null : e.target.value,
              })
            }
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-mono-num text-[var(--ink)] shadow-[var(--glass-highlight)] backdrop-blur-md"
          >
            {activeData.serie_anual.map((s) => (
              <option key={s.ano} value={s.ano}>
                {s.ano} — Urbana {formatHa(s.urbana_ha)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="hidden md:block">
        <ActiveFilterBar
          summary={activeSummary}
          hasFilters={hasFilters}
          onClear={() => clearParams(true)}
        />
      </div>

      {/* Painel 1: Slider temporal GSAP + Área empilhada — abre logo na primeira dobra */}
      <DataPanel
        title={`Teresina ano a ano (${firstYear} → ${lastYear})`}
        subtitle="Arraste o slider ou aperte Animar para ver cidade, mata nativa, pastagem e rios em todo o município (zona urbana + rural, ~139 mil ha)."
        sourceCredit={`MapBiomas Brasil ${activeData.colecao} (30m · IBGE 2211001)`}
        metricId="mapbiomas_cobertura"
        csvRows={serieCsvRows}
        exportSlug="teresina-mapbiomas-41-anos"
        testId="panel-timeline-40anos"
      >
        <MapBiomasTimeline
          serie={activeData.serie_anual}
          selectedYear={selectedYear}
          compareYear={compareYear}
          onSelectYear={(yr) =>
            setParams({ ano: yr === lastYear ? null : String(yr) }, true)
          }
          onOpenYearFicha={(yr) => setParams({ ficha: `ano:${yr}` })}
        />
      </DataPanel>

      {/* KPIs coloridos */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          className="card-surface min-w-0 border-t-2 p-4"
          style={{ borderTopColor: "var(--sem-rose)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Cidade construída ({firstYear}–{lastYear})</span>
            <Building2
              className="size-4 shrink-0 text-[var(--sem-rose)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--sem-rose)]">
            {formatDec(r.urbana_fator ?? 2.7, 2)}×
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            {formatInt(r.urbana_inicio_ha)} → {formatInt(r.urbana_fim_ha)} ha (+
            {formatInt(r.urbana_campos_futebol)} campos)
          </p>
        </div>

        <div
          className="card-surface min-w-0 border-t-2 p-4"
          style={{ borderTopColor: "var(--sem-emerald)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Mata nativa perdida</span>
            <Trees
              className="size-4 shrink-0 text-[var(--sem-emerald)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--sem-emerald)]">
            {formatDec(r.vegetacao_delta_pct ?? -21, 1)}%
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            {formatSigned(r.vegetacao_delta_ha, " ha")} ·{" "}
            {formatInt(r.vegetacao_campos_futebol_perdidos)} campos de futebol
          </p>
        </div>

        <div
          className="card-surface min-w-0 border-t-2 p-4"
          style={{ borderTopColor: "var(--accent)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Rios e lagoas ({firstYear}–{lastYear})</span>
            <Droplets
              className="size-4 shrink-0 text-[var(--accent-ink)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--accent-ink)]">
            {formatSigned(r.agua_delta_ha, " ha")}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            {formatInt(r.agua_inicio_ha)} → {formatInt(r.agua_fim_ha)} ha de
            superfície d&apos;água
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setParams({ ficha: `ano:${r.pico_expansao_urbana_anual.ano}` })
          }
          className="card-surface hover-card btn-press min-w-0 cursor-pointer border-t-2 p-4 text-left"
          style={{ borderTopColor: "var(--sem-amber)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Maior salto urbano anual</span>
            <Layers
              className="size-4 shrink-0 text-[var(--sem-amber)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--sem-amber)]">
            {r.pico_expansao_urbana_anual.ano}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            +{formatHa(r.pico_expansao_urbana_anual.delta_ha)} em um único ano
          </p>
        </button>
      </div>

      {/* Painel 2: Comparador direto Ano A vs Ano B + Timon */}
      <DataPanel
        title={`Comparar ${compareYear} com ${selectedYear}`}
        subtitle={`O que cresceu e o que diminuiu em ${Math.abs(comp.anos_intervalo)} anos · cidade ${comp.urbana_campos >= 0 ? "+" : ""}${formatInt(comp.urbana_campos)} campos de futebol; mata nativa ${comp.vegetacao_campos >= 0 ? "+" : ""}${formatInt(comp.vegetacao_campos)} campos.`}
        sourceCredit={`MapBiomas Brasil ${activeData.colecao} (Teresina 2211001 & Timon 2112209)`}
        metricId="mapbiomas_evolucao"
        csvRows={subclassesCsvRows}
        exportSlug={`teresina-comparador-${compareYear}-${selectedYear}`}
        testId="panel-comparador-anos"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Barras visuais comparativas por macro-classe */}
          <div className="space-y-2.5">
            {[
              {
                label: "Cidade construída (ruas e casas)",
                a: comp.de.urbana_ha,
                b: comp.para.urbana_ha,
                d: comp.urbana_delta_ha,
                color: "#ef4444",
              },
              {
                label: "Mata nativa e cerrado",
                a: comp.de.vegetacao_nativa_ha,
                b: comp.para.vegetacao_nativa_ha,
                d: comp.vegetacao_delta_ha,
                color: "#10b981",
              },
              {
                label: "Pasto e roças (zona rural)",
                a: comp.de.agropecuaria_ha,
                b: comp.para.agropecuaria_ha,
                d: comp.agropecuaria_delta_ha,
                color: "#f59e0b",
              },
              {
                label: "Rios e lagoas",
                a: comp.de.agua_ha,
                b: comp.para.agua_ha,
                d: comp.agua_delta_ha,
                color: "#3b82f6",
              },
              {
                label: "Solo exposto e outros",
                a: comp.de.outras_ha,
                b: comp.para.outras_ha,
                d: comp.outras_delta_ha,
                color: "#94a3b8",
              },
            ].map((row) => {
              const localMax = Math.max(row.a, row.b, 1);
              return (
                <div
                  key={row.label}
                  className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-semibold text-[var(--ink)]">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      {row.label}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 font-mono-num text-[11px] font-bold"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-ink)",
                      }}
                    >
                      {formatSigned(row.d, " ha")}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-10 shrink-0 font-mono-num text-[11px] text-[var(--ink-muted)]">
                        {comp.de.ano}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
                        <div
                          className="h-full rounded-full opacity-55"
                          style={{
                            width: `${Math.max(4, (row.a / localMax) * 100)}%`,
                            backgroundColor: row.color,
                          }}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-right font-mono-num text-[11px] text-[var(--ink-secondary)]">
                        {formatHa(row.a)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-10 shrink-0 font-mono-num text-[11px] font-bold text-[var(--ink)]">
                        {comp.para.ano}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, (row.b / localMax) * 100)}%`,
                            backgroundColor: row.color,
                          }}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-right font-mono-num text-[11px] font-bold text-[var(--ink)]">
                        {formatHa(row.b)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {activeData.timon_comparativo && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-4 text-xs">
              <div className="font-display text-sm font-bold text-[var(--ink)]">
                Do outro lado da ponte: Timon (MA)
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                A cidade também cresceu rápido do outro lado do rio Parnaíba
                entre {firstYear} e {lastYear}:
              </p>
              <div className="mt-3 space-y-2.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--ink-muted)]">
                    Cidade construída (Timon)
                  </span>
                  <span className="font-mono-num font-bold text-[var(--ink)]">
                    {formatInt(activeData.timon_comparativo.urbana_inicio_ha)} →{" "}
                    {formatInt(activeData.timon_comparativo.urbana_fim_ha)} ha (
                    {formatDec(activeData.timon_comparativo.urbana_fator ?? 2.2, 2)}
                    ×)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--ink-muted)]">
                    Mata nativa (Timon)
                  </span>
                  <span className="font-mono-num font-bold text-[var(--sem-amber)]">
                    {formatSigned(
                      activeData.timon_comparativo.delta_vegetacao_ha,
                      " ha",
                    )}
                  </span>
                </div>
                <div className="border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
                  Juntas, Teresina e Timon ganharam{" "}
                  <strong className="text-[var(--ink)]">
                    {formatHa(
                      r.urbana_delta_ha +
                        (activeData.timon_comparativo.urbana_fim_ha -
                          activeData.timon_comparativo.urbana_inicio_ha),
                    )}
                  </strong>{" "}
                  de área urbana nova em 41 anos.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Subclasses detalhadas (1985 vs 2025) */}
        <div className="mt-5 border-t border-[var(--border)] pt-4">
          <h3 className="font-display text-sm font-bold text-[var(--ink)]">
            Em detalhes: o que cresceu e o que sumiu ({firstYear} → {lastYear})
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activeData.subclasses.slice(0, 9).map((sc) => (
              <div
                key={sc.classe}
                className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="break-words font-semibold text-[var(--ink)]">
                    {formatSubclasseSimples(sc.classe)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                    {formatMacroSimples(sc.macro_label)}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--border)] pt-2 font-mono-num">
                  <span className="text-[var(--ink-secondary)]">
                    {formatInt(sc.ha_inicio)} → {formatInt(sc.ha_fim)} ha
                  </span>
                  <span
                    className={`font-bold ${
                      sc.delta_ha > 0
                        ? "text-[var(--accent-ink)]"
                        : "text-[var(--sem-amber)]"
                    }`}
                  >
                    {formatSigned(sc.delta_ha, " ha")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </DataPanel>

      {/* Painel 3: Tabela histórica completa (41 anos, clicável + CSV) */}
      <DataPanel
        title={`Números ano a ano (${firstYear}–${lastYear})`}
        subtitle="Toque em qualquer ano para abrir os detalhes ou baixe a tabela completa em CSV."
        sourceCredit={`MapBiomas Brasil ${activeData.colecao} (${firstYear}–${lastYear})`}
        metricId="mapbiomas_cobertura"
        csvRows={serieCsvRows}
        exportSlug="teresina-mapbiomas-tabela-41-anos"
        testId="panel-tabela-40anos"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="py-2 pr-3 font-semibold">Ano</th>
                <th className="py-2 px-3 text-right font-semibold">
                  Cidade (ha / %)
                </th>
                <th className="py-2 px-3 text-right font-semibold">
                  Mata nativa (ha / %)
                </th>
                <th className="py-2 px-3 text-right font-semibold">
                  Pasto e roças (ha)
                </th>
                <th className="py-2 pl-3 text-right font-semibold">
                  Rios e lagoas (ha)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {visibleRows.map((s) => (
                <tr
                  key={s.ano}
                  onClick={() => setParams({ ficha: `ano:${s.ano}` })}
                  className="hover-surface cursor-pointer"
                >
                  <td className="py-2 pr-3 font-mono-num font-bold text-[var(--accent-ink)]">
                    {s.ano}
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num text-[var(--ink)]">
                    {formatInt(s.urbana_ha)} ha ({formatPct(s.urbana_pct)})
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num text-[var(--ink-secondary)]">
                    {formatInt(s.vegetacao_nativa_ha)} ha (
                    {formatPct(s.vegetacao_nativa_pct)})
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num text-[var(--ink-secondary)]">
                    {formatInt(s.agropecuaria_ha)} ha
                  </td>
                  <td className="py-2 pl-3 text-right font-mono-num text-[var(--ink-secondary)]">
                    {formatInt(s.agua_ha)} ha
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div data-skip="true" className="mt-3 text-center">
          <button
            type="button"
            onClick={() => setShowFullTable((v) => !v)}
            className="btn-press hover-surface inline-flex min-h-10 cursor-pointer items-center rounded-full border border-[var(--border)] bg-[var(--glass-inner)] px-4 text-xs font-semibold text-[var(--accent-ink)]"
          >
            {showFullTable
              ? "Mostrar os 12 anos mais recentes"
              : `Exibir todos os ${plural(activeData.anos_total, "ano", "anos")} (${firstYear}–${lastYear})`}
          </button>
        </div>
      </DataPanel>

      {/* Resumo editorial no final (padrão da Rede Teresinapédia) */}
      <InsightsSummary
        sourceCredit={`MapBiomas Brasil ${activeData.colecao} (${firstYear}–${lastYear} · IBGE 2211001)`}
        exportName="teresina-40-anos-mapbiomas-resumo"
      >
        <p>
          Em {activeData.anos_total} anos ({firstYear}–{lastYear}), a área
          urbanizada de Teresina saltou de{" "}
          <span className="hl-mark">{formatHa(r.urbana_inicio_ha)}</span> para{" "}
          <span className="hl-mark">{formatHa(r.urbana_fim_ha)}</span> —{" "}
          <span className="hl-mark">
            {formatDec(r.urbana_fator ?? 2.7, 2)}× maior
          </span>{" "}
          (+{formatInt(r.urbana_campos_futebol)} campos de futebol de cidade
          nova).
        </p>
        <p>
          No mesmo período, o município perdeu{" "}
          <span className="hl-mark">
            {formatHa(Math.abs(r.vegetacao_delta_ha))} de vegetação nativa (
            {formatDec(r.vegetacao_delta_pct ?? -21, 1)}%)
          </span>{" "}
          — o equivalente a{" "}
          <span className="hl-mark">
            {formatInt(r.vegetacao_campos_futebol_perdidos)} campos de futebol
          </span>{" "}
          — enquanto pasto e roças subiram de{" "}
          {formatHa(r.agropecuaria_inicio_ha)} para{" "}
          <span className="hl-mark">{formatHa(r.agropecuaria_fim_ha)}</span> e a
          área de rios e lagoas encolheu{" "}
          <span className="hl-mark">
            {formatHa(Math.abs(r.agua_delta_ha))}
          </span>
          .
        </p>
      </InsightsSummary>

      {/* Ficha detalhada do ano (?ficha=ano:...) */}
      {fichaAno && (
        <DetailModal
          title={`Teresina em ${fichaAno.ano}`}
          subtitle={`MapBiomas Brasil ${activeData.colecao} · Total municipal: ${formatHa(fichaAno.total_ha)}`}
          onClose={() => setParams({ ficha: null })}
        >
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-xs text-[var(--ink-muted)]">
                  Área Urbanizada
                </div>
                <div className="mt-1 font-display text-xl font-bold tabular-nums text-[var(--ink)]">
                  {formatHa(fichaAno.urbana_ha)}
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {formatPct(fichaAno.urbana_pct)} do município
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-xs text-[var(--ink-muted)]">
                  Vegetação Nativa
                </div>
                <div className="mt-1 font-display text-xl font-bold tabular-nums text-[var(--ink)]">
                  {formatHa(fichaAno.vegetacao_nativa_ha)}
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {formatPct(fichaAno.vegetacao_nativa_pct)} do município
                </div>
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs">
              <div className="font-semibold text-[var(--ink)]">
                Detalhamento interno de {fichaAno.ano}
              </div>
              <div className="flex justify-between text-[var(--ink-secondary)]">
                <span>Mata fechada (floresta nativa)</span>
                <span className="font-mono-num font-semibold text-[var(--ink)]">
                  {formatHa(fichaAno.detalhe.floresta_ha)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink-secondary)]">
                <span>Cerrado e vegetação baixa</span>
                <span className="font-mono-num font-semibold text-[var(--ink)]">
                  {formatHa(fichaAno.detalhe.savana_ha)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink-secondary)]">
                <span>Pasto para gado</span>
                <span className="font-mono-num font-semibold text-[var(--ink)]">
                  {formatHa(fichaAno.detalhe.pastagem_ha)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink-secondary)]">
                <span>Plantações e roças</span>
                <span className="font-mono-num font-semibold text-[var(--ink)]">
                  {formatHa(fichaAno.detalhe.agricultura_ha)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink-secondary)]">
                <span>Rios e lagoas</span>
                <span className="font-mono-num font-semibold text-[var(--ink)]">
                  {formatHa(fichaAno.agua_ha)} ({formatPct(fichaAno.agua_pct)})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setParams({ ano: String(fichaAno.ano), ficha: null })
                }
                className="btn-press inline-flex min-h-10 cursor-pointer items-center rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white"
              >
                Posicionar slider em {fichaAno.ano}
              </button>
            </div>
          </div>
        </DetailModal>
      )}
    </div>
  );
}
