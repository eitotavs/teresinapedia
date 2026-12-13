"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import type {
  BairroRecord,
  IbgeCensoDataset,
  TeresinaGeoDataset,
} from "@/lib/types";
import { formatDecimal, formatPct } from "@/lib/format";
import {
  TeresinaChoropleth,
  type BairroMetricKey,
  type MapViewMode,
} from "@/components/viz/TeresinaChoropleth";
import { MetricIcon } from "@/components/ui/MetricIcons";
import { MetricExplainTrigger } from "@/components/ui/MetricExplainModal";

interface HomeInteractiveMapProps {
  geo: TeresinaGeoDataset;
  bairros: BairroRecord[];
  municipio: IbgeCensoDataset["municipio"];
}

interface QuickMetric {
  key: BairroMetricKey;
  label: string;
  shortLabel: string;
  getSummary: (m: IbgeCensoDataset["municipio"]) => string;
}

const HOME_METRICS: QuickMetric[] = [
  {
    key: "indice_urbano",
    label: "Qualidade de Vida (IQV-THE v1.0)",
    shortLabel: "Qualidade de Vida",
    getSummary: (m) => `${formatDecimal(m.indice_urbano, 1)} / 100 em Teresina`,
  },
  {
    key: "esgoto_rede_pct",
    label: "Esgoto na rede",
    shortLabel: "Esgoto",
    getSummary: (m) => `${formatPct(m.esgoto_rede_pct, 1)} dos domicílios`,
  },
  {
    key: "temp_superficie_c",
    label: "Calor de superfície (Landsat 9)",
    shortLabel: "Calor (Satélite)",
    getSummary: (m) =>
      m.temp_superficie_c != null
        ? `Mediana ${formatDecimal(m.temp_superficie_c, 1)}°C (B-R-O Bró)`
        : "Satélite Landsat 9",
  },
  {
    key: "arborizacao_pct",
    label: "Arborização",
    shortLabel: "Arborização",
    getSummary: (m) => `${formatPct(m.arborizacao_pct, 1)} dos domicílios`,
  },
];

export function HomeInteractiveMap({
  geo,
  bairros,
  municipio,
}: HomeInteractiveMapProps) {
  const router = useRouter();
  const [metricKey, setMetricKey] = useState<BairroMetricKey>("indice_urbano");
  const [viewMode, setViewMode] = useState<MapViewMode>("bairros");

  const activeMetric =
    HOME_METRICS.find((m) => m.key === metricKey) ?? HOME_METRICS[0];

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--glass-highlight)] backdrop-blur-md">
      {/* Cabeçalho compacto + 4 pílulas de métrica */}
      <div className="flex flex-col gap-3 border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-bold tracking-tight text-[var(--ink)]">
            Mapa interativo de Teresina
          </h2>
          <span className="tabular-nums font-mono text-xs text-[var(--ink-secondary)]">
            {activeMetric.getSummary(municipio)}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Escolher indicador no mapa">
          {HOME_METRICS.map((m) => {
            const active = m.key === metricKey;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetricKey(m.key)}
                aria-pressed={active}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                }`}
              >
                <MetricIcon name={m.key === "temp_superficie_c" ? "calor" : m.key} className="h-3.5 w-3.5" />
                <span>{m.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mapa coroplético real com toggle Bairros (123) | Zonas (5) */}
      <div className="p-3 sm:p-4">
        <TeresinaChoropleth
          geo={geo}
          bairros={bairros}
          metricKey={activeMetric.key}
          metricLabel={activeMetric.label}
          selectedZona="Todas"
          selectedBairroId={null}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          compact
          onSelectBairro={(b) =>
            router.push(`/bairros?ficha=${b.id}&metrica=${activeMetric.key}`)
          }
          onSelectZona={(zona) =>
            router.push(
              zona === "Todas"
                ? `/bairros?metrica=${activeMetric.key}`
                : `/bairros?zona=${encodeURIComponent(zona)}&metrica=${activeMetric.key}`
            )
          }
        />
      </div>

      {/* Rodapé explicativo da métrica + atalho completo */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 sm:px-5">
        <MetricExplainTrigger
          metricId={activeMetric.key}
          label="Como essa métrica é feita?"
          compact
        />

        <Link
          href={`/bairros?metrica=${activeMetric.key}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:underline"
        >
          <span>Explorar 18 indicadores</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
