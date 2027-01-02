"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  Info,
  LocateFixed,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { OnibusDataset, TeresinaGeoDataset } from "@/lib/types";
import {
  bairroMotivoSemRanking,
  computePercentileRank,
  filterBairrosOnibus,
  findBairroByFicha,
  findNearestStops,
  fmtDateBR,
  fmtInt,
  fmtNum,
  fmtPct,
  isInsideTeresinaBounds,
  normalizeText,
  osmFeatureUrl,
  pluralize,
  type NearestStopResult,
  type OnibusMapMetric,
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
import { OnibusArt } from "./InfraArts";
import { OnibusMap } from "./OnibusMap";
import { OnibusScatterChart } from "./OnibusScatterChart";
import { ShareCardTrigger } from "./ShareCard";
import { MetricIcon } from "./ui/MetricIcons";

const ZONAS = ["Centro", "Norte", "Leste", "Sul", "Sudeste"];
const FAIXAS = ["Crítica", "Alta", "Moderada", "Menor exposição"];

function faixaBadgeClass(faixa: string): string {
  if (faixa === "Crítica") return "badge-rose";
  if (faixa === "Alta") return "badge-amber";
  if (faixa === "Moderada") return "badge-accent";
  return "badge-emerald";
}

function abrigoTextoSimples(abrigo: "sim" | "nao" | "nao_informado"): string {
  if (abrigo === "sim") return "Com abrigo";
  if (abrigo === "nao") return "Sem abrigo";
  return "Sem registro";
}

export function OnibusClient({
  data,
  geo,
}: {
  data: OnibusDataset;
  geo: TeresinaGeoDataset;
}) {
  const { query, change, clear } = useQuery();
  const [showAllRows, setShowAllRows] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [nearest, setNearest] = useState<{
    stops: NearestStopResult[];
    bairroNome: string | null;
  } | null>(null);

  const r = data.resumo;
  const zona = query.get("zona") ?? "";
  const faixa = query.get("faixa") ?? "";
  const busca = query.get("busca") ?? "";
  const apenasSemOsm = query.get("sem_osm") === "1";
  const fichaId = query.get("ficha") ?? "";
  const stress = query.get("stress") === "1";

  const camadaRaw = query.get("camada");
  const camada: OnibusMapMetric =
    camadaRaw === "densidade_paradas_km2" ||
    camadaRaw === "ponto_onibus_pct" ||
    camadaRaw === "temp_superficie_c" ||
    camadaRaw === "calcada_livre_pct" ||
    camadaRaw === "rampa_pct" ||
    camadaRaw === "indice_espera_sol"
      ? camadaRaw
      : "indice_espera_sol";

  const filteredBairros = filterBairrosOnibus(data, {
    zona,
    faixa,
    busca,
    apenasSemParadaOsm: apenasSemOsm,
    ordenarPor: camada,
    stress,
  });

  // Sugestões instantâneas no buscador do topo (lista leve de 123 itens)
  const qNorm = normalizeText(busca);
  const quickSuggestions = qNorm
    ? data.bairros
        .filter((b) => normalizeText(`${b.nome} ${b.zona}`).includes(qNorm))
        .slice(0, 5)
    : [];

  const selectedBairro = findBairroByFicha(data, fichaId, stress);
  const selectedStops = selectedBairro
    ? data.paradas.filter((p) => p.bairro_id === selectedBairro.id)
    : [];
  const selectedTerminals = selectedBairro
    ? data.terminais.filter((p) => p.bairro_id === selectedBairro.id)
    : [];

  const hasFilters = Boolean(zona || faixa || busca || apenasSemOsm);
  const recorteTexto = [
    zona ? `Zona ${zona}` : "Todas as 5 zonas",
    faixa ? `Faixa ${faixa}` : null,
    apenasSemOsm ? "Somente bairros sem parada OSM" : null,
    busca ? `Busca: "${busca}"` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const visibleRows = showAllRows
    ? filteredBairros
    : filteredBairros.slice(0, 20);

  const eligibleScores = useMemo(
    () =>
      data.bairros
        .filter((b) => b.elegivel_ranking && b.indice_espera_sol !== null)
        .map((b) => b.indice_espera_sol as number),
    [data.bairros],
  );
  const selectedPercentile = selectedBairro?.indice_espera_sol !== null && selectedBairro
    ? computePercentileRank(
        eligibleScores,
        selectedBairro.indice_espera_sol,
        true,
      )
    : null;
  const selectedMotivoSemRanking = selectedBairro
    ? bairroMotivoSemRanking(selectedBairro)
    : null;

  function handleLocateMe() {
    setGeoError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Seu navegador não oferece geolocalização.");
      return;
    }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoBusy(false);
        const { latitude, longitude } = pos.coords;
        if (!isInsideTeresinaBounds(latitude, longitude)) {
          setNearest(null);
          setGeoError(
            "Sua localização está fora da área urbana de Teresina. Use a busca acima para escolher qualquer bairro.",
          );
          return;
        }
        const stops = findNearestStops(
          latitude,
          longitude,
          data.paradas,
          data.terminais,
          5,
        );
        const closest = stops[0] ?? null;
        setNearest({
          stops,
          bairroNome: closest?.bairro ?? null,
        });
        if (closest) {
          change({ ficha: closest.bairro_id });
        }
      },
      () => {
        setGeoBusy(false);
        setGeoError(
          "Permissão de localização negada ou indisponível. Digite seu bairro na busca acima.",
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  }

  const bairrosCsv: Row[] = filteredBairros.map((b) => ({
    ibge_bairro_id: b.id,
    bairro: b.nome,
    zona: b.zona,
    populacao_2022: b.populacao,
    area_km2: b.area_km2,
    indice_espera_sol: b.indice_espera_sol,
    faixa_exposicao: b.faixa_exposicao,
    temp_superficie_c: b.temp_superficie_c,
    arborizacao_ibge_pct: b.arborizacao_pct,
    calcada_ibge_pct: b.calcada_pct,
    calcada_livre_ibge_pct: b.calcada_livre_pct,
    rampa_pcd_ibge_pct: b.rampa_pct,
    idosos_60plus_pct: b.pct_idosos_60plus,
    ponto_onibus_ibge_pct: b.ponto_onibus_pct,
    paradas_osm: b.paradas_osm,
    terminais_osm: b.terminais_osm,
    densidade_paradas_km2: b.densidade_paradas_km2,
    paradas_por_10k_hab: b.paradas_por_10k_hab,
    abrigo_sim_osm: b.abrigo_sim,
    abrigo_nao_osm: b.abrigo_nao,
    abrigo_nao_informado_osm: b.abrigo_nao_informado,
  }));

  const zonasCsv: Row[] = data.zonas.map((z) => ({
    zona: z.zona,
    bairros: z.bairros_count,
    bairros_sem_parada_osm: z.bairros_sem_parada_osm,
    populacao: z.populacao,
    area_km2: z.area_km2,
    paradas_osm: z.paradas_osm,
    terminais_osm: z.terminais_osm,
    densidade_paradas_km2: z.densidade_paradas_km2,
    paradas_por_10k_hab: z.paradas_por_10k_hab,
    abrigo_sim_osm: z.abrigo_sim,
    sem_abrigo_registrado_pct: z.sem_abrigo_registrado_pct,
    ponto_onibus_ibge_pct: z.ponto_onibus_pct,
    arborizacao_ibge_pct: z.arborizacao_pct,
    calcada_livre_ibge_pct: z.calcada_livre_pct,
    rampa_pcd_ibge_pct: z.rampa_pct,
    temp_superficie_c: z.temp_superficie_c,
    indice_espera_sol: z.indice_espera_sol,
  }));

  const rotasCsv: Row[] = data.rotas.map((rt) => ({
    osm_id: rt.osm_id,
    ref: rt.ref,
    nome: rt.nome,
    operador: rt.operador,
    origem: rt.origem,
    destino: rt.destino,
  }));

  const piorZona = [...data.zonas].sort(
    (a, b) => (b.indice_espera_sol ?? 0) - (a.indice_espera_sol ?? 0),
  )[0];

  return (
    <div className="pb-4">
      {stress && <StressBanner onDisable={() => change({ stress: null })} />}

      <PageIntro
        editionLabel="Especial #03 · Luz e Linha / Mobilidade Urbana & Calor"
        title="Cadê o ônibus em Teresina — e onde esperar no ponto significa fritar no sol?"
        subtitle="Mapeamento das paradas de ônibus registradas no OpenStreetMap cruzado com calçadas, rampas e entorno do IBGE (Censo 2022) e temperatura real do solo por satélite Landsat 9."
        sourceLabel="Dados abertos OSM + IBGE 2022 + Landsat 9"
        sourceHref="https://www.openstreetmap.org/"
        updatedLabel={fmtDateBR(data.updated_at)}
        art={<OnibusArt />}
        methodology={
          <>
            <p>
              Reunimos todas as paradas e terminais de ônibus mapeados no
              OpenStreetMap dentro de Teresina e ligamos cada coordenada aos{" "}
              <strong>123 bairros oficiais do IBGE</strong> por cruzamento
              geográfico (descartando pontos fora da malha urbana, como
              Timon-MA).
            </p>
            <p>
              O índice <strong>Esperar Ônibus no Sol (0–100)</strong> combina{" "}
              <strong>40%</strong> temperatura do solo Landsat 9 (passagem limpa
              no B-R-O Bró), <strong>30%</strong> déficit de árvores IBGE,{" "}
              <strong>20%</strong> baixa presença de ponto de ônibus na quadra
              (IBGE) e <strong>10%</strong> baixa densidade de paradas OSM.
            </p>
            <p>
              <strong>Transparência sobre o mapa colaborativo:</strong> no OSM,
              &ldquo;sem registro&rdquo; significa que nenhum voluntário
              preencheu se a parada tem cobertura ou não — não prova falta
              física de abrigo.
            </p>
          </>
        }
      />

      {/* Buscador aberto de bairro + botão opt-in "Perto de mim" (sempre visível) */}
      <section
        aria-label="Busca rápida de bairro e paradas próximas"
        className="mb-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-[var(--glass-highlight)] backdrop-blur-md sm:p-3.5"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              enterKeyHint="search"
              aria-label="Buscar bairro de Teresina"
              className="field-input field-input-search"
              placeholder="Digite seu bairro (ex.: Redenção, Dirceu, Promorar, Mocambinho…)"
              value={busca}
              onChange={(e) => change({ busca: e.target.value || null }, true)}
            />
          </div>
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={geoBusy}
            className="btn-primary text-xs"
          >
            <LocateFixed className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{geoBusy ? "Localizando…" : "Perto de mim"}</span>
          </button>
        </div>

        {quickSuggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
              Abrir ficha:
            </span>
            {quickSuggestions.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => change({ ficha: b.id })}
                className="min-h-[36px] rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-[26px]"
              >
                {b.nome} · {b.zona}
              </button>
            ))}
          </div>
        )}

        {geoError && (
          <p
            role="status"
            className="mt-2 rounded-lg border border-[var(--amber-border)] bg-[var(--amber-bg)] px-3 py-2 text-xs text-[var(--amber-ink)]"
          >
            {geoError}
          </p>
        )}

        {nearest && (
          <div className="mt-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-display text-xs font-bold text-[var(--ink)]">
                  5 paradas/terminais OSM mais próximos de você
                  {nearest.bairroNome ? ` (${nearest.bairroNome})` : ""}
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)]">
                  Distância em linha reta baseada no OSM — sem horário nem GPS
                  em tempo real do Inthegra.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNearest(null)}
                aria-label="Fechar paradas próximas"
                className="btn-ghost min-h-[44px] min-w-[44px] px-2 sm:min-h-[32px] sm:min-w-[32px]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs">
              {nearest.stops.map((st) => (
                <li
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-solid)] px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--ink)]">
                      {st.nome ??
                        (st.tipo === "terminal"
                          ? "Terminal sem nome"
                          : "Parada sem nome")}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[var(--ink-muted)]">
                      {st.bairro} · {abrigoTextoSimples(st.abrigo)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono-num text-[11px]">
                    <span className="font-bold text-[var(--ink)]">
                      {fmtInt(st.distanceM)} m (~{st.walkMinutes} min)
                    </span>
                    <a
                      href={osmFeatureUrl(st.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[var(--accent-ink)] underline underline-offset-2"
                    >
                      <span>OSM</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Toggle de filtros secundários no mobile */}
      <div className="mb-2.5 flex items-center justify-between gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="btn-ghost text-xs"
          aria-expanded={mobileFiltersOpen}
        >
          <SlidersHorizontal
            className="size-3.5 text-[var(--accent-ink)]"
            aria-hidden="true"
          />
          <span>
            {mobileFiltersOpen ? "Ocultar filtros" : "Mais filtros"}
          </span>
        </button>
        <CopyLinkButton label="Link" />
      </div>

      {/* Filtros secundários sincronizados via URL */}
      <section
        aria-label="Filtros de ônibus e calor por bairro"
        className={`${mobileFiltersOpen ? "grid" : "hidden"} mb-3 grid-cols-1 gap-3 sm:grid-cols-2 md:grid lg:grid-cols-3`}
      >
        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Zona da cidade</span>
          <select
            className="field-select"
            aria-label="Zona da cidade"
            value={zona}
            onChange={(e) => change({ zona: e.target.value || null })}
          >
            <option value="">Todas as zonas (123 bairros)</option>
            {ZONAS.map((z) => (
              <option key={z} value={z}>
                Zona {z}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <span>Faixa de exposição solar</span>
          <select
            className="field-select"
            aria-label="Faixa de exposição solar"
            value={faixa}
            onChange={(e) => change({ faixa: e.target.value || null })}
          >
            <option value="">Todas as faixas</option>
            {FAIXAS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>

        <div className="flex min-w-0 flex-col justify-end gap-1.5">
          <span className="text-xs font-semibold text-[var(--ink-secondary)]">
            Lacunas de mapeamento aberto
          </span>
          <button
            type="button"
            aria-pressed={apenasSemOsm}
            onClick={() => change({ sem_osm: apenasSemOsm ? null : "1" })}
            className={`min-h-[44px] rounded-[10px] border px-3 text-left text-xs font-semibold transition-colors md:min-h-[42px] ${
              apenasSemOsm
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--glass-highlight)] backdrop-blur-md"
            }`}
          >
            {apenasSemOsm
              ? `Mostrando só sem parada OSM (${r.bairros_sem_parada_osm})`
              : "Filtrar bairros sem parada OSM"}
          </button>
        </div>
      </section>

      <div className="hidden md:block">
        <ActiveFilterBar
          summary={`${recorteTexto} · ${pluralize(filteredBairros.length, "bairro", "bairros")}`}
          hasFilters={hasFilters}
          onClear={() => clear(stress ? ["stress"] : [])}
        />
      </div>

      {/* Painel 1: Mapa Coroplético dos 123 Bairros (Sol do Dia × Caminhada) */}
      <Panel
        title="Mapa de Teresina: sol na espera, caminhada até o ponto e paradas"
        subtitle="Alterne entre Sol do Dia e Caminhada até o Ponto (calçada livre e rampas PCD). Ao escolher um bairro, o mapa aproxima e as paradas locais viram pontos clicáveis."
        source="OpenStreetMap + IBGE Censo 2022 + NASA/USGS Landsat 9 (10/09/2025)"
        metric={
          camada === "calcada_livre_pct" || camada === "rampa_pct"
            ? "caminhada_ponto"
            : "espera_sol"
        }
        rows={bairrosCsv}
        exportSlug="teresina-mapa-onibus-calor"
      >
        <OnibusMap
          geo={geo}
          bairros={data.bairros}
          paradas={data.paradas}
          terminais={data.terminais}
          metric={camada}
          selectedZona={zona}
          selectedBairroId={selectedBairro?.id ?? null}
          onMetricChange={(next) =>
            change({ camada: next === "indice_espera_sol" ? null : next })
          }
          onSelectBairro={(id) => change({ ficha: id || null })}
        />
      </Panel>

      {/* 4 KPIs humanizados */}
      <section
        aria-label="Resumo de mobilidade e exposição solar"
        className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div
          className="kpi-card border-t-2"
          style={{ borderTopColor: "var(--accent)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Paradas mapeadas (OSM)</span>
            <MetricIcon
              name="bus"
              className="size-4 text-[var(--accent-ink)]"
            />
          </div>
          <div className="kpi-num mt-2 text-[var(--accent-ink)]">
            {fmtInt(r.total_paradas_osm)}
          </div>
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
            + {fmtInt(r.total_terminais_osm)} registros de terminal ·{" "}
            {r.bairros_sem_parada_osm} zerados
          </p>
        </div>

        <div
          className="kpi-card border-t-2"
          style={{ borderTopColor: "var(--amber)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Sem abrigo registrado (OSM)</span>
            <MetricIcon
              name="sun"
              className="size-4 text-[var(--amber-ink)]"
            />
          </div>
          <div className="kpi-num mt-2 text-[var(--amber-ink)]">
            {fmtPct(r.sem_abrigo_registrado_pct, 1)}
          </div>
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
            {fmtInt(r.abrigo_sim)} com abrigo · {fmtInt(r.abrigo_nao)} sem ·{" "}
            {fmtInt(r.abrigo_nao_informado)} sem registro
          </p>
        </div>

        <div
          className="kpi-card border-t-2"
          style={{ borderTopColor: "var(--emerald)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Calçada livre de obstáculos</span>
            <MetricIcon
              name="map"
              className="size-4 text-[var(--emerald)]"
            />
          </div>
          <div className="kpi-num mt-2 text-[var(--emerald)]">
            {fmtPct(r.calcada_livre_ibge_pct, 1)}
          </div>
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
            Rampas PCD: {fmtPct(r.rampa_ibge_pct, 1)} · Ponto IBGE:{" "}
            {fmtPct(r.ponto_onibus_ibge_pct, 1)}
          </p>
        </div>

        <div
          className="kpi-card border-t-2"
          style={{ borderTopColor: "var(--rose)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <span>Exposição solar crítica</span>
            <MetricIcon
              name="flame"
              className="size-4 text-[var(--rose-ink)]"
            />
          </div>
          <div className="kpi-num mt-2 text-[var(--rose-ink)]">
            {r.bairros_exposicao_critica} bairros
          </div>
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
            {fmtInt(r.populacao_exposicao_critica)} moradores (≥ 70/100)
          </p>
        </div>
      </section>

      {/* Painel 2: Comparativo por Zona */}
      <Panel
        title="Desigualdade por zona: onde falta sombra, calçada livre e ponto?"
        subtitle="Clique em qualquer zona para filtrar o mapa, os quadrantes e o ranking de bairros."
        source="OpenStreetMap + IBGE Censo 2022 + NASA/USGS Landsat 9"
        metric="cobertura_onibus"
        rows={zonasCsv}
        exportSlug="teresina-onibus-por-zona"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {data.zonas.map((z) => {
            const active = zona === z.zona;
            return (
              <button
                key={z.zona}
                type="button"
                aria-pressed={active}
                onClick={() => change({ zona: active ? null : z.zona })}
                className={`interactive-row flex flex-col justify-between rounded-xl border p-3.5 text-left ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-[var(--ink)]">
                    {z.zona}
                  </span>
                  <span className="badge font-mono-num">
                    {fmtNum(z.indice_espera_sol, 1)}
                  </span>
                </div>

                <dl className="mt-3 space-y-1.5 font-mono-num text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Paradas OSM</dt>
                    <dd className="font-semibold text-[var(--ink)]">
                      {fmtInt(z.paradas_osm)} (
                      {fmtNum(z.densidade_paradas_km2, 1)}/km²)
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Ponto IBGE</dt>
                    <dd className="font-semibold text-[var(--ink)]">
                      {fmtPct(z.ponto_onibus_pct, 2)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Calç. livre</dt>
                    <dd className="font-semibold text-[var(--ink)]">
                      {fmtPct(z.calcada_livre_pct, 1)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Calor solo</dt>
                    <dd className="font-semibold text-[var(--amber-ink)]">
                      {z.temp_superficie_c !== null
                        ? `${fmtNum(z.temp_superficie_c, 1)} °C`
                        : "—"}
                    </dd>
                  </div>
                </dl>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Painel 3: Gráfico Analítico de 4 Quadrantes (Calor × Sombra) */}
      <Panel
        title="Calor × Sombra: quais bairros combinam menos árvore e solo mais quente?"
        subtitle="Cada círculo é um dos 119 bairros elegíveis de Teresina. Use os filtros acima para isolar o quadrante mais castigado pelo sol."
        source="IBGE Censo 2022 (Arborização) + NASA/USGS Landsat 9 (Temperatura do solo)"
        metric="espera_sol"
        rows={bairrosCsv}
        exportSlug="teresina-quadrantes-calor-arborizacao"
      >
        <OnibusScatterChart
          bairros={data.bairros}
          selectedZona={zona}
          selectedBairroId={selectedBairro?.id ?? null}
          onSelectBairro={(id) => change({ ficha: id })}
        />
      </Panel>

      {/* Painel 4: Ranking Esperar Ônibus no Sol */}
      <Panel
        title="Ranking “Esperar Ônibus no Sol” por bairro"
        subtitle="Clique em qualquer bairro para abrir sua ficha completa com caminhada, paradas OSM, sombra IBGE e temperatura Landsat 9."
        source="Landsat 9 + IBGE Censo 2022 + OpenStreetMap"
        metric="espera_sol"
        rows={bairrosCsv}
        exportSlug="teresina-ranking-esperar-onibus-no-sol"
        headerRight={
          <span className="badge">
            {pluralize(filteredBairros.length, "bairro", "bairros")}
          </span>
        }
      >
        {visibleRows.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 text-center text-sm text-[var(--ink-secondary)]">
            Nenhum bairro encontrado para os filtros aplicados.
          </div>
        ) : (
          <div className="space-y-2">
            {visibleRows.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                data-bairro-row={b.id}
                onClick={() => change({ ficha: b.id })}
                className={`interactive-row flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-left ${
                  selectedBairro?.id === b.id
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)]"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="font-mono-num mt-0.5 w-7 shrink-0 text-xs font-semibold text-[var(--ink-muted)]">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="min-w-0 break-words font-display text-sm font-bold text-[var(--ink)]"
                        title={b.nome}
                      >
                        {b.nome}
                      </span>
                      <span className="badge">{b.zona}</span>
                      <span
                        className={`badge ${faixaBadgeClass(b.faixa_exposicao)}`}
                      >
                        {b.faixa_exposicao}
                      </span>
                      {b.isStressSynthetic && (
                        <span className="badge badge-amber">Stress UI</span>
                      )}
                    </div>
                    <p className="mt-1 font-mono-num text-[11.5px] text-[var(--ink-muted)]">
                      {pluralize(b.populacao, "morador", "moradores")} · Solo{" "}
                      {b.temp_superficie_c !== null
                        ? `${fmtNum(b.temp_superficie_c, 1)} °C`
                        : "—"}{" "}
                      · Arbor. {fmtPct(b.arborizacao_pct, 1)} · Calç. livre{" "}
                      {fmtPct(b.calcada_livre_pct, 1)} · OSM{" "}
                      {pluralize(b.paradas_osm, "parada", "paradas")}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="font-mono-num text-base font-bold text-[var(--ink)]">
                    {b.indice_espera_sol !== null
                      ? fmtNum(b.indice_espera_sol, 1)
                      : "—"}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    score / 100
                  </div>
                </div>
              </button>
            ))}

            {filteredBairros.length > 20 && (
              <div className="pt-2 text-center" data-skip="1">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setShowAllRows((v) => !v)}
                >
                  {showAllRows
                    ? "Recolher para os 20 primeiros"
                    : `Ver todos os ${filteredBairros.length} bairros`}
                </button>
              </div>
            )}
          </div>
        )}
      </Panel>

      {/* Painel 5: Rotas OSM mapeadas */}
      <Panel
        title="Linhas de ônibus mapeadas no OpenStreetMap"
        subtitle="Trajetos completos registrados por voluntários no mapa aberto — reflexo da falta de arquivo oficial aberto (GTFS, o padrão mundial de horários e rotas de ônibus) em Teresina."
        source="OpenStreetMap (Overpass API)"
        metric="cobertura_onibus"
        rows={rotasCsv}
        exportSlug="teresina-rotas-onibus-osm"
        headerRight={
          <span className="badge badge-amber">
            {pluralize(data.rotas.length, "linha mapeada", "linhas mapeadas")}
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {data.rotas.map((rt) => (
            <div
              key={rt.osm_id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="badge badge-accent font-mono-num">
                  {rt.ref ? `Linha ${rt.ref}` : "Sem código"}
                </span>
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  OSM #{rt.osm_id}
                </span>
              </div>
              <h3 className="mt-2 break-words font-display text-sm font-bold text-[var(--ink)]">
                {rt.nome}
              </h3>
              <dl className="mt-2 space-y-1 text-xs text-[var(--ink-secondary)]">
                <div>
                  <span className="text-[var(--ink-muted)]">Operador: </span>
                  {rt.operador ?? "Não informado no OSM"}
                </div>
                {(rt.origem || rt.destino) && (
                  <div>
                    <span className="text-[var(--ink-muted)]">Trajeto: </span>
                    {rt.origem ?? "—"} → {rt.destino ?? "—"}
                  </div>
                )}
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--ink-muted)]">
          {data.transparencia.osm_ressalva}
        </p>
      </Panel>

      {/* Aviso transparente sobre Inthegra / STRANS / Subsídios */}
      <section
        aria-label="Transparência sobre dados do Inthegra e STRANS"
        className="mb-6 rounded-2xl border p-4 text-xs leading-relaxed backdrop-blur-md sm:text-sm"
        style={{
          borderColor: "var(--amber-border)",
          backgroundColor: "var(--amber-bg)",
        }}
      >
        <div className="flex items-start gap-2.5">
          <Info
            className="mt-0.5 size-4 shrink-0"
            style={{ color: "var(--amber-ink)" }}
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-1.5 text-[var(--ink-secondary)]">
            <div className="font-display text-sm font-bold text-[var(--ink)]">
              Transparência de dados: Sem API aberta de GPS em tempo real do
              Inthegra
            </div>
            <p>{data.transparencia.gps_tempo_real_resumo}</p>
            <p>{data.transparencia.subsidios_resumo}</p>
          </div>
        </div>
      </section>

      {/* Resumo editorial */}
      <SummaryCard
        exportName="teresina-resumo-onibus-calor"
        sourceCredit="OpenStreetMap (Overpass) + IBGE Censo 2022 + NASA/USGS Landsat 9"
      >
        <p>
          Dentro dos <span className="hl-mark">123 bairros oficiais</span> de
          Teresina, o OpenStreetMap registra{" "}
          <span className="hl-mark">
            {fmtInt(r.total_paradas_osm)} paradas de ônibus
          </span>{" "}
          — mas{" "}
          <span className="hl-mark">
            {r.bairros_sem_parada_osm} bairros não têm nenhuma parada mapeada
          </span>{" "}
          e apenas{" "}
          <span className="hl-mark">
            {fmtInt(r.abrigo_sim)} paradas ({fmtPct(r.abrigo_sim_pct, 1)})
          </span>{" "}
          têm cobertura confirmada no mapa aberto (o restante aguarda
          preenchimento voluntário).
        </p>
        <p>
          No Censo 2022 do IBGE, apenas{" "}
          <span className="hl-mark">{fmtPct(r.ponto_onibus_ibge_pct, 2)}</span>{" "}
          dos domicílios têm ponto de ônibus na face da quadra e só{" "}
          <span className="hl-mark">
            {fmtPct(r.calcada_livre_ibge_pct, 1)}
          </span>{" "}
          têm calçada livre de obstáculos (rampas PCD:{" "}
          {fmtPct(r.rampa_ibge_pct, 1)}). Cruzando essa carência com arborização
          e calor de {fmtNum(r.temp_superficie_mediana_c, 1)} °C no solo
          (Landsat 9),{" "}
          <span className="hl-mark">
            {r.bairros_exposicao_critica} bairros (
            {fmtInt(r.populacao_exposicao_critica)} moradores)
          </span>{" "}
          ficam em exposição solar <span className="hl-mark">Crítica</span> —
          liderados por{" "}
          <span className="hl-mark">
            {r.pior_bairro} ({fmtNum(r.pior_bairro_score, 1)}/100)
          </span>
          {piorZona && (
            <>
              {" "}
              e pela{" "}
              <span className="hl-mark">
                Zona {piorZona.zona} ({fmtNum(piorZona.indice_espera_sol, 1)}
                /100)
              </span>
              .
            </>
          )}
        </p>
      </SummaryCard>

      {/* Navegação de volta ao módulo 3.1 */}
      <section className="panel-card">
        <div className="panel-inner flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="font-mono-num text-xs text-[var(--accent-ink)]">
              Primeira parte do Especial #03
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-[var(--ink)]">
              Mapa dos Apagões — Onde a luz cai mais em Teresina?
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Consulte tempo sem luz (DEC), quedas (FEC), horas expurgadas de
              Dia Crítico, metas 2024–2028 e o checador da conta de luz.
            </p>
          </div>
          <Link href="/" prefetch={false} className="btn-ghost">
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>Voltar para Mapa dos Apagões</span>
          </Link>
        </div>
      </section>

      {/* Drawer de Ficha do Bairro (?ficha=...) */}
      {selectedBairro && (
        <Drawer
          title={selectedBairro.nome}
          subtitle={`Zona ${selectedBairro.zona} · IBGE ${selectedBairro.id} · ${pluralize(selectedBairro.populacao, "morador", "moradores")}`}
          close={() => change({ ficha: null })}
          headerActions={<CopyLinkButton label="Link" />}
        >
          <div className="space-y-5">
            {selectedBairro.isStressSynthetic && (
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
                className={`badge ${faixaBadgeClass(selectedBairro.faixa_exposicao)}`}
              >
                Exposição: {selectedBairro.faixa_exposicao}
              </span>
              <span className="badge font-mono-num">
                Área {fmtNum(selectedBairro.area_km2, 2)} km²
              </span>
              {selectedMotivoSemRanking && (
                <span className="badge badge-amber">
                  {selectedMotivoSemRanking}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  Índice Esperar no Sol
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[var(--ink)]">
                  {selectedBairro.indice_espera_sol !== null
                    ? `${fmtNum(selectedBairro.indice_espera_sol, 1)} / 100`
                    : "—"}
                </div>
                <div className="text-xs text-[var(--ink-secondary)]">
                  Quanto maior, pior a exposição
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  Calor de superfície (Landsat 9)
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[var(--amber-ink)]">
                  {selectedBairro.temp_superficie_c !== null
                    ? `${fmtNum(selectedBairro.temp_superficie_c, 1)} °C`
                    : "—"}
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  Picos mais quentes (P90):{" "}
                  {selectedBairro.temp_superficie_p90_c !== null
                    ? `${fmtNum(selectedBairro.temp_superficie_p90_c, 1)} °C`
                    : "—"}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  Arborização na quadra (IBGE)
                </div>
                <div className="mt-1 font-display text-lg font-bold text-[var(--ink)]">
                  {fmtPct(selectedBairro.arborizacao_pct, 1)}
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  5+ árvores: {fmtPct(selectedBairro.arborizacao_5plus_pct, 1)}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  Ponto de ônibus (IBGE 2022)
                </div>
                <div className="mt-1 font-display text-lg font-bold text-[var(--ink)]">
                  {fmtPct(selectedBairro.ponto_onibus_pct, 2)}
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {fmtInt(selectedBairro.ponto_onibus_abs)} de{" "}
                  {fmtInt(selectedBairro.domicilios_entorno)} domicílios
                </div>
              </div>
            </div>

            {/* Novo bloco: Caminhada até o ponto (IBGE 2022) */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Caminhada até o ponto (IBGE 2022)
              </h3>
              <dl className="mt-2.5 grid grid-cols-2 gap-3 font-mono-num text-xs">
                <div>
                  <dt className="text-[var(--ink-muted)]">Tem calçada</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {fmtPct(selectedBairro.calcada_pct, 1)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">
                    Calçada livre de obstáculos
                  </dt>
                  <dd className="font-bold text-[var(--amber-ink)]">
                    {fmtPct(selectedBairro.calcada_livre_pct, 1)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">Rampas PCD</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {fmtPct(selectedBairro.rampa_pct, 1)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">Moradores 60+</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {fmtPct(selectedBairro.pct_idosos_60plus, 1)}
                  </dd>
                </div>
              </dl>
              <p className="mt-2.5 border-t border-[var(--border)] pt-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                Dados observados na face de quadra dos domicílios no Censo
                2022. Ter calçada não garante passagem livre de postes, buracos
                ou degraus.
              </p>
            </div>

            {/* Card Editorial Exportável (4:5 e 9:16 PNG 2×) */}
            {!selectedBairro.isStressSynthetic && (
              <ShareCardTrigger
                kind="onibus"
                geo={geo}
                exportSlug={`teresina-onibus-${normalizeText(selectedBairro.nome).replace(/\s+/g, "-")}`}
                badge={selectedBairro.faixa_exposicao}
                headline={
                  selectedBairro.temp_superficie_c !== null &&
                  selectedBairro.arborizacao_pct !== null
                    ? `${selectedBairro.nome}: ${fmtNum(selectedBairro.temp_superficie_c, 1)} °C no solo e ${fmtPct(selectedBairro.arborizacao_pct, 1)} de árvores`
                    : `${selectedBairro.nome} · Zona ${selectedBairro.zona}`
                }
                subline={`${pluralize(selectedBairro.populacao, "morador", "moradores")} · ${pluralize(selectedBairro.paradas_osm, "parada mapeada", "paradas mapeadas")} no OSM`}
                percentileLabel="Exposição solar entre bairros elegíveis"
                percentilePct={selectedPercentile}
                highlightBairroId={selectedBairro.id}
                metrics={[
                  {
                    label: "Esperar no Sol",
                    value:
                      selectedBairro.indice_espera_sol !== null
                        ? `${fmtNum(selectedBairro.indice_espera_sol, 1)}/100`
                        : "Sem dado",
                    accent:
                      selectedBairro.faixa_exposicao === "Crítica"
                        ? "rose"
                        : "amber",
                  },
                  {
                    label: "Calor no solo",
                    value:
                      selectedBairro.temp_superficie_c !== null
                        ? `${fmtNum(selectedBairro.temp_superficie_c, 1)} °C`
                        : "—",
                    accent: "amber",
                  },
                  {
                    label: "Calçada livre",
                    value: fmtPct(selectedBairro.calcada_livre_pct, 1),
                    accent: "accent",
                  },
                  {
                    label: "Ponto IBGE",
                    value: fmtPct(selectedBairro.ponto_onibus_pct, 1),
                    accent: "emerald",
                  },
                ]}
                sourceLine="Fonte: IBGE 2022 · Landsat 9 (set/2025) · OSM"
              />
            )}

            {/* Infraestrutura OSM no bairro */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Paradas e atributos mapeados no OpenStreetMap
              </h3>
              <dl className="mt-2.5 grid grid-cols-2 gap-2 font-mono-num text-xs">
                <div>
                  <dt className="text-[var(--ink-muted)]">Paradas OSM</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {pluralize(selectedBairro.paradas_osm, "parada", "paradas")}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">Terminais/estações</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {pluralize(
                      selectedBairro.terminais_osm,
                      "terminal",
                      "terminais",
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">Densidade</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {fmtNum(selectedBairro.densidade_paradas_km2, 2)} /km²
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">Por 10 mil hab.</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {selectedBairro.paradas_por_10k_hab !== null
                      ? fmtNum(selectedBairro.paradas_por_10k_hab, 1)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">
                    Com abrigo confirmado
                  </dt>
                  <dd className="font-bold text-[var(--emerald)]">
                    {fmtInt(selectedBairro.abrigo_sim)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">
                    Sem abrigo / Sem registro
                  </dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {fmtInt(selectedBairro.abrigo_nao)} não ·{" "}
                    {fmtInt(selectedBairro.abrigo_nao_informado)} sem reg.
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">Com banco</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {fmtInt(selectedBairro.banco_sim)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ink-muted)]">Com iluminação</dt>
                  <dd className="font-bold text-[var(--ink)]">
                    {fmtInt(selectedBairro.iluminacao_sim)}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 border-t border-[var(--border)] pt-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                O OpenStreetMap é feito por voluntários: &ldquo;sem
                registro&rdquo; significa que ninguém informou ainda se o ponto
                tem cobertura, não necessariamente que falte teto no local.
              </p>
            </div>

            {/* Amostra de paradas/terminais nomeados no bairro com link direto OSM */}
            {(selectedTerminals.length > 0 ||
              selectedStops.some((s) => s.nome)) && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Pontos nomeados no OSM neste bairro
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-[var(--ink-secondary)]">
                  {selectedTerminals.slice(0, 6).map((tm) => (
                    <li
                      key={tm.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="min-w-0 truncate font-medium text-[var(--ink)]">
                        {tm.nome ?? "Terminal / Estação sem nome"}
                      </span>
                      <a
                        href={osmFeatureUrl(tm.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="badge badge-accent inline-flex items-center gap-1"
                      >
                        <span>Terminal</span>
                        <ExternalLink className="size-2.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                  {selectedStops
                    .filter((s) => s.nome)
                    .slice(0, 8)
                    .map((st) => (
                      <li
                        key={st.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="min-w-0 truncate">{st.nome}</span>
                        <a
                          href={osmFeatureUrl(st.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="badge inline-flex items-center gap-1"
                        >
                          <span>{abrigoTextoSimples(st.abrigo)}</span>
                          <ExternalLink className="size-2.5" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </Drawer>
      )}
    </div>
  );
}
