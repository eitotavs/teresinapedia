"use client";

import { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type {
  BairroOnibus,
  ParadaOsm,
  TeresinaGeoDataset,
} from "@/lib/types";
import type { OnibusMapMetric } from "@/lib/model";
import { fmtInt, fmtNum, fmtPct, pluralize } from "@/lib/model";
import { useTheme } from "@/components/theme/ThemeProvider";

const METRIC_META: Record<
  OnibusMapMetric,
  { label: string; short: string; isThermal: boolean; fmt: (v: number | null) => string }
> = {
  indice_espera_sol: {
    label: "Exposição Solar na Espera (0–100)",
    short: "Esperar no Sol",
    isThermal: true,
    fmt: (v) => (v !== null ? `${fmtNum(v, 1)} / 100` : "Sem amostra"),
  },
  densidade_paradas_km2: {
    label: "Paradas OSM por km²",
    short: "Paradas OSM/km²",
    isThermal: false,
    fmt: (v) => (v !== null ? `${fmtNum(v, 1)} /km²` : "—"),
  },
  ponto_onibus_pct: {
    label: "Ponto de Ônibus no Entorno (IBGE %)",
    short: "Ponto IBGE (%)",
    isThermal: false,
    fmt: (v) => fmtPct(v, 1),
  },
  temp_superficie_c: {
    label: "Calor de Superfície Landsat 9 (°C)",
    short: "Calor Landsat (°C)",
    isThermal: true,
    fmt: (v) => (v !== null ? `${fmtNum(v, 1)} °C` : "—"),
  },
};

function interpolateColor(t: number, isDark: boolean, isThermal: boolean): string {
  const clamped = Math.max(0, Math.min(1, t));
  const stops: [number, [number, number, number]][] = isThermal
    ? isDark
      ? [
          [0.0, [30, 64, 175]],
          [0.38, [59, 130, 246]],
          [0.7, [245, 158, 11]],
          [1.0, [244, 63, 94]],
        ]
      : [
          [0.0, [59, 130, 246]],
          [0.38, [147, 197, 253]],
          [0.7, [245, 158, 11]],
          [1.0, [225, 29, 72]],
        ]
    : isDark
      ? [
          [0.0, [24, 24, 27]],
          [0.35, [30, 58, 138]],
          [0.7, [37, 99, 235]],
          [1.0, [96, 165, 250]],
        ]
      : [
          [0.0, [226, 232, 240]],
          [0.35, [147, 197, 253]],
          [0.7, [59, 130, 246]],
          [1.0, [29, 78, 216]],
        ];

  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (clamped >= t0 && clamped <= t1) {
      const f = (clamped - t0) / (t1 - t0 || 1);
      const r = Math.round(c0[0] + (c1[0] - c0[0]) * f);
      const g = Math.round(c0[1] + (c1[1] - c0[1]) * f);
      const b = Math.round(c0[2] + (c1[2] - c0[2]) * f);
      return `rgb(${r}, ${g}, ${b})`;
    }
  }
  return isThermal ? "#F43F5E" : isDark ? "#60A5FA" : "#1D4ED8";
}

export function OnibusMap({
  geo,
  bairros,
  paradas,
  metric,
  selectedZona,
  selectedBairroId,
  onMetricChange,
  onSelectBairro,
}: {
  geo: TeresinaGeoDataset;
  bairros: BairroOnibus[];
  paradas: ParadaOsm[];
  metric: OnibusMapMetric;
  selectedZona: string;
  selectedBairroId: string | null;
  onMetricChange: (next: OnibusMapMetric) => void;
  onSelectBairro: (id: string) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [showStops, setShowStops] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const width = 680;
  const height = 520;
  const meta = METRIC_META[metric];

  const bairroById = useMemo(
    () => new Map(bairros.map((b) => [b.id, b])),
    [bairros],
  );

  const { minVal, maxVal } = useMemo(() => {
    const vals: number[] = [];
    for (const b of bairros) {
      const v = b[metric];
      if (typeof v === "number" && Number.isFinite(v)) vals.push(v);
    }
    if (!vals.length) return { minVal: 0, maxVal: 100 };
    return { minVal: Math.min(...vals), maxVal: Math.max(...vals) };
  }, [bairros, metric]);

  const { paths, projectedStops } = useMemo(() => {
    const fc = geo.bairros as unknown as GeoJSON.FeatureCollection;
    const projection = geoMercator().fitExtent(
      [
        [20, 20],
        [width - 20, height - 20],
      ],
      fc,
    );
    const pathGen = geoPath().projection(projection);

    const computedPaths = geo.bairros.features.map((feat) => ({
      id: feat.properties.id,
      nome: feat.properties.nome,
      zona: feat.properties.zona,
      d: pathGen(feat as unknown as GeoJSON.Feature) ?? "",
    }));

    const pts = paradas
      .map((st) => {
        const xy = projection([st.lon, st.lat]);
        if (!xy || !Number.isFinite(xy[0]) || !Number.isFinite(xy[1])) return null;
        return {
          id: st.id,
          x: Number(xy[0].toFixed(1)),
          y: Number(xy[1].toFixed(1)),
          zona: st.zona,
          abrigo: st.abrigo,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { paths: computedPaths, projectedStops: pts };
  }, [geo, paradas]);

  const previewBairro =
    (hoveredId ? bairroById.get(hoveredId) : null) ??
    (selectedBairroId ? bairroById.get(selectedBairroId) : null) ??
    null;

  const scaleGradient = meta.isThermal
    ? isDark
      ? "linear-gradient(90deg, #1E40AF 0%, #3B82F6 38%, #F59E0B 70%, #F43F5E 100%)"
      : "linear-gradient(90deg, #3B82F6 0%, #93C5FD 38%, #F59E0B 70%, #E11D48 100%)"
    : isDark
      ? "linear-gradient(90deg, #18181B 0%, #1E3A8A 35%, #2563EB 70%, #60A5FA 100%)"
      : "linear-gradient(90deg, #E2E8F0 0%, #93C5FD 35%, #3B82F6 70%, #1D4ED8 100%)";

  const vbW = width / zoom;
  const vbH = height / zoom;
  const vbX = (width - vbW) / 2;
  const vbY = (height - vbH) / 2;

  return (
    <div className="space-y-3">
      {/* Controles de camada e pontos */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5"
        data-skip="1"
      >
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Camada do mapa dos 123 bairros"
        >
          {(Object.keys(METRIC_META) as OnibusMapMetric[]).map((k) => {
            const active = metric === k;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={active}
                onClick={() => onMetricChange(k)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
                }`}
              >
                {METRIC_META[k].short}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showStops}
            onClick={() => setShowStops((v) => !v)}
            className={`btn-ghost text-xs ${
              showStops ? "border-[var(--accent)] text-[var(--accent-ink)]" : ""
            }`}
          >
            {showStops ? "Ocultar paradas OSM" : "Mostrar paradas OSM"}
          </button>

          <button
            type="button"
            className="btn-ghost px-2"
            aria-label="Aumentar zoom do mapa"
            onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))))}
          >
            <Plus className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn-ghost px-2"
            aria-label="Reduzir zoom do mapa"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
          >
            <Minus className="size-3.5" aria-hidden="true" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              className="btn-ghost px-2"
              aria-label="Resetar zoom do mapa"
              onClick={() => setZoom(1)}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Mapa SVG + Painel de inspeção lateral */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]">
          <svg
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            className="block h-auto max-h-[520px] w-full"
            role="img"
            aria-label={`Mapa coroplético dos 123 bairros de Teresina exibindo ${meta.label}`}
          >
            <g>
              {paths.map((p) => {
                const b = bairroById.get(p.id);
                const val = b ? b[metric] : null;
                const dimmed = Boolean(selectedZona && p.zona !== selectedZona);
                const isSelected = selectedBairroId === p.id;
                const isHovered = hoveredId === p.id;

                let fill = isDark ? "#18181B" : "#E2E8F0";
                if (typeof val === "number" && Number.isFinite(val)) {
                  const t =
                    maxVal > minVal ? (val - minVal) / (maxVal - minVal) : 0.5;
                  fill = interpolateColor(t, isDark, meta.isThermal);
                }

                return (
                  <path
                    key={p.id}
                    d={p.d}
                    fill={fill}
                    fillOpacity={dimmed ? 0.2 : 0.94}
                    stroke={
                      isSelected
                        ? isDark
                          ? "#FFFFFF"
                          : "#09090B"
                        : isHovered
                          ? "#3B82F6"
                          : isDark
                            ? "#09090B"
                            : "#FFFFFF"
                    }
                    strokeWidth={isSelected ? 2 : isHovered ? 1.4 : 0.65}
                    className="cursor-pointer"
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.nome} (${p.zona}): ${meta.fmt(val)}`}
                    onMouseEnter={() => setHoveredId(p.id)}
                    onMouseLeave={() => setHoveredId((cur) => (cur === p.id ? null : cur))}
                    onFocus={() => setHoveredId(p.id)}
                    onClick={() => onSelectBairro(p.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectBairro(p.id);
                      }
                    }}
                  />
                );
              })}
            </g>

            {showStops && (
              <g pointerEvents="none">
                {projectedStops.map((pt) => {
                  const dimmed = Boolean(selectedZona && pt.zona !== selectedZona);
                  if (dimmed) return null;
                  const hasShelter = pt.abrigo === "sim";
                  return (
                    <circle
                      key={pt.id}
                      cx={pt.x}
                      cy={pt.y}
                      r={hasShelter ? 2.4 / Math.sqrt(zoom) : 1.7 / Math.sqrt(zoom)}
                      fill={hasShelter ? "#10B981" : isDark ? "#FAFAFA" : "#09090B"}
                      fillOpacity={hasShelter ? 0.95 : 0.68}
                      stroke={isDark ? "#09090B" : "#FFFFFF"}
                      strokeWidth={0.4}
                    />
                  );
                })}
              </g>
            )}
          </svg>
        </div>

        {/* Legenda e inspetor de bairro */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Camada ativa
              </div>
              <div className="mt-1 font-display text-sm font-bold text-[var(--ink)]">
                {meta.label}
              </div>
              <div
                className="mt-2 h-2.5 w-full rounded-full"
                style={{ background: scaleGradient }}
              />
              <div className="mt-1 flex justify-between font-mono-num text-[11px] text-[var(--ink-muted)]">
                <span>{meta.fmt(minVal)}</span>
                <span>{meta.fmt(maxVal)}</span>
              </div>
            </div>

            {showStops && (
              <div className="space-y-1.5 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">
                <div className="font-semibold text-[var(--ink)]">
                  Paradas OSM sobrepostas
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block size-2.5 rounded-full bg-emerald-500" />
                  <span>Com abrigo registrado (shelter=yes)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block size-2 rounded-full"
                    style={{ backgroundColor: "var(--ink)" }}
                  />
                  <span>Demais paradas OSM (sem tag/sem abrigo)</span>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
            {previewBairro ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate font-display text-sm font-bold text-[var(--ink)]">
                    {previewBairro.nome}
                  </span>
                  <span className="badge">{previewBairro.zona}</span>
                </div>
                <div className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {meta.short}:{" "}
                  <strong className="text-[var(--ink)]">
                    {meta.fmt(previewBairro[metric])}
                  </strong>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 font-mono-num text-[11px] text-[var(--ink-muted)]">
                  <div>
                    OSM: {pluralize(previewBairro.paradas_osm, "parada", "paradas")}
                  </div>
                  <div>
                    Solo:{" "}
                    {previewBairro.temp_superficie_c !== null
                      ? `${fmtNum(previewBairro.temp_superficie_c, 1)} °C`
                      : "—"}
                  </div>
                  <div>Arbor.: {fmtPct(previewBairro.arborizacao_pct, 1)}</div>
                  <div>Pop.: {fmtInt(previewBairro.populacao)}</div>
                </div>
                <div className="pt-1 text-[11px] font-semibold text-[var(--accent-ink)]">
                  Clique no bairro para abrir a ficha completa →
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                Passe o cursor ou toque em qualquer um dos 123 bairros de Teresina
                para inspecionar paradas, sombra arbórea e calor de superfície.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
