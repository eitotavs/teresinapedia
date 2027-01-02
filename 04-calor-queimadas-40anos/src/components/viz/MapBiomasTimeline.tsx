"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { MapBiomasAno } from "@/lib/types";
import { formatDec, formatHa, formatInt, formatPct } from "@/lib/format";

const CLASSES = [
  {
    key: "urbana" as const,
    haKey: "urbana_ha" as const,
    pctKey: "urbana_pct" as const,
    label: "Cidade construída (ruas e casas)",
    color: "var(--sem-rose)",
  },
  {
    key: "vegetacao_nativa" as const,
    haKey: "vegetacao_nativa_ha" as const,
    pctKey: "vegetacao_nativa_pct" as const,
    label: "Mata nativa e cerrado",
    color: "var(--sem-emerald)",
  },
  {
    key: "agropecuaria" as const,
    haKey: "agropecuaria_ha" as const,
    pctKey: "agropecuaria_pct" as const,
    label: "Pasto e roças (zona rural)",
    color: "var(--sem-amber)",
  },
  {
    key: "agua" as const,
    haKey: "agua_ha" as const,
    pctKey: "agua_pct" as const,
    label: "Rios e lagoas",
    color: "var(--accent)",
  },
  {
    key: "outras" as const,
    haKey: "outras_ha" as const,
    pctKey: "outras_pct" as const,
    label: "Solo exposto e outros",
    color: "var(--ink-muted)",
  },
];

export function MapBiomasTimeline({
  serie,
  selectedYear,
  compareYear,
  onSelectYear,
  onOpenYearFicha,
}: {
  serie: MapBiomasAno[];
  selectedYear: number;
  compareYear: number;
  onSelectYear: (year: number) => void;
  onOpenYearFicha: (year: number) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(2);

  const stageRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const cursorLineRef = useRef<SVGLineElement>(null);
  const yearBadgeRef = useRef<HTMLDivElement>(null);

  const firstYear = serie[0]?.ano ?? 1985;
  const lastYear = serie[serie.length - 1]?.ano ?? 2025;

  const current = useMemo(
    () => serie.find((s) => s.ano === selectedYear) ?? serie[serie.length - 1],
    [serie, selectedYear],
  );
  const baseline = useMemo(
    () => serie.find((s) => s.ano === compareYear) ?? serie[0],
    [serie, compareYear],
  );
  const [initialSnapshot] = useState(() => current);
  const isFirstAnimateRef = useRef(true);

  // Playback timer
  useEffect(() => {
    if (!playing) return;
    const ms = speed === 4 ? 140 : speed === 2 ? 280 : 520;
    const id = window.setInterval(() => {
      onSelectYear(selectedYear >= lastYear ? firstYear : selectedYear + 1);
    }, ms);
    return () => window.clearInterval(id);
  }, [playing, speed, selectedYear, firstYear, lastYear, onSelectYear]);

  // Coordenadas do gráfico de área empilhada (0% → 100%)
  const svgW = 640;
  const svgH = 260;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const xForYear = (ano: number) => {
    const span = Math.max(1, lastYear - firstYear);
    return Number((padL + ((ano - firstYear) / span) * plotW).toFixed(2));
  };
  const yForPct = (pct: number) =>
    Number((padT + plotH - (pct / 100) * plotH).toFixed(2));

  // GSAP contínuo (sem revert() a cada tick para interpolar suavemente) respeitando prefers-reduced-motion
  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isInitial = isFirstAnimateRef.current;
    isFirstAnimateRef.current = false;
    const dur = reduce || isInitial ? 0 : playing ? 0.16 : 0.28;

    CLASSES.forEach((cls) => {
      const el = barRefs.current[cls.key];
      if (!el) return;
      const ratio = Math.max(0.015, Math.min(1, current[cls.pctKey] / 100));
      gsap.to(el, {
        scaleX: ratio,
        transformOrigin: "left center",
        duration: dur,
        ease: "power2.out",
        overwrite: "auto",
      });
    });

    if (cursorLineRef.current) {
      const targetX = Number((xForYear(current.ano) - padL).toFixed(2));
      gsap.to(cursorLineRef.current, {
        x: targetX,
        duration: dur,
        ease: "power2.out",
        overwrite: "auto",
      });
    }

    if (yearBadgeRef.current && !reduce && !playing && !isInitial) {
      gsap.fromTo(
        yearBadgeRef.current,
        { scale: 0.96 },
        { scale: 1, duration: 0.2, ease: "power2.out", overwrite: "auto" },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.ano, playing]);

  useEffect(() => {
    const bars = barRefs.current;
    const cursor = cursorLineRef.current;
    const badge = yearBadgeRef.current;
    return () => {
      Object.values(bars).forEach((el) => {
        if (el) gsap.killTweensOf(el);
      });
      if (cursor) gsap.killTweensOf(cursor);
      if (badge) gsap.killTweensOf(badge);
    };
  }, []);

  const stackedPaths = useMemo(() => {
    // Ordem empilhada de baixo para cima: urbana, agua, agropecuaria, outras, vegetacao_nativa
    const order = [
      { key: "urbana_pct" as const, color: "var(--sem-rose)", label: "Área Urbanizada" },
      { key: "agua_pct" as const, color: "var(--accent)", label: "Rios e Corpos d'Água" },
      { key: "agropecuaria_pct" as const, color: "var(--sem-amber)", label: "Agropecuária" },
      { key: "outras_pct" as const, color: "var(--ink-muted)", label: "Outras" },
      { key: "vegetacao_nativa_pct" as const, color: "var(--sem-emerald)", label: "Vegetação Nativa" },
    ];

    const cumBottom = serie.map(() => 0);
    return order.map((layer) => {
      const topPts: Array<[number, number]> = [];
      const botPts: Array<[number, number]> = [];
      serie.forEach((s, i) => {
        const b = cumBottom[i];
        const t = Math.min(100, b + s[layer.key]);
        const x = xForYear(s.ano);
        topPts.push([x, yForPct(t)]);
        botPts.push([x, yForPct(b)]);
        cumBottom[i] = t;
      });
      const dTop = topPts
        .map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" ");
      const dBot = botPts
        .reverse()
        .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" ");
      return { ...layer, d: `${dTop} ${dBot} Z` };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serie]);

  // Anel donut SVG proporcional do ano selecionado
  const ringR = 54;
  const ringC = 2 * Math.PI * ringR;
  const ringSegments = useMemo(() => {
    const result: Array<{
      key: string;
      color: string;
      dash: number;
      offset: number;
    }> = [];
    let acc = 0;
    for (const cls of CLASSES) {
      const len = (current[cls.pctKey] / 100) * ringC;
      result.push({
        key: cls.key,
        color: cls.color,
        dash: len,
        offset: -acc,
      });
      acc += len;
    }
    return result;
  }, [current, ringC]);

  const urbanGrowthVsBase =
    baseline.urbana_ha > 0
      ? Math.round((current.urbana_ha / baseline.urbana_ha) * 100) / 100
      : null;

  return (
    <div ref={stageRef} className="space-y-4">
      {/* Barra de controles temporais */}
      <div
        data-skip="true"
        className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-3.5 sm:p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="timeline-play"
              onClick={() => {
                if (!playing && selectedYear >= lastYear) {
                  onSelectYear(firstYear);
                }
                setPlaying((p) => !p);
              }}
              className="btn-press inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white"
            >
              {playing ? (
                <>
                  <Pause className="size-3.5" aria-hidden="true" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="size-3.5" aria-hidden="true" />
                  <span>Animar 41 anos</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onSelectYear(firstYear);
              }}
              aria-label="Voltar para 1985"
              className="btn-press hover-surface inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>1985</span>
            </button>

            <div
              role="group"
              aria-label="Velocidade da animação"
              className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
            >
              {([1, 2, 4] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  aria-pressed={speed === s}
                  className={`min-h-8 cursor-pointer rounded-full px-2.5 font-mono-num font-semibold ${
                    speed === s
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[1985, 1995, 2005, 2015, lastYear].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  onSelectYear(yr);
                }}
                className={`btn-press min-h-9 cursor-pointer rounded-full border px-3 font-mono-num text-xs font-semibold ${
                  selectedYear === yr
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)]"
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <label
              htmlFor="mapbiomas-year-slider"
              className="min-w-0 font-semibold text-[var(--ink-secondary)]"
            >
              Linha do tempo (MapBiomas Col. 11)
            </label>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono-num text-xs font-bold text-[var(--accent-ink)]">
              Ano: {selectedYear}
            </span>
          </div>
          <input
            id="mapbiomas-year-slider"
            data-testid="year-slider"
            type="range"
            min={firstYear}
            max={lastYear}
            step={1}
            value={selectedYear}
            onChange={(e) => {
              setPlaying(false);
              onSelectYear(Number(e.target.value));
            }}
            className="tp-slider mt-1"
          />
          <div className="flex justify-between font-mono-num text-[10px] text-[var(--ink-muted)]">
            <span>{firstYear}</span>
            <span>1995</span>
            <span>2005</span>
            <span>2015</span>
            <span>{lastYear}</span>
          </div>
        </div>
      </div>

      {/* Palco visual: Composição territorial animada + Área empilhada 1985–2025 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[0.95fr_1.25fr]">
        {/* Anel territorial + barras GSAP */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-4">
          <div className="flex items-center justify-between gap-3">
            <div ref={yearBadgeRef}>
              <div className="text-[11px] font-semibold text-[var(--accent-ink)]">
                Como estava Teresina em
              </div>
              <div
                data-testid="active-year-heading"
                className="font-display text-3xl font-bold tracking-tight tabular-nums text-[var(--ink)]"
              >
                {current.ano}
              </div>
            </div>

            <svg
              viewBox="0 0 132 132"
              role="img"
              aria-label={`Distribuição de uso da terra em ${current.ano}`}
              className="size-24 shrink-0"
            >
              <g transform="rotate(-90 66 66)">
                {ringSegments.map((seg) => (
                  <circle
                    key={seg.key}
                    cx="66"
                    cy="66"
                    r={ringR}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={`${seg.dash} ${ringC}`}
                    strokeDashoffset={seg.offset}
                  />
                ))}
              </g>
              <text
                x="66"
                y="63"
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill="var(--ink)"
                className="font-mono-num"
              >
                {formatDec(current.urbana_pct, 1)}%
              </text>
              <text
                x="66"
                y="78"
                textAnchor="middle"
                fontSize="8.5"
                fill="var(--ink-muted)"
              >
                urbana
              </text>
            </svg>
          </div>

          <div className="mt-3 space-y-2.5">
            {CLASSES.map((cls) => (
              <div key={cls.key}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                    <i
                      className="inline-block size-2 rounded-full"
                      style={{ backgroundColor: cls.color }}
                      aria-hidden="true"
                    />
                    {cls.label}
                  </span>
                  <span className="font-mono-num font-semibold text-[var(--ink)]">
                    {formatHa(current[cls.haKey])}{" "}
                    <span className="text-[var(--ink-muted)]">
                      ({formatPct(current[cls.pctKey])})
                    </span>
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--border)]">
                  <div
                    ref={(el) => {
                      barRefs.current[cls.key] = el;
                    }}
                    className="h-full w-full rounded-full"
                    style={{
                      backgroundColor: cls.color,
                      transformOrigin: "left center",
                      transform: `scaleX(${Number(Math.max(0.015, initialSnapshot[cls.pctKey] / 100).toFixed(4))})`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-3 text-xs">
            <p className="text-[11px] leading-snug text-[var(--ink-muted)]">
              Conta todo o município (cidade + zona rural:{" "}
              {formatInt(current.total_ha)} ha · 1 ha ≈ 1,4 campo de futebol).
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[var(--ink-secondary)]">
                vs {baseline.ano}:{" "}
                <strong className="font-mono-num text-[var(--ink)]">
                  {urbanGrowthVsBase !== null
                    ? `${formatDec(urbanGrowthVsBase, 2)}× área urbana`
                    : "—"}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => onOpenYearFicha(current.ano)}
                className="btn-press cursor-pointer font-semibold text-[var(--accent-ink)] hover:underline"
              >
                Abrir ficha de {current.ano}
              </button>
            </div>
          </div>
        </div>

        {/* Gráfico de área empilhada (1985–2025) clicável */}
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--glass-inner)] p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-bold text-[var(--ink)]">
              Como o chão de Teresina mudou ({firstYear}–{lastYear})
            </span>
            <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
              Total: {formatInt(current.total_ha)} ha
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            role="img"
            aria-label={`Gráfico de área empilhada do uso da terra em Teresina de ${firstYear} a ${lastYear}`}
            className="h-auto w-full select-none"
          >
            {[0, 25, 50, 75, 100].map((tick) => {
              const y = yForPct(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    stroke="var(--chart-grid)"
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9.5"
                    fill="var(--ink-muted)"
                    className="font-mono-num"
                  >
                    {tick}%
                  </text>
                </g>
              );
            })}

            {stackedPaths.map((layer) => (
              <path
                key={layer.key}
                d={layer.d}
                fill={layer.color}
                fillOpacity={0.78}
              />
            ))}

            {/* Linha de referência do ano comparado */}
            <line
              x1={xForYear(baseline.ano)}
              x2={xForYear(baseline.ano)}
              y1={padT}
              y2={padT + plotH}
              stroke="var(--ink)"
              strokeOpacity={0.45}
              strokeWidth={1.2}
              strokeDasharray="3 3"
            />

            {/* Cursor animado por GSAP do ano ativo */}
            <line
              ref={cursorLineRef}
              x1={padL}
              x2={padL}
              y1={padT}
              y2={padT + plotH}
              stroke="var(--ink)"
              strokeWidth={2.2}
              style={{
                transform: `translateX(${Number((xForYear(initialSnapshot.ano) - padL).toFixed(2))}px)`,
              }}
            />

            {/* Áreas clicáveis invisíveis por ano */}
            {serie.map((s) => {
              const cx = xForYear(s.ano);
              const w = plotW / serie.length;
              return (
                <rect
                  key={s.ano}
                  x={cx - w / 2}
                  y={padT}
                  width={w}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onClick={() => {
                    setPlaying(false);
                    onSelectYear(s.ano);
                  }}
                >
                  <title>
                    {`${s.ano}: Urbana ${formatPct(s.urbana_pct)} · Veg. Nativa ${formatPct(s.vegetacao_nativa_pct)} · Agro ${formatPct(s.agropecuaria_pct)}`}
                  </title>
                </rect>
              );
            })}

            {[1985, 1995, 2005, 2015, lastYear].map((yr) => (
              <text
                key={yr}
                x={xForYear(yr)}
                y={svgH - 8}
                textAnchor="middle"
                fontSize="10"
                fill="var(--ink-muted)"
                className="font-mono-num"
              >
                {yr}
              </text>
            ))}
          </svg>

          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Clique em qualquer ano do gráfico ou arraste o controle acima. Linha
            tracejada indica o ano de referência ({baseline.ano}).
          </p>
        </div>
      </div>
    </div>
  );
}
