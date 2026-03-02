"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import type { PerformancePoint } from "@/types/product";
import { useBrand } from "@/lib/brand";
import { useTranslation } from "@/lib/i18n";

interface PerformanceLineChartProps {
  series: PerformancePoint[];
  fundName: string;
  benchmarkName: string | null | undefined;
}

function formatDate(dateStr: string, locale: string = "es-ES"): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "short",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function formatTooltipDate(dateStr: string, locale: string = "es-ES"): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    dataKey: string;
    color: string;
    name: string;
  }>;
  label?: string;
  fundColor: string;
  benchmarkColor: string;
  locale: string;
}

function CustomTooltip({
  active,
  payload,
  label,
  fundColor,
  benchmarkColor,
  locale,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border border-border-light px-4 py-3">
      <div className="text-xs font-medium text-text-muted mb-2 uppercase tracking-wide">
        {label && formatTooltipDate(label, locale)}
      </div>
      {payload.map((entry) => {
        const isPositive = entry.value >= 0;
        const color =
          entry.dataKey === "fund" ? fundColor : benchmarkColor;
        return (
          <div
            key={entry.dataKey}
            className="flex items-center justify-between gap-4 text-sm py-0.5"
          >
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="text-text-secondary text-xs">
                {entry.name}
              </span>
            </div>
            <span
              className="font-semibold tabular-nums"
              style={{
                color: isPositive ? "#10B981" : "#EF4444",
              }}
            >
              {isPositive ? "+" : ""}
              {entry.value.toFixed(2)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function PerformanceLineChart({
  series,
  fundName,
  benchmarkName,
}: PerformanceLineChartProps) {
  const { config } = useBrand();
  const { t, lang } = useTranslation();
  const locale = lang === "en" ? "en-US" : "es-ES";

  if (!series || series.length === 0) {
    return (
      <div className="h-80 flex items-center justify-center text-text-muted">
        {t("chart.noData")}
      </div>
    );
  }

  // Values from backend are already cumulative % returns
  const chartData = series.map((point) => ({
    date: point.date,
    fund: point.value ?? null,
    benchmark: point.benchmark ?? null,
  }));

  const hasBenchmark = series.some(
    (p) => p.benchmark !== null && p.benchmark !== undefined
  );

  // Calculate Y domain
  const allValues = chartData.flatMap((d) =>
    [d.fund, d.benchmark].filter((v): v is number => v !== null)
  );
  const minValue = Math.min(...allValues, 0);
  const maxValue = Math.max(...allValues, 0);
  const padding = Math.max((maxValue - minValue) * 0.1, 2);
  const yDomain = [
    Math.floor(minValue - padding),
    Math.ceil(maxValue + padding),
  ];

  // Reduce data points for performance
  const dataPoints =
    chartData.length > 250
      ? chartData.filter(
          (_, i) =>
            i % Math.ceil(chartData.length / 250) === 0 ||
            i === chartData.length - 1
        )
      : chartData;

  // Brand-aware colors
  const fundColor = config.colors.primary.DEFAULT;
  const benchmarkColor = config.chartColors[6] || "#6B7280"; // secondary from chartColors

  // Truncate long names for legend
  const displayFundName =
    fundName.length > 35 ? `${fundName.substring(0, 35)}...` : fundName;
  const displayBenchmarkName = benchmarkName
    ? benchmarkName.length > 35
      ? `${benchmarkName.substring(0, 35)}...`
      : benchmarkName
    : t("product.benchmark");

  return (
    <div className="space-y-3">
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={dataPoints}
            margin={{ top: 8, right: 12, left: -8, bottom: 4 }}
          >
            <defs>
              {/* Fund gradient */}
              <linearGradient id="gradFund" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={fundColor}
                  stopOpacity={0.15}
                />
                <stop
                  offset="40%"
                  stopColor={fundColor}
                  stopOpacity={0.03}
                />
                <stop
                  offset="100%"
                  stopColor={fundColor}
                  stopOpacity={0}
                />
              </linearGradient>
              {/* Benchmark gradient */}
              <linearGradient id="gradBenchmark" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={benchmarkColor}
                  stopOpacity={0.15}
                />
                <stop
                  offset="40%"
                  stopColor={benchmarkColor}
                  stopOpacity={0.03}
                />
                <stop
                  offset="100%"
                  stopColor={benchmarkColor}
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>

            <XAxis
              dataKey="date"
              tickFormatter={(d) => formatDate(d, locale)}
              tick={{ fontSize: 11, fill: "#9CA3AF" }}
              axisLine={{ stroke: "#E5E7EB" }}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={60}
              dy={8}
            />
            <YAxis
              domain={yDomain}
              tick={{ fontSize: 11, fill: "#9CA3AF" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${v}%`}
              width={48}
            />

            {/* Zero reference line */}
            <ReferenceLine
              y={0}
              stroke="#374151"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              label={{
                value: "0%",
                position: "left",
                fill: "#374151",
                fontSize: 11,
                fontWeight: 600,
                dx: -4,
              }}
            />

            <Tooltip
              content={
                <CustomTooltip
                  fundColor={fundColor}
                  benchmarkColor={benchmarkColor}
                  locale={locale}
                />
              }
              cursor={{
                stroke: "#D1D5DB",
                strokeWidth: 1,
                strokeDasharray: "4 3",
              }}
            />

            {/* Benchmark area (render first so fund is on top) */}
            {hasBenchmark && (
              <Area
                type="monotone"
                dataKey="benchmark"
                name={displayBenchmarkName}
                stroke={benchmarkColor}
                strokeWidth={2}
                fill="url(#gradBenchmark)"
                dot={false}
                activeDot={{
                  r: 4,
                  fill: benchmarkColor,
                  stroke: "#fff",
                  strokeWidth: 2,
                }}
                connectNulls
              />
            )}

            {/* Fund area */}
            <Area
              type="monotone"
              dataKey="fund"
              name={displayFundName}
              stroke={fundColor}
              strokeWidth={2.5}
              fill="url(#gradFund)"
              dot={false}
              activeDot={{
                r: 5,
                fill: fundColor,
                stroke: "#fff",
                strokeWidth: 2,
              }}
              connectNulls
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Custom legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4">
        <div className="flex items-center gap-2">
          <span
            className="inline-block w-3 h-3 rounded-full"
            style={{ backgroundColor: fundColor }}
          />
          <span className="text-xs text-text-secondary">{displayFundName}</span>
        </div>
        {hasBenchmark && (
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-3 h-3 rounded-full"
              style={{ backgroundColor: benchmarkColor }}
            />
            <span className="text-xs text-text-secondary">
              {displayBenchmarkName}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
