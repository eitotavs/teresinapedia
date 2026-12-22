"use client";
import { useState } from "react";
import { stats, type Flight } from "@/lib/model";
import { num } from "./shared";

const DAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const AIRPORT_NAMES: Record<string, string> = {
  SBGR: "Guarulhos",
  SBKP: "Campinas",
  SBGL: "Galeão",
  SBBR: "Brasília",
  SBFZ: "Fortaleza",
  SBRF: "Recife",
  SBCF: "Confins",
  SBSP: "Congonhas",
  SBAR: "Aracaju",
};

const COMPANIES: Record<string, string> = {
  GLO: "Gol",
  TAM: "LATAM",
  AZU: "Azul",
};

// Posições esquemáticas estilizadas ao redor de SBTE (centro 220, 145)
const ROUTE_COORDS: Record<string, { x: number; y: number; anchor: "start" | "middle" | "end" }> = {
  SBFZ: { x: 344, y: 78, anchor: "start" },
  SBRF: { x: 368, y: 146, anchor: "start" },
  SBAR: { x: 344, y: 204, anchor: "start" },
  SBBR: { x: 108, y: 178, anchor: "end" },
  SBCF: { x: 294, y: 230, anchor: "start" },
  SBGL: { x: 322, y: 262, anchor: "start" },
  SBKP: { x: 122, y: 238, anchor: "end" },
  SBSP: { x: 174, y: 274, anchor: "end" },
  SBGR: { x: 238, y: 274, anchor: "start" },
};

function dayOfWeek(prevista: string): number {
  const iso = prevista.slice(0, 10);
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function riskColorHex(risco: number | null): string {
  if (risco === null) return "#71717a";
  if (risco >= 0.14) return "#f43f5e";
  if (risco >= 0.08) return "#f59e0b";
  return "#10b981";
}

export function DelayHistogram({ flights }: { flights: Flight[] }) {
  const buckets = [
    {
      label: "Antecipado (<0m)",
      color: "var(--chart-emerald)",
      count: flights.filter(
        (f) => f.situacao === "REALIZADO" && f.minutos !== null && f.minutos < 0,
      ).length,
    },
    {
      label: "No horário (0–15m)",
      color: "var(--chart-emerald)",
      opacity: 0.72,
      count: flights.filter(
        (f) =>
          f.situacao === "REALIZADO" &&
          f.minutos !== null &&
          f.minutos >= 0 &&
          f.minutos <= 15,
      ).length,
    },
    {
      label: "Leve (16–30m)",
      color: "var(--chart-amber)",
      count: flights.filter(
        (f) =>
          f.situacao === "REALIZADO" &&
          f.minutos !== null &&
          f.minutos > 15 &&
          f.minutos <= 30,
      ).length,
    },
    {
      label: "Moderado (31–60m)",
      color: "var(--chart-amber)",
      opacity: 0.72,
      count: flights.filter(
        (f) =>
          f.situacao === "REALIZADO" &&
          f.minutos !== null &&
          f.minutos > 30 &&
          f.minutos <= 60,
      ).length,
    },
    {
      label: "Grave (61–120m)",
      color: "var(--chart-rose)",
      opacity: 0.85,
      count: flights.filter(
        (f) =>
          f.situacao === "REALIZADO" &&
          f.minutos !== null &&
          f.minutos > 60 &&
          f.minutos <= 120,
      ).length,
    },
    {
      label: "Severo (>120m)",
      color: "var(--chart-rose)",
      count: flights.filter(
        (f) =>
          f.situacao === "REALIZADO" &&
          f.minutos !== null &&
          f.minutos > 120,
      ).length,
    },
    {
      label: "Cancelado",
      color: "var(--chart-rose)",
      opacity: 0.65,
      count: flights.filter((f) => f.situacao === "CANCELADO").length,
    },
  ];

  const total = buckets.reduce((a, b) => a + b.count, 0);
  const max = Math.max(1, ...buckets.map((b) => b.count));

  if (!total) return <p>Sem voos classificados neste recorte.</p>;

  return (
    <div>
      <div className="hist-list">
        {buckets.map((b) => (
          <div className="hist-row" key={b.label}>
            <span className="hist-label">{b.label}</span>
            <span className="hist-track" aria-hidden="true">
              <span
                className="hist-fill"
                style={{
                  width: `${b.count ? Math.max(1.5, (b.count * 100) / max) : 0}%`,
                  backgroundColor: b.color,
                  opacity: b.opacity ?? 1,
                }}
              />
            </span>
            <span className="hist-val">
              {b.count} ({num((b.count * 100) / total, 1)}%)
            </span>
          </div>
        ))}
      </div>
      <small>
        Base de {total} voos classificados (realizados com horário medido +
        cancelados). Antecipações aparecem na primeira barra.
      </small>
    </div>
  );
}

export function ScheduleHeatmap({
  flights,
  activeHour,
  onSelectHour,
}: {
  flights: Flight[];
  activeHour: string;
  onSelectHour: (hour: string) => void;
}) {
  const [metric, setMetric] = useState<"risco" | "volume">("risco");
  const [readout, setReadout] = useState<string>(
    "Passe ou toque em uma célula para ver risco histórico e volume.",
  );

  // Mantém apenas horas com operação neste recorte (evita colunas vazias)
  const hours = Array.from(
    new Set(flights.map((f) => f.prevista.slice(11, 13))),
  ).sort();

  if (!hours.length) return <p>Sem horários neste recorte.</p>;

  // Calcula o horário mais crítico (com filtro mínimo n>=10 para evitar outliers n=1)
  const hourStats = hours
    .map((h) => {
      const s = stats(flights.filter((f) => f.prevista.slice(11, 13) === h));
      return { hour: h, ...s };
    })
    .filter((h) => h.avaliados >= 10 && h.risco !== null);
  const worstHour = hourStats.length
    ? [...hourStats].sort((a, b) => (b.risco ?? 0) - (a.risco ?? 0))[0]
    : null;
  const bestHour = hourStats.length > 1
    ? [...hourStats].sort((a, b) => (a.risco ?? 1) - (b.risco ?? 1))[0]
    : null;

  const cellData = new Map<string, { n: number; risco: number | null; previstos: number }>();
  let maxVol = 1;
  for (let d = 0; d < 7; d++) {
    for (const h of hours) {
      const subset = flights.filter(
        (f) => dayOfWeek(f.prevista) === d && f.prevista.slice(11, 13) === h,
      );
      const s = stats(subset);
      cellData.set(`${d}-${h}`, { n: s.avaliados, risco: s.risco, previstos: s.previstos });
      if (s.avaliados > maxVol) maxVol = s.avaliados;
    }
  }

  return (
    <div>
      <div className="chart-controls-row" style={{ marginTop: 4 }} data-skip>
        <div
          className="seg-group"
          role="group"
          aria-label="Métrica do mapa de horários"
        >
          <button
            type="button"
            className="seg-btn"
            aria-pressed={metric === "risco"}
            onClick={() => setMetric("risco")}
          >
            Risco (%)
          </button>
          <button
            type="button"
            className="seg-btn"
            aria-pressed={metric === "volume"}
            onClick={() => setMetric("volume")}
          >
            Volume
          </button>
        </div>
        <div className="chart-legend" style={{ margin: 0 }}>
          {metric === "risco" ? (
            <>
              <span className="chart-legend-item">
                <span className="swatch-box" style={{ background: "#10b981" }} />
                &lt;8%
              </span>
              <span className="chart-legend-item">
                <span className="swatch-box" style={{ background: "#f59e0b" }} />
                8–14%
              </span>
              <span className="chart-legend-item">
                <span className="swatch-box" style={{ background: "#f43f5e" }} />
                &gt;14%
              </span>
            </>
          ) : (
            <span className="chart-legend-item">
              <span className="swatch-box" style={{ background: "#3b82f6" }} />
              Mais intenso = mais voos
            </span>
          )}
        </div>
      </div>

      {worstHour && (
        <div className="heatmap-verdict" data-skip>
          <button
            type="button"
            className="heatmap-verdict-chip is-bad"
            onClick={() =>
              onSelectHour(
                activeHour === `${worstHour.hour}h` ? "" : `${worstHour.hour}h`,
              )
            }
          >
            Mais crítico: <strong>{worstHour.hour}h</strong> (
            {num((worstHour.risco ?? 0) * 100, 1)}% risco · n={worstHour.avaliados})
          </button>
          {bestHour && bestHour.hour !== worstHour.hour && (
            <button
              type="button"
              className="heatmap-verdict-chip is-good"
              onClick={() =>
                onSelectHour(
                  activeHour === `${bestHour.hour}h` ? "" : `${bestHour.hour}h`,
                )
              }
            >
              Mais pontual: <strong>{bestHour.hour}h</strong> (
              {num((bestHour.risco ?? 0) * 100, 1)}% · n={bestHour.avaliados})
            </button>
          )}
        </div>
      )}

      <div className="chart-readout" data-skip aria-live="polite">
        <span>{readout}</span>
      </div>

      <div className="heatmap-scroll">
        <div
          className="heatmap-grid"
          style={{
            gridTemplateColumns: `32px repeat(${hours.length}, minmax(20px, 1fr))`,
          }}
        >
          <span className="heatmap-head" aria-hidden="true" />
          {hours.map((h) => {
            const label = `${h}h`;
            return (
              <button
                key={h}
                type="button"
                className="heatmap-head"
                aria-pressed={activeHour === label}
                onClick={() => onSelectHour(activeHour === label ? "" : label)}
                title={`Filtrar horário ${label}`}
              >
                {h}
              </button>
            );
          })}

          {DAY_LABELS.map((day, d) => (
            <div key={day} style={{ display: "contents" }}>
              <span className="heatmap-day">{day}</span>
              {hours.map((h) => {
                const cell = cellData.get(`${d}-${h}`)!;
                if (!cell.n) {
                  return (
                    <span
                      key={`${d}-${h}`}
                      className="heatmap-cell empty"
                      aria-hidden="true"
                    />
                  );
                }
                const low = cell.n < 15;
                const bg =
                  metric === "risco"
                    ? cell.risco !== null && cell.risco >= 0.14
                      ? `rgba(244, 63, 94, ${low ? 0.35 : 0.72})`
                      : cell.risco !== null && cell.risco >= 0.08
                        ? `rgba(245, 158, 11, ${low ? 0.32 : 0.65})`
                        : `rgba(16, 185, 129, ${low ? 0.25 : 0.45})`
                    : `rgba(59, 130, 246, ${Math.max(0.16, (cell.n / maxVol) * 0.85)})`;
                const text =
                  metric === "risco"
                    ? `${Math.round((cell.risco ?? 0) * 100)}`
                    : `${cell.n}`;
                const msg = `${day} ${h}h · ${cell.risco === null ? "—" : num(cell.risco * 100, 1) + "% risco"} · ${cell.n} voos avaliáveis${low ? " (amostra pequena)" : ""}`;
                return (
                  <button
                    key={`${d}-${h}`}
                    type="button"
                    className={`heatmap-cell${low ? " low-n" : ""}`}
                    style={{ backgroundColor: bg }}
                    aria-label={msg}
                    onMouseEnter={() => setReadout(msg)}
                    onFocus={() => setReadout(msg)}
                    onClick={() => {
                      setReadout(msg);
                      onSelectHour(activeHour === `${h}h` ? "" : `${h}h`);
                    }}
                  >
                    {text}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <small>
        Clique no horário ou célula para filtrar. Borda tracejada indica amostra
        pequena (n &lt; 15 voos). Padrão histórico — não prevê um voo específico.
      </small>
    </div>
  );
}

export function RouteRadialMap({
  flights,
  incoming,
  activeAirport,
  onSelectAirport,
}: {
  flights: Flight[];
  incoming: boolean;
  activeAirport: string;
  onSelectAirport: (formatted: string) => void;
}) {
  const [readout, setReadout] = useState(
    "Clique em um aeroporto para filtrar a rota.",
  );
  const groups = new Map<string, Flight[]>();
  for (const f of flights) {
    const code = incoming ? f.origem : f.destino;
    const list = groups.get(code) ?? [];
    list.push(f);
    groups.set(code, list);
  }
  const routes = Array.from(groups.entries())
    .map(([code, list]) => ({
      code,
      name: AIRPORT_NAMES[code] ?? code,
      formatted: AIRPORT_NAMES[code] ? `${AIRPORT_NAMES[code]} · ${code}` : code,
      ...stats(list),
    }))
    .sort((a, b) => b.previstos - a.previstos);

  const maxPrev = Math.max(1, ...routes.map((r) => r.previstos));
  const cx = 220;
  const cy = 128;

  // Fallback circular caso surja algum código não mapeado
  const getCoord = (code: string, idx: number) => {
    if (ROUTE_COORDS[code]) return ROUTE_COORDS[code];
    const angle = (idx / Math.max(1, routes.length)) * Math.PI * 2;
    return {
      x: cx + Math.cos(angle) * 125,
      y: cy + Math.sin(angle) * 95,
      anchor: "middle" as const,
    };
  };

  return (
    <div>
      <div className="chart-legend" style={{ marginTop: 4 }}>
        <span className="chart-legend-item">
          <span className="swatch-box" style={{ background: "#10b981", borderRadius: 999 }} />
          Risco &lt;8%
        </span>
        <span className="chart-legend-item">
          <span className="swatch-box" style={{ background: "#f59e0b", borderRadius: 999 }} />
          8–14%
        </span>
        <span className="chart-legend-item">
          <span className="swatch-box" style={{ background: "#f43f5e", borderRadius: 999 }} />
          &gt;14%
        </span>
        <span className="chart-legend-item">
          Espessura = nº de voos
        </span>
      </div>

      <div className="chart-readout" data-skip aria-live="polite">
        <span>{readout}</span>
      </div>

      <div className="route-map-wrap">
        <svg
          className="route-map-svg"
          viewBox="0 0 460 308"
          role="img"
          aria-label="Diagrama radial das rotas conectadas a Teresina (SBTE)"
        >
          {/* Anéis guia */}
          <circle cx={cx} cy={cy} r="72" fill="none" stroke="rgba(148,163,184,0.16)" strokeDasharray="3 4" />
          <circle cx={cx} cy={cy} r="136" fill="none" stroke="rgba(148,163,184,0.12)" strokeDasharray="3 4" />

          {/* Linhas de rota */}
          {routes.map((r, idx) => {
            const c = getCoord(r.code, idx);
            const active = activeAirport === r.formatted;
            const strokeW = Math.max(1.4, (r.previstos / maxPrev) * 5.5);
            const color = riskColorHex(r.risco);
            const low = r.avaliados < 30;
            const mx = (cx + c.x) / 2;
            const my = (cy + c.y) / 2 - 14;
            return (
              <path
                key={`line-${r.code}`}
                d={`M${cx} ${cy} Q${mx} ${my} ${c.x} ${c.y}`}
                fill="none"
                stroke={color}
                strokeWidth={active ? strokeW + 1.5 : strokeW}
                strokeOpacity={active ? 0.95 : low ? 0.45 : 0.7}
                strokeDasharray={low ? "4 3" : undefined}
              />
            );
          })}

          {/* Nó central SBTE */}
          <g>
            <circle cx={cx} cy={cy} r="22" fill="#2563eb" fillOpacity="0.18" />
            <circle cx={cx} cy={cy} r="13" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.5" />
            <text
              x={cx}
              y={cy + 3}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="var(--mono)"
            >
              THE
            </text>
            <text
              x={cx}
              y={cy - 20}
              textAnchor="middle"
              fill="currentColor"
              fontSize="10"
              fontWeight="700"
              fontFamily="var(--display)"
            >
              SBTE · Teresina
            </text>
          </g>

          {/* Nós dos aeroportos conectados */}
          {routes.map((r, idx) => {
            const c = getCoord(r.code, idx);
            const active = activeAirport === r.formatted;
            const color = riskColorHex(r.risco);
            const low = r.avaliados < 30;
            const rad = Math.max(5.5, Math.min(11, 5 + (r.previstos / maxPrev) * 6));
            const labelOffsetX =
              c.anchor === "start" ? rad + 5 : c.anchor === "end" ? -(rad + 5) : 0;
            const labelOffsetY = c.anchor === "middle" ? rad + 12 : 3;
            const msg = `${r.name} (${r.code}) · ${r.previstos} previstos · ${r.risco === null ? "—" : num(r.risco * 100, 1) + "% risco"} (n=${r.avaliados})${low ? " · amostra pequena" : ""}`;
            return (
              <g
                key={r.code}
                className="route-node"
                role="button"
                tabIndex={0}
                aria-label={msg}
                onMouseEnter={() => setReadout(msg)}
                onFocus={() => setReadout(msg)}
                onClick={() =>
                  onSelectAirport(active ? "" : r.formatted)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectAirport(active ? "" : r.formatted);
                  }
                }}
              >
                <circle
                  className="ring"
                  cx={c.x}
                  cy={c.y}
                  r={rad + 4}
                  fill="transparent"
                  stroke={active ? "var(--ink)" : color}
                  strokeOpacity={active ? 1 : 0.4}
                  strokeWidth={active ? 2 : 1}
                />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={rad}
                  fill={color}
                  fillOpacity={low ? 0.6 : 0.92}
                />
                <text
                  x={c.x + labelOffsetX}
                  y={c.y + labelOffsetY}
                  textAnchor={c.anchor}
                  fill="currentColor"
                  fontSize="9.5"
                  fontWeight={active ? "700" : "600"}
                  fontFamily="var(--display)"
                >
                  {r.name} ({r.risco === null ? "—" : num(r.risco * 100, 0) + "%"})
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <small>
        Diagrama esquemático (fora de escala geográfica). Linhas tracejadas
        sinalizam rotas com amostra pequena (n &lt; 30).
      </small>
    </div>
  );
}

export function AirlineBreakdown({
  flights,
  activeCompany,
  onSelectCompany,
}: {
  flights: Flight[];
  activeCompany: string;
  onSelectCompany: (name: string) => void;
}) {
  const byCode = new Map<string, Flight[]>();
  for (const f of flights) {
    const list = byCode.get(f.empresa) ?? [];
    list.push(f);
    byCode.set(f.empresa, list);
  }

  const main: { key: string; name: string; flights: Flight[]; clickable: boolean }[] = [];
  const others: Flight[] = [];

  for (const [code, list] of byCode.entries()) {
    const s = stats(list);
    if (s.avaliados < 10 && !COMPANIES[code]) {
      others.push(...list);
    } else {
      main.push({
        key: code,
        name: COMPANIES[code] ?? code,
        flights: list,
        clickable: true,
      });
    }
  }
  main.sort((a, b) => b.flights.length - a.flights.length);

  if (!main.length && !others.length) return <p>Sem companhias neste recorte.</p>;

  return (
    <div>
      <div className="chart-legend" style={{ marginTop: 4 }}>
        <span className="chart-legend-item">
          <span className="swatch-box" style={{ background: "var(--chart-emerald)" }} />
          ≤15 min
        </span>
        <span className="chart-legend-item">
          <span className="swatch-box" style={{ background: "var(--chart-amber)" }} />
          16–30 min
        </span>
        <span className="chart-legend-item">
          <span className="swatch-box" style={{ background: "var(--chart-rose)" }} />
          &gt;30 min / cancel.
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
        {main.map((g) => {
          const s = stats(g.flights);
          const mid = Math.max(0, s.medidos - s.pontuais - s.atrasos);
          const bad = s.atrasos + s.cancelados;
          const denom = Math.max(1, s.avaliados);
          const content = (
            <>
              <span className="airline-name">
                {g.name}
                <small>
                  n={s.avaliados}
                  {s.avaliados < 30 ? " · baixa" : ""}
                </small>
              </span>
              <span className="airline-bar" aria-hidden="true">
                <span
                  style={{
                    width: `${(s.pontuais * 100) / denom}%`,
                    backgroundColor: "var(--chart-emerald)",
                  }}
                />
                <span
                  style={{
                    width: `${(mid * 100) / denom}%`,
                    backgroundColor: "var(--chart-amber)",
                  }}
                />
                <span
                  style={{
                    width: `${(bad * 100) / denom}%`,
                    backgroundColor: "var(--chart-rose)",
                  }}
                />
              </span>
              <span className="airline-risk">
                {s.risco === null ? "—" : num(s.risco * 100, 1) + "%"}
              </span>
            </>
          );
          return (
            <button
              key={g.key}
              type="button"
              className="airline-row"
              aria-pressed={activeCompany === g.name}
              onClick={() =>
                onSelectCompany(activeCompany === g.name ? "" : g.name)
              }
            >
              {content}
            </button>
          );
        })}
      </div>
      <small>
        {others.length > 0
          ? `${others.length} ${others.length === 1 ? "voo" : "voos"} de outra companhia (${Array.from(new Set(others.map((f) => f.empresa))).join(", ")}) fora das barras comparativas por amostra insuficiente (n < 10). `
          : ""}
        Percentual à direita = risco histórico. Clique em uma companhia para
        filtrar.
      </small>
    </div>
  );
}
