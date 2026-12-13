"use client";

import React from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DengueWeekRecord } from "@/lib/types";
import { formatDateBR, formatDecimal, formatInt } from "@/lib/format";
import { useTheme } from "@/components/theme/ThemeProvider";

interface DengueTimeSeriesProps {
  weeks: DengueWeekRecord[];
  showRain?: boolean;
  onSelectWeek?: (week: DengueWeekRecord) => void;
}

export function DengueTimeSeries({
  weeks,
  showRain = true,
  onSelectWeek,
}: DengueTimeSeriesProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const lineStroke = isDark ? "#3B82F6" : "#2563EB";
  const tickColor = isDark ? "#71717A" : "#64748B";
  const rainColor = isDark ? "#60A5FA" : "#93C5FD";
  const dotStroke = isDark ? "#111113" : "#FFFFFF";
  const cursorStroke = isDark ? "#3B82F6" : "#2563EB";

  return (
    <div className="h-[320px] w-full sm:h-[360px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={weeks}
          margin={{ top: 12, right: showRain ? 6 : 10, left: -14, bottom: 4 }}
          onClick={(state) => {
            if (
              state &&
              state.activePayload &&
              state.activePayload[0] &&
              onSelectWeek
            ) {
              onSelectWeek(state.activePayload[0].payload as DengueWeekRecord);
            }
          }}
        >
          <defs>
            <linearGradient id="dengueSurgicalFade" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={lineStroke}
                stopOpacity={isDark ? 0.24 : 0.16}
              />
              <stop offset="92%" stopColor={lineStroke} stopOpacity={0} />
            </linearGradient>
          </defs>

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
            minTickGap={34}
            dy={6}
          />
          <YAxis
            yAxisId="cases"
            stroke={tickColor}
            tick={{ fill: tickColor, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          {showRain && (
            <YAxis
              yAxisId="rain"
              orientation="right"
              stroke={tickColor}
              tick={{ fill: tickColor, fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              unit="mm"
              width={44}
            />
          )}

          <Tooltip
            cursor={{
              stroke: cursorStroke,
              strokeOpacity: 0.45,
              strokeDasharray: "3 3",
            }}
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const w = payload[0].payload as DengueWeekRecord;
              return (
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 text-xs shadow-lg">
                  <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-2">
                    <span className="font-mono font-semibold text-[var(--ink)]">
                      {w.label}
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      {formatDateBR(w.data_ini)}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-6">
                      <span className="text-[var(--ink-secondary)]">
                        Casos estimados
                      </span>
                      <strong className="tabular-nums font-semibold text-[var(--accent-ink)]">
                        {formatInt(w.casos_est)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-6">
                      <span className="text-[var(--ink-secondary)]">
                        Notificados
                      </span>
                      <span className="tabular-nums text-[var(--ink)]">
                        {formatInt(w.casos)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-6">
                      <span className="text-[var(--ink-secondary)]">
                        Transmissão (Rt)
                      </span>
                      <span className="tabular-nums text-[var(--ink)]">
                        {formatDecimal(w.rt, 2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-6">
                      <span className="text-[var(--ink-secondary)]">
                        Chuva semanal
                      </span>
                      <span className="tabular-nums text-[var(--ink)]">
                        {w.chuva_mm !== null
                          ? `${formatDecimal(w.chuva_mm, 1)} mm`
                          : "—"}
                      </span>
                    </div>
                    <div className="border-t border-[var(--border)] pt-1.5 text-[11px] text-[var(--ink-secondary)]">
                      Alerta:{" "}
                      <strong className="font-medium text-[var(--ink)]">
                        {w.nivel_label}
                      </strong>
                    </div>
                  </div>
                </div>
              );
            }}
          />

          {showRain && (
            <Bar
              yAxisId="rain"
              dataKey="chuva_mm"
              name="Chuva (mm)"
              fill={rainColor}
              fillOpacity={isDark ? 0.22 : 0.35}
              radius={[3, 3, 0, 0]}
              barSize={7}
            />
          )}

          <Area
            yAxisId="cases"
            type="monotone"
            dataKey="casos_est"
            name="Casos estimados"
            stroke={lineStroke}
            strokeWidth={2}
            fill="url(#dengueSurgicalFade)"
            activeDot={{
              r: 4.5,
              fill: lineStroke,
              stroke: dotStroke,
              strokeWidth: 2,
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
