"use client";

import React from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyClimatology } from "@/lib/types";
import { formatDecimal } from "@/lib/format";
import { useTheme } from "@/components/theme/ThemeProvider";

interface BroBroChartProps {
  months: MonthlyClimatology[];
}

/**
 * Climatologia mensal real de Teresina (Open-Meteo 2023–2026):
 * Barras de chuva em azul cirúrgico e linha de temperatura máxima destacando Set–Dez (B-R-O Bró).
 */
export function BroBroChart({ months }: BroBroChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const tickColor = isDark ? "#71717A" : "#64748B";
  const rainBarRegular = isDark ? "#3B82F6" : "#2563EB";
  const rainBarBro = isDark ? "#3F3F46" : "#CBD5E1";
  const tempLine = isDark ? "#F97316" : "#EA580C";
  const tempDotRegular = isDark ? "#FB923C" : "#F97316";
  const dotStroke = isDark ? "#111113" : "#FFFFFF";

  return (
    <div className="h-[310px] w-full sm:h-[350px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={months}
          margin={{ top: 12, right: 6, left: -12, bottom: 4 }}
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeDasharray="0"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            stroke={tickColor}
            tick={{ fill: tickColor, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            dy={6}
          />
          <YAxis
            yAxisId="rain"
            stroke={tickColor}
            tick={{ fill: tickColor, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            unit="mm"
            width={52}
          />
          <YAxis
            yAxisId="temp"
            orientation="right"
            domain={[28, 40]}
            stroke={tempLine}
            tick={{ fill: tempLine, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            unit="°C"
            width={44}
          />

          <Tooltip
            cursor={{ fill: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)" }}
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const m = payload[0].payload as MonthlyClimatology;
              return (
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 text-xs shadow-lg">
                  <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-2">
                    <span className="font-semibold text-[var(--ink)]">
                      {m.label}
                    </span>
                    {m.is_bro_bro ? (
                      <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] font-medium text-orange-500 dark:text-orange-400">
                        B-R-O Bró
                      </span>
                    ) : (
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        Teresina
                      </span>
                    )}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <div className="flex justify-between gap-6">
                      <span className="text-[var(--ink-secondary)]">
                        Máxima média
                      </span>
                      <strong className="tabular-nums font-semibold text-orange-600 dark:text-orange-400">
                        {formatDecimal(m.temp_max_media, 1)}°C
                      </strong>
                    </div>
                    <div className="flex justify-between gap-6">
                      <span className="text-[var(--ink-secondary)]">
                        Dias ≥ 36°C / ano
                      </span>
                      <strong className="tabular-nums font-medium text-[var(--ink)]">
                        {formatDecimal(m.dias_acima_36_ano, 1)} dias
                      </strong>
                    </div>
                    <div className="flex justify-between gap-6">
                      <span className="text-[var(--ink-secondary)]">
                        Chuva média
                      </span>
                      <strong className="tabular-nums font-semibold text-[var(--accent-ink)]">
                        {formatDecimal(m.chuva_media_mm, 1)} mm
                      </strong>
                    </div>
                    <div className="flex justify-between gap-6">
                      <span className="text-[var(--ink-secondary)]">
                        Umidade média
                      </span>
                      <span className="tabular-nums text-[var(--ink)]">
                        {formatDecimal(m.umid_media, 0)}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
          />

          <Bar
            yAxisId="rain"
            dataKey="chuva_media_mm"
            name="Chuva média (mm)"
            radius={[5, 5, 0, 0]}
            barSize={24}
          >
            {months.map((m) => (
              <Cell
                key={m.mes}
                fill={m.is_bro_bro ? rainBarBro : rainBarRegular}
                fillOpacity={m.is_bro_bro ? 0.5 : isDark ? 0.78 : 0.85}
              />
            ))}
          </Bar>

          <Line
            yAxisId="temp"
            type="monotone"
            dataKey="temp_max_media"
            name="Temp. máxima média (°C)"
            stroke={tempLine}
            strokeWidth={2.2}
            dot={(props) => {
              const { cx, cy, payload } = props;
              if (cx === undefined || cy === undefined) return <g key="empty" />;
              const month = payload as MonthlyClimatology;
              return (
                <circle
                  key={`dot-${month.mes}`}
                  cx={cx}
                  cy={cy}
                  r={month.is_bro_bro ? 4.8 : 3.2}
                  fill={month.is_bro_bro ? tempLine : tempDotRegular}
                  stroke={dotStroke}
                  strokeWidth={1.6}
                />
              );
            }}
            activeDot={{
              r: 5.5,
              fill: tempLine,
              stroke: dotStroke,
              strokeWidth: 2,
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
