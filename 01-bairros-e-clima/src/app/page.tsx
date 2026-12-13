import fs from "node:fs";
import path from "node:path";
import React from "react";
import Link from "next/link";
import { ArrowUpRight, CloudSun, Map, Sparkles } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { FloatingDock } from "@/components/layout/FloatingDock";
import { BairroQuickSearch } from "@/components/home/BairroQuickSearch";
import { HomeInteractiveMap } from "@/components/home/HomeInteractiveMap";
import { PonteEstaiadaBg } from "@/components/home/PonteEstaiadaBg";
import { CornerCard } from "@/components/ui/CornerCard";
import { MetricIcon } from "@/components/ui/MetricIcons";
import { ACTIVE_SOURCES } from "@/lib/catalog";
import {
  formatDateBR,
  formatDecimal,
  formatInt,
  formatPct,
} from "@/lib/format";
import type {
  IbgeCensoDataset,
  InfoDengueDataset,
  TeresinaGeoDataset,
} from "@/lib/types";

function readJsonSafe<T>(filename: string): T | null {
  try {
    const filePath = path.join(process.cwd(), "public", "data", filename);
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
}

export default function HomePage() {
  const ibge = readJsonSafe<IbgeCensoDataset>("ibge_censo_2022.json");
  const geo = readJsonSafe<TeresinaGeoDataset>("teresina_geo.json");
  const dengue = readJsonSafe<InfoDengueDataset>("infodengue_teresina.json");

  const searchItems = (ibge?.bairros ?? []).map((b) => ({
    id: b.id,
    nome: b.nome,
    zona: b.zona,
    populacao: b.populacao,
    indice_urbano: b.indice_urbano ?? null,
  }));

  return (
    <div className="atlas-mesh-bg relative flex min-h-screen flex-col justify-between text-[var(--ink)]">
      <PonteEstaiadaBg />

      <div className="relative z-10 flex min-h-screen flex-col justify-between">
        <Header />

        <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-10 px-4 py-8 sm:px-6 lg:py-12">
        {/* Hero Editorial + Mapa Interativo de Teresina */}
        <section className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          <CornerCard
            largeCorner
            className="flex flex-col justify-between space-y-6 p-6 sm:p-7 lg:col-span-5"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 font-mono-hud text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[var(--accent)]"
                  aria-hidden="true"
                />
                <span>TERESINA · PI · IBGE 2211001</span>
              </div>

              <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.035em] text-[var(--ink)] sm:text-[2.6rem]">
                Como é viver nos{" "}
                <span className="underline decoration-[var(--accent)] decoration-[3px] underline-offset-[5px]">
                  {ibge?.bairros.length ?? 123} bairros
                </span>{" "}
                de Teresina?
              </h1>

              <p className="max-w-lg text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                Atlas cívico aberto com dados oficiais do IBGE Censo 2022,
                Open-Meteo e InfoDengue para consultar sombra, asfalto, drenagem
                e o calor do B-R-O Bró em cada bairro.
              </p>
            </div>

            <div className="[&_input]:bg-[var(--glass-inner)]">
              <BairroQuickSearch bairros={searchItems} />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/bairros"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                <Map className="h-4 w-4" />
                <span>Explorar Bairros</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>

              <Link
                href="/clima"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
              >
                <CloudSun className="h-4 w-4 text-[var(--accent)]" />
                <span>Clima ao Vivo</span>
              </Link>
            </div>
          </CornerCard>

          <div className="editorial-corner lg:col-span-7 [&>div]:rounded-tl-[3px]">
            {ibge && geo ? (
              <HomeInteractiveMap
                geo={geo}
                bairros={ibge.bairros}
                municipio={ibge.municipio}
              />
            ) : (
              <div className="flex h-[420px] items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink-muted)]">
                Mapa de Teresina indisponível no momento.
              </div>
            )}
          </div>
        </section>

        {/* Faixa limpa de 3 números oficiais */}
        <section
          aria-label="Resumo da capital"
          className="grid divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--glass-highlight)] backdrop-blur-md sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
          <div className="p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <MetricIcon name="populacao" className="h-4 w-4 text-[var(--accent)]" />
              <span>População no Censo 2022</span>
            </div>
            <div className="kpi-value mt-2 text-[var(--ink)]">
              {ibge ? formatInt(ibge.municipio.populacao) : "866.300"}
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {ibge?.bairros.length ?? 123} bairros oficiais em 5 zonas
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <MetricIcon
                name="indice_urbano"
                className="h-4 w-4 text-[var(--accent)]"
              />
              <span>IQV-THE v1.0 · Qualidade de Vida</span>
            </div>
            <div className="kpi-value mt-2 text-[var(--ink)]">
              {ibge ? `${formatDecimal(ibge.municipio.indice_urbano, 1)}/100` : "51,6/100"}
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {ibge?.municipio.bairros_elegiveis_count ?? 121} bairros elegíveis · Esgoto rede{" "}
              <span className="tabular-nums font-mono text-[var(--ink-secondary)]">
                {ibge ? formatPct(ibge.municipio.esgoto_rede_pct, 1) : "41,1%"}
              </span>
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <MetricIcon name="calor" className="h-4 w-4 text-[var(--accent)]" />
              <span>Pico B-R-O Bró &amp; Dengue</span>
            </div>
            <div className="kpi-value mt-2 text-[var(--ink)]">
              {dengue?.extremos_clima?.dia_mais_quente
                ? `${formatDecimal(
                    dengue.extremos_clima.dia_mais_quente.temp_max,
                    1
                  )}°C`
                : "40,8°C"}
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {dengue
                ? `Dengue: Nível ${dengue.latest.nivel} · ${formatInt(
                    dengue.latest.casos_est
                  )} casos est.`
                : "Série Open-Meteo & InfoDengue"}
            </p>
          </div>
        </section>

        {/* 3 cards simples de navegação */}
        <section
          aria-label="Acesso rápido aos módulos"
          className="grid gap-4 md:grid-cols-3"
        >
          <Link
            href="/bairros?aba=analises"
            className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--glass-highlight)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                  <MetricIcon name="alagamento" className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
              </div>
              <h2 className="font-display mt-4 text-base font-bold text-[var(--ink)]">
                Análises Urbanas
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Déficit de sombra no B-R-O Bró, ruas asfaltadas sem bueiro e
                calçadas com obstáculos e sem rampa.
              </p>
            </div>
          </Link>

          <Link
            href="/clima"
            className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--glass-highlight)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                  <MetricIcon name="clima" className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
              </div>
              <h2 className="font-display mt-4 text-base font-bold text-[var(--ink)]">
                Clima &amp; B-R-O Bró
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Temperatura ao vivo em Teresina, climatologia mês a mês e
                monitor semanal da dengue pelo InfoDengue.
              </p>
            </div>
          </Link>

          <Link
            href="/perguntar"
            className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--glass-highlight)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
              </div>
              <h2 className="font-display mt-4 text-base font-bold text-[var(--ink)]">
                Pergunte à IA
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Tire dúvidas em português sobre qualquer bairro, zona ou
                indicador e receba respostas com fonte oficial.
              </p>
            </div>
          </Link>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-5 pb-20 sm:px-6 md:pb-5">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3">
          {/* Status das Fontes */}
          <div
            aria-label="Status das Fontes"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-b border-[var(--border)] pb-3 font-mono-hud text-[11px] text-[var(--ink-secondary)] md:justify-between"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              Status das Fontes
            </span>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                <span>Clima: ao vivo (10 min)</span>
              </span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                  aria-hidden="true"
                />
                <span>InfoDengue: semanal</span>
              </span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <span>IBGE: Censo 2022</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-[var(--ink-muted)]">
                Fontes oficiais:
              </span>
              {ACTIVE_SOURCES.map((src) => (
                <span
                  key={src}
                  className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 text-[11px] text-[var(--ink-secondary)]"
                >
                  {src}
                </span>
              ))}
            </div>

            <div className="shrink-0 font-mono text-[11px] text-[var(--ink-muted)]">
              Atualizado em{" "}
              {dengue
                ? formatDateBR(dengue.updated_at)
                : ibge
                ? formatDateBR(ibge.updated_at)
                : "2026"}
            </div>
          </div>
        </div>
      </footer>

      <FloatingDock />
      </div>
    </div>
  );
}
