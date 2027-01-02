"use client";

import { useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { ImageDown, Share2 } from "lucide-react";
import type { TeresinaGeoDataset } from "@/lib/types";
import { image } from "@/lib/export";

export interface ShareCardMetric {
  label: string;
  value: string;
  accent?: "accent" | "amber" | "rose" | "emerald";
}

interface ShareCardProps {
  kind: "apagao" | "onibus";
  geo: TeresinaGeoDataset;
  exportSlug: string;
  badge: string;
  headline: string;
  subline: string;
  percentileLabel: string | null;
  percentilePct: number | null;
  metrics: ShareCardMetric[];
  sourceLine: string;
  highlightBairroId?: string;
  highlightPoint?: { lat: number; lon: number; color: string };
}

const ACCENT_COLORS = {
  accent: "#60a5fa",
  amber: "#fbbf24",
  rose: "#fb7185",
  emerald: "#34d399",
} as const;

export function ShareCardTrigger({
  kind,
  geo,
  exportSlug,
  badge,
  headline,
  subline,
  percentileLabel,
  percentilePct,
  metrics,
  sourceLine,
  highlightBairroId,
  highlightPoint,
}: ShareCardProps) {
  const [format, setFormat] = useState<"feed" | "stories">("feed");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);

  const cardW = 420;
  const cardH = format === "stories" ? 746 : 525;
  const mapW = 372;
  const mapH = format === "stories" ? 260 : 162;

  const { paths, pointXY } = useMemo(() => {
    const fc = geo.bairros as unknown as GeoJSON.FeatureCollection;
    const projection = geoMercator().fitExtent(
      [
        [10, 10],
        [mapW - 10, mapH - 10],
      ],
      fc,
    );
    const pathGen = geoPath(projection);
    const builtPaths = geo.bairros.features.map((f) => ({
      id: f.properties.id,
      d: pathGen(f as unknown as GeoJSON.Feature) ?? "",
    }));
    const pt = highlightPoint
      ? projection([highlightPoint.lon, highlightPoint.lat])
      : null;
    return {
      paths: builtPaths,
      pointXY: pt ? { x: pt[0], y: pt[1] } : null,
    };
  }, [geo, mapW, mapH, highlightPoint]);

  async function handleExport() {
    if (!cardRef.current) return;
    setBusy(true);
    setStatus("");
    try {
      await image(cardRef.current, `${exportSlug}-${format}`, {
        width: cardW,
        height: cardH,
        backgroundColor: "#0B0E14",
      });
      setStatus("PNG 2× salvo!");
      window.setTimeout(() => setStatus(""), 2800);
    } catch {
      setStatus("Erro ao gerar imagem");
      window.setTimeout(() => setStatus(""), 2800);
    } finally {
      setBusy(false);
    }
  }

  const accentHex = kind === "apagao" ? "#fb7185" : "#fbbf24";
  const barFill =
    percentilePct !== null && percentilePct <= 25
      ? "#f43f5e"
      : percentilePct !== null && percentilePct <= 50
        ? "#f59e0b"
        : "#3b82f6";

  return (
    <div
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
      data-skip="1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Share2
            className="size-4 shrink-0 text-[var(--accent-ink)]"
            aria-hidden="true"
          />
          <h3 className="font-display text-sm font-bold text-[var(--ink)]">
            Card pronto para WhatsApp / Stories
          </h3>
        </div>
        <span className="badge font-mono-num text-[10px]">
          {format === "stories" ? "840×1492" : "840×1050"} PNG
        </span>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
        Gera um pôster editorial em alta resolução com mini-mapa de Teresina,
        dados oficiais e fonte verificada — funciona igual no celular e no
        computador.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5"
          role="group"
          aria-label="Formato do card compartilhável"
        >
          <button
            type="button"
            aria-pressed={format === "feed"}
            onClick={() => setFormat("feed")}
            className={`min-h-[40px] rounded-md px-2.5 text-xs font-semibold transition-colors sm:min-h-[32px] ${
              format === "feed"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            4:5 Feed / Zap
          </button>
          <button
            type="button"
            aria-pressed={format === "stories"}
            onClick={() => setFormat("stories")}
            className={`min-h-[40px] rounded-md px-2.5 text-xs font-semibold transition-colors sm:min-h-[32px] ${
              format === "stories"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            9:16 Stories
          </button>
        </div>

        <button
          type="button"
          className="btn-primary text-xs"
          disabled={busy}
          onClick={handleExport}
        >
          <ImageDown className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{busy ? "Gerando…" : status || "Baixar card (PNG 2×)"}</span>
        </button>
      </div>

      {/* Pôster fixo off-screen via position:fixed para nunca afetar scrollWidth nem LCP */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-9999px",
          top: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div
          ref={cardRef}
          style={{
            width: `${cardW}px`,
            height: `${cardH}px`,
            backgroundColor: "#0B0E14",
            backgroundImage:
              "radial-gradient(60% 45% at 15% 8%, rgba(37,99,235,0.28), transparent 72%), radial-gradient(55% 45% at 88% 12%, rgba(245,158,11,0.18), transparent 70%)",
            color: "#F8FAFC",
            fontFamily: "var(--sans)",
            padding: format === "stories" ? "24px" : "18px 22px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: format === "stories" ? "12px" : "8px",
            boxSizing: "border-box",
            border: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          {/* Topo */}
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                marginBottom: format === "stories" ? "20px" : "12px",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#93C5FD",
                }}
              >
                Rede Teresinapédia · Especial #03
              </span>
              <span
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: "999px",
                  border: `1px solid ${accentHex}66`,
                  backgroundColor: `${accentHex}22`,
                  color: accentHex,
                  whiteSpace: "nowrap",
                }}
              >
                {badge}
              </span>
            </div>

            <div
              style={{
                fontFamily: "var(--display)",
                fontSize: format === "stories" ? "25px" : "21px",
                fontWeight: 700,
                lineHeight: 1.15,
                letterSpacing: "-0.025em",
                color: "#FFFFFF",
              }}
            >
              {headline}
            </div>
            <div
              style={{
                marginTop: "6px",
                fontSize: format === "stories" ? "13px" : "12px",
                lineHeight: 1.4,
                color: "#CBD5E1",
              }}
            >
              {subline}
            </div>
          </div>

          {/* Mini-mapa SVG de Teresina */}
          <div
            style={{
              borderRadius: "14px",
              border: "1px solid rgba(255,255,255,0.12)",
              backgroundColor: "rgba(15,23,42,0.72)",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              height: `${mapH}px`,
            }}
          >
            <svg
              width={mapW}
              height={mapH}
              viewBox={`0 0 ${mapW} ${mapH}`}
              fill="none"
            >
              <g>
                {paths.map((p) => {
                  const isTarget = Boolean(
                    highlightBairroId && p.id === highlightBairroId,
                  );
                  return (
                    <path
                      key={p.id}
                      d={p.d}
                      fill={
                        isTarget
                          ? accentHex
                          : "rgba(148,163,184,0.18)"
                      }
                      stroke={
                        isTarget
                          ? "#FFFFFF"
                          : "rgba(255,255,255,0.16)"
                      }
                      strokeWidth={isTarget ? 1.8 : 0.5}
                    />
                  );
                })}
              </g>
              {pointXY && highlightPoint && (
                <g transform={`translate(${pointXY.x}, ${pointXY.y})`}>
                  <circle r="24" fill={highlightPoint.color} fillOpacity="0.28" />
                  <circle r="13" fill={highlightPoint.color} fillOpacity="0.52" />
                  <circle
                    r="8"
                    fill={highlightPoint.color}
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                  />
                </g>
              )}
            </svg>
          </div>

          {/* Barra de percentil + grid de métricas */}
          <div>
            {percentileLabel && percentilePct !== null && (
              <div style={{ marginBottom: format === "stories" ? "16px" : "10px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#E2E8F0",
                    marginBottom: "5px",
                  }}
                >
                  <span>{percentileLabel}</span>
                  <span style={{ fontFamily: "var(--mono)", color: barFill }}>
                    Top {percentilePct}%
                  </span>
                </div>
                <div
                  style={{
                    height: "7px",
                    borderRadius: "999px",
                    backgroundColor: "rgba(255,255,255,0.12)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(8, Math.min(100, 100 - percentilePct + 12))}%`,
                      height: "100%",
                      borderRadius: "999px",
                      backgroundColor: barFill,
                    }}
                  />
                </div>
              </div>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
              }}
            >
              {metrics.slice(0, 4).map((m) => (
                <div
                  key={m.label}
                  style={{
                    borderRadius: "10px",
                    border: "1px solid rgba(255,255,255,0.12)",
                    backgroundColor: "rgba(255,255,255,0.04)",
                    padding: format === "stories" ? "11px 12px" : "8px 10px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "10px",
                      color: "#94A3B8",
                      fontWeight: 600,
                    }}
                  >
                    {m.label}
                  </div>
                  <div
                    style={{
                      marginTop: "2px",
                      fontFamily: "var(--mono)",
                      fontSize: format === "stories" ? "17px" : "15px",
                      fontWeight: 700,
                      color: m.accent ? ACCENT_COLORS[m.accent] : "#FFFFFF",
                    }}
                  >
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Rodapé editorial */}
            <div
              style={{
                marginTop: format === "stories" ? "18px" : "12px",
                paddingTop: "10px",
                borderTop: "1px solid rgba(255,255,255,0.12)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                fontFamily: "var(--mono)",
                fontSize: "9.5px",
                color: "#94A3B8",
              }}
            >
              <span style={{ minWidth: 0 }}>{sourceLine}</span>
              <span
                style={{
                  color: "#93C5FD",
                  fontWeight: 700,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  alignSelf: "center",
                }}
              >
                teresinapedia.online/infra
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
