"use client";

import { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import type { TeresinaGeoDataset } from "@/lib/types";
import { fmtHours, fmtInt, fmtNum, type ConjuntoSnapshot } from "@/lib/model";
import { useTheme } from "./theme/ThemeProvider";

/**
 * Mapeamento transparente de referência geográfica dos conjuntos elétricos ANEEL
 * sobre a malha oficial de bairros/zonas de Teresina (IBGE).
 * A ANEEL não publica polígonos georreferenciados dos alimentadores em dados abertos;
 * posicionamos cada conjunto na subestação/região nominal divulgada pela distribuidora.
 */
export const CONJUNTO_ANCHORS: Record<
  string,
  { lat: number; lon: number; zona: string; short: string }
> = {
  // Exclusivos de Teresina (espaçados para legibilidade sem sobreposição de rótulos)
  "17238": { lat: -5.088, lon: -42.818, zona: "Centro", short: "Centro" },
  "15681": { lat: -5.076, lon: -42.782, zona: "Leste", short: "Jockey" },
  "17256": { lat: -5.048, lon: -42.785, zona: "Leste", short: "Ininga" },
  "15682": { lat: -5.060, lon: -42.824, zona: "Norte", short: "Marquês" },
  "15677": { lat: -5.024, lon: -42.830, zona: "Norte", short: "Poty" },
  "15678": { lat: -5.114, lon: -42.742, zona: "Sudeste", short: "Renascença" },
  "17261": { lat: -5.118, lon: -42.814, zona: "Sul", short: "Macaúba" },
  "17267": { lat: -5.148, lon: -42.796, zona: "Sul", short: "Polo" },
  "17253": { lat: -5.174, lon: -42.782, zona: "Sul", short: "Esplanada" },
  "17275": { lat: -5.098, lon: -42.780, zona: "Centro", short: "Teresina" },
  // Compartilhados (bordas / rural + municípios vizinhos)
  "17272": { lat: -5.052, lon: -42.740, zona: "Leste", short: "Satélite" },
  "17262": { lat: -4.985, lon: -42.824, zona: "Norte", short: "Marambáia" },
  "17263": { lat: -5.199, lon: -42.812, zona: "Sul", short: "Nazária" },
  "17252": { lat: -5.182, lon: -42.740, zona: "Sudeste", short: "Demerval" },
};

export function inferAnchor(c: ConjuntoSnapshot["conjunto"]) {
  if (CONJUNTO_ANCHORS[c.id]) return CONJUNTO_ANCHORS[c.id];
  const txt = `${c.nome} ${c.regiao_referencia}`.toLowerCase();
  if (txt.includes("norte") || txt.includes("poty") || txt.includes("maramb")) {
    return { lat: -5.02, lon: -42.82, zona: "Norte", short: c.nome.slice(0, 12) };
  }
  if (txt.includes("leste") || txt.includes("jockey") || txt.includes("ininga") || txt.includes("satél")) {
    return { lat: -5.065, lon: -42.765, zona: "Leste", short: c.nome.slice(0, 12) };
  }
  if (txt.includes("sudeste") || txt.includes("dirceu") || txt.includes("renasc")) {
    return { lat: -5.11, lon: -42.748, zona: "Sudeste", short: c.nome.slice(0, 12) };
  }
  if (txt.includes("sul") || txt.includes("polo") || txt.includes("esplanada") || txt.includes("maca")) {
    return { lat: -5.145, lon: -42.795, zona: "Sul", short: c.nome.slice(0, 12) };
  }
  return { lat: -5.09, lon: -42.805, zona: "Centro", short: c.nome.slice(0, 12) };
}

function colorForSnapshot(snap: ConjuntoSnapshot): {
  fill: string;
  stroke: string;
  label: string;
} {
  const { dec, limite_dec, violou_dec } = snap.serie;
  if (violou_dec) {
    return {
      fill: "#f43f5e",
      stroke: "#fda4af",
      label: "Acima do teto ANEEL",
    };
  }
  if (limite_dec !== null && limite_dec > 0 && dec / limite_dec >= 0.85) {
    return {
      fill: "#f59e0b",
      stroke: "#fcd34d",
      label: "Alerta (≥85% do teto)",
    };
  }
  return {
    fill: "#3b82f6",
    stroke: "#93c5fd",
    label: "Dentro do teto ANEEL",
  };
}

function zoneFillColor(avgDec: number | null, isDark: boolean): string {
  if (avgDec === null) return isDark ? "rgba(39,39,42,0.45)" : "rgba(226,232,240,0.65)";
  if (avgDec >= 18) return isDark ? "rgba(244,63,94,0.28)" : "rgba(244,63,94,0.20)";
  if (avgDec >= 11) return isDark ? "rgba(245,158,11,0.25)" : "rgba(245,158,11,0.20)";
  if (avgDec >= 9) return isDark ? "rgba(59,130,246,0.22)" : "rgba(59,130,246,0.16)";
  return isDark ? "rgba(16,185,129,0.20)" : "rgba(16,185,129,0.15)";
}

export function ApagoesMap({
  geo,
  items,
  selectedId,
  hoveredId: controlledHoveredId,
  onHoverChange,
  onSelect,
}: {
  geo: TeresinaGeoDataset;
  items: ConjuntoSnapshot[];
  selectedId: string | null;
  hoveredId?: string | null;
  onHoverChange?: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [internalHoveredId, setInternalHoveredId] = useState<string | null>(null);
  const hoveredId =
    controlledHoveredId !== undefined ? controlledHoveredId : internalHoveredId;
  const setHoveredId = (id: string | null) => {
    if (onHoverChange) onHoverChange(id);
    else setInternalHoveredId(id);
  };

  const width = 540;
  const height = 560;
  const pad = 28;

  // Projetar malha de Teresina via d3-geo Mercator
  const { paths, project } = useMemo(() => {
    const projection = geoMercator().fitExtent(
      [
        [pad, pad + 6],
        [width - pad, height - pad - 6],
      ],
      geo.bairros,
    );
    const pathGen = geoPath(projection);

    const built = geo.bairros.features.map((f) => ({
      id: f.properties.id,
      zona: f.properties.zona,
      d: pathGen(f) ?? "",
    }));

    const proj = (lon: number, lat: number): [number, number] => {
      const pt = projection([lon, lat]);
      return pt ? [pt[0], pt[1]] : [width / 2, height / 2];
    };

    return { paths: built, project: proj };
  }, [geo]);

  // Calcular intensidade média por zona para colorir os bairros de fundo
  const zoneStats = useMemo(() => {
    const acc = new Map<string, { sum: number; weight: number }>();
    for (const snap of items) {
      if (snap.conjunto.isStressSynthetic) continue;
      const anchor = inferAnchor(snap.conjunto);
      const w = Math.max(1, snap.serie.ucs_media);
      const prev = acc.get(anchor.zona) ?? { sum: 0, weight: 0 };
      prev.sum += snap.serie.dec * w;
      prev.weight += w;
      acc.set(anchor.zona, prev);
    }
    const out = new Map<string, number>();
    for (const [z, v] of acc.entries()) {
      out.set(z, v.sum / v.weight);
    }
    return out;
  }, [items]);

  const maxDec = Math.max(12, ...items.map((x) => x.serie.dec));

  // Ordenar nós para desenhar maiores primeiro e menores por cima (facilita clique)
  const nodes = useMemo(() => {
    return items
      .filter((x) => !x.conjunto.isStressSynthetic)
      .map((snap) => {
        const anchor = inferAnchor(snap.conjunto);
        const [x, y] = project(anchor.lon, anchor.lat);
        const norm = Math.sqrt(Math.max(0.05, snap.serie.dec / maxDec));
        const r = 11 + norm * 18;
        const tone = colorForSnapshot(snap);
        return { snap, anchor, x, y, r, tone };
      })
      .sort((a, b) => b.r - a.r);
  }, [items, project, maxDec]);

  const activeNode =
    nodes.find((n) => n.snap.conjunto.id === hoveredId) ??
    nodes.find((n) => n.snap.conjunto.id === selectedId) ??
    nodes[0] ??
    null;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--glass-inner)]">
      {/* Cabeçalho compacto com legenda de cores */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#f43f5e]" />
            Estourou teto
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#f59e0b]" />
            Alerta (≥85%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#3b82f6]" />
            No limite
          </span>
        </div>
        <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
          Tamanho = horas sem luz (DEC)
        </span>
      </div>

      {/* Área do mapa SVG */}
      <div className="relative flex-1">
        {/* Card de leitura rápida sempre em fluxo normal acima do mapa (zero sobreposição em Marambáia no mobile e desktop) */}
        {activeNode && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--border)] bg-[var(--surface-solid)] px-3.5 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span className="font-display font-bold text-[var(--ink)]">
                {activeNode.snap.conjunto.nome}
              </span>
              <span
                className="font-mono-num text-xs font-bold"
                style={{ color: activeNode.tone.fill }}
              >
                {fmtHours(activeNode.snap.serie.dec)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--ink-secondary)]">
              <span>
                Teto ANEEL:{" "}
                <strong className="font-mono-num text-[var(--ink)]">
                  {activeNode.snap.serie.limite_dec !== null
                    ? fmtHours(activeNode.snap.serie.limite_dec, 1)
                    : "—"}
                </strong>
              </span>
              <span>Quedas (FEC) {fmtNum(activeNode.snap.serie.fec, 2)}x</span>
              <span className="text-[var(--ink-muted)]">
                {fmtInt(activeNode.snap.serie.ucs_media)} cons.
              </span>
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto max-h-[470px] w-full"
          role="img"
          aria-label="Mapa de Teresina com os conjuntos elétricos da Equatorial Piauí coloridos por horas sem luz (DEC) frente ao limite da ANEEL"
        >
          <defs>
            <radialGradient id="glow-rose" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="glow-amber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="glow-blue" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Malha real dos 123 bairros de Teresina (IBGE) */}
          <g>
            {paths.map((p) => (
              <path
                key={p.id}
                d={p.d}
                fill={zoneFillColor(zoneStats.get(p.zona) ?? null, isDark)}
                stroke={
                  isDark ? "rgba(255,255,255,0.14)" : "rgba(17,24,39,0.16)"
                }
                strokeWidth="0.6"
              />
            ))}
          </g>

          {/* Nós/polos dos conjuntos elétricos ANEEL */}
          <g>
            {nodes.map(({ snap, anchor, x, y, r, tone }) => {
              const isSelected = selectedId === snap.conjunto.id;
              const isHovered = hoveredId === snap.conjunto.id;
              const isDimmed = Boolean(hoveredId && !isHovered && !isSelected);
              const glowId = snap.serie.violou_dec
                ? "url(#glow-rose)"
                : tone.fill === "#f59e0b"
                  ? "url(#glow-amber)"
                  : "url(#glow-blue)";

              return (
                <g
                  key={snap.conjunto.id}
                  transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
                  className="cursor-pointer transition-opacity duration-200"
                  style={{ opacity: isDimmed ? 0.36 : 1 }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${snap.conjunto.nome}: ${fmtHours(snap.serie.dec)} sem luz (limite ${fmtHours(snap.serie.limite_dec, 1)})`}
                  onMouseEnter={() => setHoveredId(snap.conjunto.id)}
                  onMouseLeave={() =>
                    setHoveredId(hoveredId === snap.conjunto.id ? null : hoveredId)
                  }
                  onFocus={() => setHoveredId(snap.conjunto.id)}
                  onBlur={() =>
                    setHoveredId(hoveredId === snap.conjunto.id ? null : hoveredId)
                  }
                  onClick={() => onSelect(snap.conjunto.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(snap.conjunto.id);
                    }
                  }}
                >
                  {/* Halo luminoso */}
                  <circle r={r * 1.9} fill={glowId} />

                  {/* Disco principal */}
                  <circle
                    r={isHovered || isSelected ? r + 2.5 : r}
                    fill={tone.fill}
                    fillOpacity={isHovered || isSelected ? 0.96 : 0.84}
                    stroke={isSelected || isHovered ? "#ffffff" : tone.stroke}
                    strokeWidth={isSelected || isHovered ? 2.4 : 1.3}
                  />

                  {/* Horas dentro da bolha */}
                  <text
                    y={3.5}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={r >= 20 ? "10.5" : "9"}
                    fontWeight="700"
                    fontFamily="var(--mono)"
                    style={{ pointerEvents: "none" }}
                  >
                    {fmtNum(snap.serie.dec, 1)}h
                  </text>

                  {/* Nome curto abaixo */}
                  <text
                    y={r + 12}
                    textAnchor="middle"
                    fill={isDark ? "#ffffff" : "#111827"}
                    stroke={isDark ? "#09090b" : "#f4efe6"}
                    strokeWidth="3"
                    paintOrder="stroke"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="var(--display)"
                    style={{ pointerEvents: "none" }}
                  >
                    {anchor.short}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Nota honesta no rodapé do mapa */}
      <div className="border-t border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[10.5px] leading-snug text-[var(--ink-muted)]">
        Polos posicionados na região/subestação de referência de cada conjunto
        ANEEL sobre a malha oficial do IBGE. Clique em qualquer polo para abrir
        a ficha.
      </div>
    </div>
  );
}
