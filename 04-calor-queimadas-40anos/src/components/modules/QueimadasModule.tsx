"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronRight,
  Compass,
  Flame,
  RotateCcw,
  SlidersHorizontal,
  Wind,
} from "lucide-react";
import type { QueimadasDataset, TeresinaGeoDataset } from "@/lib/types";
import { applyQueimadasStress, filterFocos } from "@/lib/model";
import {
  formatDateBR,
  formatDec,
  formatInt,
  formatPct,
  formatSetorPT,
  plural,
} from "@/lib/format";
import { useQueryState } from "@/lib/useQueryState";
import { QueimadasArt } from "@/components/ui/AmbienteArts";
import {
  ActiveFilterBar,
  CopyLinkButton,
  DataPanel,
  DetailModal,
  InsightsSummary,
  PageIntro,
  StressBanner,
} from "@/components/ui/SharedPrimitives";
import { FireMapSvg } from "@/components/viz/FireMapSvg";
import { WindRoseSvg } from "@/components/viz/WindRoseSvg";

export function QueimadasModule({
  dataset,
  geo,
}: {
  dataset: QueimadasDataset;
  geo: TeresinaGeoDataset;
}) {
  const { query, setParams, clearParams } = useQueryState();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const stressActive = query.get("stress") === "1";
  const activeData = useMemo(
    () => (stressActive ? applyQueimadasStress(dataset) : dataset),
    [dataset, stressActive],
  );

  const escopo = query.get("escopo") ?? "todos";
  const anoMapa = query.get("ano") ?? "todos";
  const periodo = query.get("periodo") ?? "todos";
  const ventoMode = query.get("vento") === "geral" ? "geral" : "bro_bro";
  const ficha = query.get("ficha");

  const focosFiltrados = useMemo(
    () =>
      filterFocos(activeData.focos_mapa, {
        escopo,
        ano: anoMapa,
        periodo,
      }),
    [activeData.focos_mapa, escopo, anoMapa, periodo],
  );

  const windActive =
    ventoMode === "geral"
      ? activeData.rosa_ventos.geral
      : activeData.rosa_ventos.bro_bro;

  const hasFilters =
    escopo !== "todos" ||
    anoMapa !== "todos" ||
    periodo !== "todos" ||
    ventoMode !== "bro_bro";

  const activeSummary = [
    escopo === "todos"
      ? "Teresina + Timon + Entorno"
      : escopo === "teresina"
        ? "Apenas Teresina"
        : escopo === "timon"
          ? "Apenas Timon-MA"
          : "Entorno imediato",
    anoMapa === "todos" ? "Mapa 2024–2026" : `Ano ${anoMapa}`,
    periodo === "bro_bro"
      ? "Somente B-R-O Bró"
      : periodo === "fora_bro"
        ? "Fora do B-R-O Bró"
        : "Todos os meses",
    `Vento: ${ventoMode === "geral" ? "Ano inteiro" : "B-R-O Bró"}`,
  ].join(" · ");

  const r = activeData.resumo;
  const maxAnual = Math.max(
    ...activeData.serie_anual.map((a) => a.total_regiao),
    1,
  );
  const maxMensal = Math.max(
    ...activeData.serie_mensal.map((m) => m.total_regiao),
    1,
  );

  const mapCsvRows = useMemo(
    () =>
      focosFiltrados.map((f) => ({
        id: f.id,
        data: f.data,
        ano: f.ano,
        mes: f.mes,
        municipio: f.municipio,
        estado: f.estado,
        escopo: f.escopo,
        bioma: f.bioma,
        satelite: f.satelite,
        latitude: f.lat,
        longitude: f.lon,
      })),
    [focosFiltrados],
  );

  const anualCsvRows = useMemo(
    () =>
      activeData.serie_anual.map((a) => ({
        ano: a.ano,
        teresina: a.teresina,
        timon_ma: a.timon,
        entorno: a.entorno,
        total_regiao: a.total_regiao,
        bro_bro_regiao: a.bro_bro_regiao,
        pct_bro_bro: a.pct_bro_bro,
        ano_parcial: a.parcial,
      })),
    [activeData.serie_anual],
  );

  const zonasCsvRows = useMemo(
    () =>
      activeData.exposicao_direcional_zonas.map((z) => ({
        zona: z.zona,
        indice_direcional_0_100: z.indice_direcional,
        nivel_exposicao: z.nivel_exposicao,
        focos_barlavento_bro_2020_2026: z.focos_barlavento_bro,
        focos_ate_15km_bro_2020_2026: z.focos_ate_15km_bro,
        origem_teresina: z.barlavento_teresina,
        origem_entorno: z.barlavento_entorno,
        origem_timon: z.barlavento_timon,
      })),
    [activeData.exposicao_direcional_zonas],
  );

  // Resolver ?ficha=zona:Sul | mes:10 | ano:2026
  const fichaDetail = useMemo(() => {
    if (!ficha) return null;
    if (ficha.startsWith("zona:")) {
      const zName = ficha.slice(5);
      const found = activeData.exposicao_direcional_zonas.find(
        (z) => z.zona === zName,
      );
      if (found) return { kind: "zona" as const, data: found };
    }
    if (ficha.startsWith("mes:")) {
      const mNum = Number(ficha.slice(4));
      const found = activeData.serie_mensal.find((m) => m.mes === mNum);
      if (found) return { kind: "mes" as const, data: found };
    }
    if (ficha.startsWith("ano:")) {
      const yNum = Number(ficha.slice(4));
      const found = activeData.serie_anual.find((a) => a.ano === yNum);
      if (found) return { kind: "ano" as const, data: found };
    }
    return null;
  }, [ficha, activeData]);

  return (
    <div>
      {stressActive && (
        <StressBanner onExit={() => setParams({ stress: null })} />
      )}

      <PageIntro
        question="De onde vem a fumaça das queimadas que cobre Teresina?"
        subtitle="Mostramos onde o satélite do INPE flagrou queimadas (2016–2026) em Teresina, Timon e cidades vizinhas, junto com a direção real do vento que traz a fumaça."
        sourceLabel="INPE Queimadas + Vento Open-Meteo"
        sourceHref="https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/anual/"
        updatedAt={activeData.updated_at}
        art={<QueimadasArt />}
        methodology={
          <>
            <p>
              <strong>Como o satélite conta queimadas:</strong> usamos o
              satélite oficial de referência do INPE (AQUA_M-T), o mesmo desde
              2016, para comparar um ano com o outro de forma justa. Queimadas
              muito pequenas em terreno baldio podem não aparecer.
            </p>
            <p>
              <strong>Direção do vento:</strong> no B-R-O Bró (setembro a
              dezembro), o vento sopra principalmente de{" "}
              <strong>Nordeste (NE)</strong> e empurra a fumaça para{" "}
              <strong>Sudoeste/Oeste (OSO)</strong> — levando fumaça das cidades
              vizinhas direto para dentro de Teresina e Timon.
            </p>
            <p>
              <strong>Aviso honesto:</strong> o ranking por zona mostra quais
              regiões ficam mais no caminho do vento das queimadas; não mede a
              poluição exata do ar (Teresina não tem rede pública de sensores de
              fumaça).
            </p>
          </>
        }
      />

      {/* Toggle de filtros no mobile para o Mapa de Queimadas abrir já na 1ª tela */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 md:hidden">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="btn-press hover-surface inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] shadow-[var(--glass-highlight)] backdrop-blur-md"
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal className="size-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
            <span>{mobileFiltersOpen ? "Ocultar filtros" : "Filtros e vento"}</span>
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
      <div className={`${mobileFiltersOpen ? "grid" : "hidden"} mb-3 grid-cols-1 gap-3 sm:grid-cols-2 md:grid lg:grid-cols-4`}>
        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Qual área mostrar</span>
          <select
            aria-label="Filtrar escopo dos focos"
            value={escopo}
            onChange={(e) =>
              setParams({
                escopo: e.target.value === "todos" ? null : e.target.value,
              })
            }
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--ink)] shadow-[var(--glass-highlight)] backdrop-blur-md"
          >
            <option value="todos">Teresina + Timon + Cidades vizinhas</option>
            <option value="teresina">Somente Teresina (PI)</option>
            <option value="timon">Somente Timon (MA)</option>
            <option value="entorno">Somente cidades vizinhas</option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Ano das queimadas</span>
          <select
            aria-label="Filtrar ano dos focos"
            value={anoMapa}
            onChange={(e) =>
              setParams({
                ano: e.target.value === "todos" ? null : e.target.value,
              })
            }
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--ink)] shadow-[var(--glass-highlight)] backdrop-blur-md"
          >
            <option value="todos">2024–2026 (últimos 3 anos)</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Época do ano</span>
          <select
            aria-label="Filtrar estação"
            value={periodo}
            onChange={(e) =>
              setParams({
                periodo: e.target.value === "todos" ? null : e.target.value,
              })
            }
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--ink)] shadow-[var(--glass-highlight)] backdrop-blur-md"
          >
            <option value="todos">Ano inteiro (Jan–Dez)</option>
            <option value="bro_bro">Somente B-R-O Bró (Set–Dez)</option>
            <option value="fora_bro">Fora do B-R-O Bró (Jan–Ago)</option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Direção do vento</span>
          <select
            aria-label="Escolher regime de vento"
            value={ventoMode}
            onChange={(e) =>
              setParams({
                vento: e.target.value === "bro_bro" ? null : e.target.value,
              })
            }
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--ink)] shadow-[var(--glass-highlight)] backdrop-blur-md"
          >
            <option value="bro_bro">B-R-O Bró (Set–Dez)</option>
            <option value="geral">Ano inteiro (2023–2026)</option>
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

      {/* Painel 1: Mapa de focos + Rosa dos Ventos — abre logo na primeira dobra */}
      <DataPanel
        title="Mapa de queimadas e direção do vento"
        subtitle="Cada ponto é uma queimada vista pelo satélite (2024–2026). As setas animadas mostram o vento real: no B-R-O Bró ele vem de Nordeste (NE) e leva a fumaça para Sudoeste/Oeste (OSO), passando por cima de Teresina."
        sourceCredit="INPE BDQueimadas (AQUA_M-T) + Open-Meteo Archive (2023–2026)"
        metricId="rosa_ventos"
        csvRows={mapCsvRows}
        exportSlug="teresina-mapa-queimadas-vento"
        testId="panel-mapa-queimadas"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_0.9fr]">
          <FireMapSvg
            geo={geo}
            focos={focosFiltrados}
            bbox={activeData.bbox_entorno}
            wind={windActive}
            onSelectFoco={(f) => setParams({ ficha: `mes:${f.mes}` })}
            onSelectZona={(z) => setParams({ ficha: `zona:${z}` })}
          />
          <WindRoseSvg
            wind={windActive}
            modeLabel={
              ventoMode === "geral"
                ? "Ano inteiro (2023–2026)"
                : "B-R-O Bró (Set–Dez)"
            }
          />
        </div>
      </DataPanel>

      {/* KPIs coloridos */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          className="card-surface min-w-0 border-t-2 p-4"
          style={{ borderTopColor: "var(--sem-rose)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Focos na região (2016–2026)</span>
            <Flame
              className="size-4 shrink-0 text-[var(--sem-rose)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--sem-rose)]">
            {formatInt(r.total_focos_serie)}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            THE: {formatInt(r.focos_teresina_serie)} · Timon:{" "}
            {formatInt(r.focos_timon_serie)} · Entorno:{" "}
            {formatInt(r.focos_entorno_serie)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setParams({ ficha: `ano:${r.ano_mais_recente.ano}` })}
          className="card-surface hover-card btn-press min-w-0 cursor-pointer border-t-2 p-4 text-left"
          style={{ borderTopColor: "var(--sem-amber)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Teresina em {r.ano_mais_recente.ano}</span>
            <Flame
              className="size-4 shrink-0 text-[var(--sem-amber)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--sem-amber)]">
            {formatInt(r.ano_mais_recente.teresina)} focos
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            Último foco: {formatDateBR(activeData.ultima_data_foco)} · 2025:{" "}
            {formatInt(r.ultimo_ano_completo.teresina)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setParams({ ficha: `mes:${r.pico_mes.mes}` })}
          className="card-surface hover-card btn-press min-w-0 cursor-pointer border-t-2 p-4 text-left"
          style={{ borderTopColor: "var(--sem-amber)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Concentração no B-R-O Bró</span>
            <Flame
              className="size-4 shrink-0 text-[var(--sem-amber)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--sem-amber)]">
            {formatPct(r.pct_focos_bro_bro)}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            Pico em {r.pico_mes.label}: {formatInt(r.pico_mes.total_regiao)}{" "}
            focos ({formatPct(r.pico_mes.pct_do_ano)})
          </p>
        </button>

        <div
          className="card-surface min-w-0 border-t-2 p-4"
          style={{ borderTopColor: "var(--accent)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Vento no B-R-O Bró</span>
            <Wind
              className="size-4 shrink-0 text-[var(--accent-ink)]"
              aria-hidden="true"
            />
          </div>
          <div className="kpi-value mt-2 text-[var(--accent-ink)]">
            {formatSetorPT(r.vento_predominante_bro)} →{" "}
            {formatSetorPT(activeData.rosa_ventos.bro_bro.transporte_para_setor)}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            Vem de Nordeste p/ Sudoeste/Oeste · vento médio{" "}
            {formatDec(r.vento_bro_vel_media_kmh)} km/h
          </p>
        </div>
      </div>

      {/* Painel 2: Série anual (2016–2026) + Sazonalidade mensal */}
      <DataPanel
        title="Queimadas por ano (2016–2026) e meses mais críticos"
        subtitle="Toque em qualquer ano ou mês para ver os detalhes."
        sourceCredit="INPE BDQueimadas — Satélite de Referência AQUA_M-T (2016–2026)"
        metricId="focos_inpe"
        csvRows={anualCsvRows}
        exportSlug="teresina-queimadas-serie-anual"
        testId="panel-serie-queimadas"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Anual empilhado */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--ink)]">
                Focos anuais (Teresina · Timon · Entorno)
              </span>
              <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                2016–2026
              </span>
            </div>
            <div className="space-y-1.5">
              {activeData.serie_anual.map((a) => {
                const wThe = (a.teresina / maxAnual) * 100;
                const wTim = (a.timon / maxAnual) * 100;
                const wEnt = (a.entorno / maxAnual) * 100;
                return (
                  <button
                    key={a.ano}
                    type="button"
                    data-testid={`ano-bar-${a.ano}`}
                    onClick={() => setParams({ ficha: `ano:${a.ano}` })}
                    className="hover-surface group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left"
                  >
                    <span className="w-11 shrink-0 font-mono-num text-xs font-semibold text-[var(--ink)]">
                      {a.ano}
                    </span>
                    <div className="flex h-4 flex-1 overflow-hidden rounded-md bg-[var(--glass-inner)]">
                      <div
                        style={{
                          width: `${wThe}%`,
                          backgroundColor: "var(--sem-rose)",
                        }}
                        title={`Teresina: ${a.teresina}`}
                      />
                      <div
                        style={{
                          width: `${wTim}%`,
                          backgroundColor: "var(--sem-amber)",
                        }}
                        title={`Timon: ${a.timon}`}
                      />
                      <div
                        style={{
                          width: `${wEnt}%`,
                          backgroundColor: "var(--accent)",
                          opacity: 0.72,
                        }}
                        title={`Entorno: ${a.entorno}`}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right font-mono-num text-xs text-[var(--ink-secondary)]">
                      <strong className="text-[var(--ink)]">{a.teresina}</strong>
                      /{a.total_regiao}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
              <div className="flex flex-wrap items-center gap-3 text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <i
                    className="inline-block size-2 rounded-full"
                    style={{ backgroundColor: "var(--sem-rose)" }}
                    aria-hidden="true"
                  />
                  Teresina
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i
                    className="inline-block size-2 rounded-full"
                    style={{ backgroundColor: "var(--sem-amber)" }}
                    aria-hidden="true"
                  />
                  Timon-MA
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i
                    className="inline-block size-2 rounded-full opacity-80"
                    style={{ backgroundColor: "var(--accent)" }}
                    aria-hidden="true"
                  />
                  Entorno
                </span>
              </div>
              <span>À direita: Teresina / Região</span>
            </div>
          </div>

          {/* Sazonalidade mensal */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--ink)]">
                Em quais meses queima mais (Jan–Dez)
              </span>
              <span className="font-mono-num text-[11px] text-[var(--sem-amber)]">
                B-R-O Bró em laranja
              </span>
            </div>
            <div className="grid grid-cols-12 items-end gap-1.5 pt-4">
              {activeData.serie_mensal.map((m) => {
                const h = Math.max(8, (m.total_regiao / maxMensal) * 168);
                return (
                  <button
                    key={m.mes}
                    type="button"
                    data-testid={`mes-bar-${m.mes}`}
                    onClick={() => setParams({ ficha: `mes:${m.mes}` })}
                    className="group flex cursor-pointer flex-col items-center gap-1 rounded-md py-1"
                    title={`${m.label}: ${m.total_regiao} focos na região (${m.teresina_total} em Teresina)`}
                  >
                    <span className="font-mono-num text-[9px] text-[var(--ink-muted)]">
                      {Math.round(m.pct_do_ano)}%
                    </span>
                    <div
                      className="w-full rounded-t-md transition-opacity group-hover:opacity-100"
                      style={{
                        height: `${h}px`,
                        backgroundColor: m.is_bro_bro
                          ? "var(--sem-amber)"
                          : "var(--accent)",
                        opacity: m.is_bro_bro ? 0.92 : 0.48,
                      }}
                    />
                    <span
                      className={`text-[10px] ${
                        m.is_bro_bro
                          ? "font-bold text-[var(--ink)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Outubro sozinho concentra{" "}
              <strong className="text-[var(--ink)]">
                {formatPct(r.pico_mes.pct_do_ano)}
              </strong>{" "}
              dos focos da série ({formatInt(r.pico_mes.teresina_total)} em
              Teresina e {formatInt(r.pico_mes.total_regiao)} na região). Clique
              em qualquer barra para inspecionar o mês.
            </p>
          </div>
        </div>
      </DataPanel>

      {/* Painel 3: Estimativa direcional de fumaça por zona + Municípios do entorno */}
      <DataPanel
        title="Quais zonas de Teresina ficam mais no caminho da fumaça?"
        subtitle="Cruzamos onde acontecem as queimadas no B-R-O Bró (2020–2026) com a direção para onde o vento sopra."
        sourceCredit="Cruzamento INPE BDQueimadas (2020–2026) × Open-Meteo Vento 10m"
        metricId="exposicao_fumaca"
        csvRows={zonasCsvRows}
        exportSlug="teresina-exposicao-direcional-fumaca"
        testId="panel-exposicao-zonas"
      >
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-[var(--sem-amber-soft)] p-3 text-xs leading-relaxed text-[var(--ink)]">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-[var(--sem-amber)]"
            aria-hidden="true"
          />
          <span>
            <strong>Aviso importante:</strong> este ranking mostra quais zonas
            ficam mais na rota do vento que traz fumaça das queimadas — não mede
            a poluição exata do ar (Teresina ainda não tem rede pública de
            sensores de fumaça).
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-2.5">
            {activeData.exposicao_direcional_zonas.map((z, idx) => (
              <button
                key={z.zona}
                type="button"
                data-testid={`zona-smoke-${z.zona}`}
                onClick={() => setParams({ ficha: `zona:${z.zona}` })}
                className="hover-surface btn-press flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3.5 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-[var(--accent-ink)]">
                      #{idx + 1}
                    </span>
                    <span className="font-display text-sm font-bold text-[var(--ink)]">
                      Zona {z.zona}
                    </span>
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
                      {z.nivel_exposicao}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[var(--ink-muted)]">
                    <span>
                      {plural(z.focos_barlavento_bro, "foco", "focos")} na
                      direção de onde vem o vento
                    </span>
                    <span>·</span>
                    <span>{formatInt(z.focos_ate_15km_bro)} em até 15 km</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${z.indice_direcional}%`,
                        backgroundColor:
                          z.indice_direcional >= 90
                            ? "var(--sem-rose)"
                            : "var(--sem-amber)",
                      }}
                    />
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <span className="font-mono-num text-sm font-bold text-[var(--ink)]">
                    {formatDec(z.indice_direcional, 1)}
                  </span>
                  <ChevronRight
                    className="size-4 text-[var(--ink-muted)]"
                    aria-hidden="true"
                  />
                </div>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-4">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-[var(--ink)]">
              <Compass
                className="size-4 text-[var(--accent-ink)]"
                aria-hidden="true"
              />
              <span>Cidades vizinhas com mais queimadas (2016–2026)</span>
            </div>
            <div className="mt-3 divide-y divide-[var(--border)] text-xs">
              {activeData.municipios_bbox.slice(0, 8).map((m) => (
                <div
                  key={`${m.municipio}-${m.estado}`}
                  className="flex items-start justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="break-words font-semibold text-[var(--ink)]">
                      {m.municipio}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {m.estado} · média {formatDec(m.media_anual, 1)}/ano
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-num font-bold text-[var(--ink)]">
                    {plural(m.focos_total, "foco", "focos")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DataPanel>

      {/* Resumo editorial no final (padrão da Rede Teresinapédia) */}
      <InsightsSummary
        sourceCredit="INPE BDQueimadas (2016–2026) + Open-Meteo Archive (2023–2026)"
        exportName="teresina-queimadas-vento-resumo"
      >
        <p>
          Entre {activeData.periodo_focos[0]} e {activeData.periodo_focos[1]}, o
          satélite de referência do INPE registrou{" "}
          <span className="hl-mark">
            {formatInt(r.total_focos_serie)} focos
          </span>{" "}
          no cinturão imediato de Teresina: apenas{" "}
          <span className="hl-mark">
            {formatInt(r.focos_teresina_serie)} dentro de Teresina
          </span>{" "}
          contra{" "}
          <span className="hl-mark">
            {formatPct(r.pct_focos_fora_teresina)} fora dos limites da capital
          </span>{" "}
          (incluindo {formatInt(r.focos_timon_serie)} em Timon-MA e{" "}
          {formatInt(r.focos_entorno_serie)} no entorno). Em 2026, Teresina
          chegou a{" "}
          <span className="hl-mark">
            {r.ano_mais_recente.teresina} focos
          </span>{" "}
          — o maior patamar da capital desde 2017.
        </p>
        <p>
          <span className="hl-mark">
            {formatPct(r.pct_focos_bro_bro)} de todas as queimadas
          </span>{" "}
          se concentram nos 4 meses do B-R-O Bró (pico em{" "}
          <span className="hl-mark">
            {r.pico_mes.label}, com {formatPct(r.pico_mes.pct_do_ano)} do ano
          </span>
          ), exatamente quando o vento real de superfície gira para{" "}
          <span className="hl-mark">
            {activeData.rosa_ventos.bro_bro.setor_predominante_nome} / Leste
          </span>{" "}
          e empurra fumaça no sentido{" "}
          <span className="hl-mark">{r.vento_bro_empurra_para}</span>.
        </p>
      </InsightsSummary>

      {/* Ficha clicável (?ficha=zona:... | mes:... | ano:...) */}
      {fichaDetail?.kind === "zona" && (
        <DetailModal
          title={`Zona ${fichaDetail.data.zona} — Exposição direcional`}
          subtitle="Estimativa geométrica (vento de superfície Open-Meteo × focos INPE 2020–2026)"
          onClose={() => setParams({ ficha: null })}
        >
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <div className="text-xs text-[var(--ink-muted)]">
                  Índice direcional
                </div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--ink)]">
                  {formatDec(fichaDetail.data.indice_direcional, 1)} / 100
                </div>
                <div className="text-xs text-[var(--ink-secondary)]">
                  Exposição {fichaDetail.data.nivel_exposicao}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <div className="text-xs text-[var(--ink-muted)]">
                  Focos na rota do vento (B-R-O Bró)
                </div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--ink)]">
                  {formatInt(fichaDetail.data.focos_barlavento_bro)}
                </div>
                <div className="text-xs text-[var(--ink-secondary)]">
                  {formatInt(fichaDetail.data.focos_ate_15km_bro)} em até 15 km
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Dos {formatInt(fichaDetail.data.focos_barlavento_bro)} focos na
              direção de onde sopra o vento do B-R-O Bró (NE/Leste),{" "}
              <strong className="text-[var(--ink)]">
                {formatInt(fichaDetail.data.barlavento_entorno)}
              </strong>{" "}
              estão em municípios vizinhos a Leste/Nordeste (como Altos, José de
              Freitas e Demerval Lobão) e{" "}
              <strong className="text-[var(--ink)]">
                {formatInt(fichaDetail.data.barlavento_teresina)}
              </strong>{" "}
              dentro de Teresina.
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              {activeData.nota_metodologica_fumaca}
            </p>
          </div>
        </DetailModal>
      )}

      {fichaDetail?.kind === "mes" && (
        <DetailModal
          title={`${fichaDetail.data.label} — Sazonalidade de queimadas (2016–2026)`}
          subtitle={
            fichaDetail.data.is_bro_bro
              ? "Mês integrante do B-R-O Bró · Satélite de Referência INPE"
              : "Período fora do B-R-O Bró · Satélite de Referência INPE"
          }
          onClose={() => setParams({ ficha: null })}
        >
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <div className="text-xs text-[var(--ink-muted)]">
                  Total na região (11 anos)
                </div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--ink)]">
                  {formatInt(fichaDetail.data.total_regiao)}
                </div>
                <div className="text-xs text-[var(--ink-secondary)]">
                  {formatPct(fichaDetail.data.pct_do_ano)} do total anual
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <div className="text-xs text-[var(--ink-muted)]">
                  Teresina (média mensal)
                </div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--ink)]">
                  {formatDec(fichaDetail.data.media_anual_teresina, 1)} / ano
                </div>
                <div className="text-xs text-[var(--ink-secondary)]">
                  {formatInt(fichaDetail.data.teresina_total)} focos somados
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[var(--ink-muted)]">Teresina</div>
                <div className="mt-1 font-mono-num text-sm font-bold text-[var(--sem-rose)]">
                  {formatInt(fichaDetail.data.teresina_total)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[var(--ink-muted)]">Timon-MA</div>
                <div className="mt-1 font-mono-num text-sm font-bold text-[var(--sem-amber)]">
                  {formatInt(fichaDetail.data.timon_total)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[var(--ink-muted)]">Entorno</div>
                <div className="mt-1 font-mono-num text-sm font-bold text-[var(--accent-ink)]">
                  {formatInt(fichaDetail.data.entorno_total)}
                </div>
              </div>
            </div>
          </div>
        </DetailModal>
      )}

      {fichaDetail?.kind === "ano" && (
        <DetailModal
          title={`Balanço de queimadas — ${fichaDetail.data.ano}`}
          subtitle={
            fichaDetail.data.parcial
              ? `Ano em andamento (até ${formatDateBR(activeData.ultima_data_foco)}) · Satélite de Referência INPE`
              : "Ano completo consolidado · Satélite de Referência INPE"
          }
          onClose={() => setParams({ ficha: null })}
        >
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <div className="text-xs text-[var(--ink-muted)]">
                  Focos em Teresina
                </div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--ink)]">
                  {formatInt(fichaDetail.data.teresina)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <div className="text-xs text-[var(--ink-muted)]">
                  Total na região
                </div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--ink)]">
                  {formatInt(fichaDetail.data.total_regiao)}
                </div>
                <div className="text-xs text-[var(--ink-secondary)]">
                  {formatPct(fichaDetail.data.pct_bro_bro)} no B-R-O Bró
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[var(--ink-muted)]">Timon (MA)</div>
                <div className="mt-1 font-mono-num font-bold text-[var(--ink)]">
                  {plural(fichaDetail.data.timon, "foco", "focos")}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[var(--ink-muted)]">Entorno imediato</div>
                <div className="mt-1 font-mono-num font-bold text-[var(--ink)]">
                  {plural(fichaDetail.data.entorno, "foco", "focos")}
                </div>
              </div>
            </div>
            {fichaDetail.data.ano >= 2024 && (
              <button
                type="button"
                onClick={() =>
                  setParams({ ano: String(fichaDetail.data.ano), ficha: null })
                }
                className="btn-press inline-flex min-h-10 cursor-pointer items-center rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white"
              >
                Filtrar mapa para {fichaDetail.data.ano}
              </button>
            )}
          </div>
        </DetailModal>
      )}
    </div>
  );
}
