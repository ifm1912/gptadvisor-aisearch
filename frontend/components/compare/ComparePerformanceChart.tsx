"use client";

import { useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { cn, formatDate, langToLocale } from "@/lib/utils";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { useBrand } from "@/lib/brand";
import { useProductPerformance, getDateRangeForPeriod } from "@/lib/hooks";
import type { PerformancePoint } from "@/types/product";
import type { ComparePeriod } from "@/types/compare";

const PERIODS: { key: ComparePeriod; labelKey: TranslationKey }[] = [
  { key: "1M", labelKey: "compare.period1M" },
  { key: "3M", labelKey: "compare.period3M" },
  { key: "6M", labelKey: "compare.period6M" },
  { key: "1Y", labelKey: "compare.period1Y" },
  { key: "3Y", labelKey: "compare.period3Y" },
  { key: "5Y", labelKey: "compare.period5Y" },
];

function AreaGradient({ id, color }: { id: string; color: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={color} stopOpacity={0.15} />
      <stop offset="40%" stopColor={color} stopOpacity={0.03} />
      <stop offset="100%" stopColor={color} stopOpacity={0} />
    </linearGradient>
  );
}

interface CompareTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    dataKey: string;
    color: string;
  }>;
  label?: string;
  fundNames: string[];
  colors: string[];
  locale: string;
}

function CompareTooltip({ active, payload, label, fundNames, colors, locale }: CompareTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const formatTooltipDate = (dateStr: string) => {
    try {
      return new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border border-gray-200 px-2.5 py-2 md:px-4 md:py-3 max-w-[200px] md:max-w-none">
      <div className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">
        {label && formatTooltipDate(label)}
      </div>
      {payload.map((entry) => {
        const idx = parseInt(String(entry.dataKey).replace("fund", ""), 10);
        const isPositive = entry.value >= 0;
        return (
          <div
            key={entry.dataKey}
            className="flex items-center justify-between gap-2 md:gap-4 text-sm py-0.5"
          >
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: colors[idx] }}
              />
              <span className="text-gray-500 text-xs max-w-[100px] md:max-w-[160px] truncate">
                {fundNames[idx] || `Fund ${idx + 1}`}
              </span>
            </div>
            <span
              className="font-semibold tabular-nums"
              style={{ color: isPositive ? "#10B981" : "#EF4444" }}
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

interface ComparePerformanceChartProps {
  fundIds: string[];
  fundNames: string[];
}

export function ComparePerformanceChart({ fundIds, fundNames }: ComparePerformanceChartProps) {
  const { t, lang } = useTranslation();
  const { config } = useBrand();
  const locale = langToLocale(lang);
  const [period, setPeriod] = useState<ComparePeriod>("1Y");

  const { startDate, endDate } = useMemo(
    () => getDateRangeForPeriod(period),
    [period]
  );

  // Brand-aware colors
  const chartColors = [
    config.colors.primary.DEFAULT,
    "#6B7280", // gray
    "#6366f1", // indigo
  ];

  // Fetch performance for each fund
  const perf0 = useProductPerformance(fundIds[0] || null, startDate, endDate, !!fundIds[0]);
  const perf1 = useProductPerformance(fundIds[1] || null, startDate, endDate, !!fundIds[1]);
  const perf2 = useProductPerformance(fundIds[2] || null, startDate, endDate, !!fundIds[2]);

  const allPerfs = [perf0, perf1, perf2].slice(0, fundIds.length);
  const isLoading = allPerfs.some((p) => p.isLoading);

  // Merge series into a single array of data points
  const chartData = useMemo(() => {
    const seriesMap = new Map<string, Record<string, number | null>>();

    allPerfs.forEach((p, idx) => {
      const series: PerformancePoint[] = p.data?.performance?.series || [];
      if (series.length === 0) return;

      // Values are already cumulative % returns from the backend
      series.forEach((point) => {
        const date = point.date;
        if (!seriesMap.has(date)) {
          seriesMap.set(date, {});
        }
        const entry = seriesMap.get(date)!;
        entry[`fund${idx}`] = point.value;
      });
    });

    // Sort by date and sample if too many points
    const sorted = Array.from(seriesMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, values]) => ({ date, ...values }));

    if (sorted.length > 250) {
      const step = Math.ceil(sorted.length / 250);
      return sorted.filter((_, i) => i % step === 0 || i === sorted.length - 1);
    }

    return sorted;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allPerfs[0]?.data, allPerfs[1]?.data, allPerfs[2]?.data]);

  // Calculate total return for each fund
  const totalReturns = allPerfs.map((p) => {
    const acc = p.data?.performance?.fundAccumulated;
    if (!acc) return null;
    switch (period) {
      case "1M": return acc.MTD;
      case "3M": return acc.M3;
      case "6M": return acc.M6;
      case "1Y": return acc.Y1;
      case "3Y": return acc.Y3A;
      case "5Y": return acc.Y5A;
      default: return acc.selectedPeriod;
    }
  });

  // Calculate Y domain with padding
  const yDomain = useMemo(() => {
    const allValues = chartData.flatMap((d) => {
      const rec = d as Record<string, unknown>;
      return fundIds
        .map((_, idx) => rec[`fund${idx}`])
        .filter((v): v is number => typeof v === "number");
    });
    if (allValues.length === 0) return [-5, 5];
    const minValue = Math.min(...allValues, 0);
    const maxValue = Math.max(...allValues, 0);
    const padding = Math.max((maxValue - minValue) * 0.1, 2);
    return [Math.floor(minValue - padding), Math.ceil(maxValue + padding)];
  }, [chartData, fundIds]);

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-900">{t("compare.performance")}</h2>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5 self-start md:self-auto">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={cn(
                "px-2.5 md:px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                period === p.key
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              {t(p.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="h-[300px] w-full">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="animate-pulse text-sm">{t("filters.loading")}</div>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            {t("chart.noData")}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
              <defs>
                {fundIds.map((_, idx) => (
                  <AreaGradient key={idx} id={`gradCompare${idx}`} color={chartColors[idx]} />
                ))}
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
                  <CompareTooltip
                    fundNames={fundNames}
                    colors={chartColors}
                    locale={locale}
                  />
                }
                cursor={{
                  stroke: "#D1D5DB",
                  strokeWidth: 1,
                  strokeDasharray: "4 3",
                }}
              />

              {fundIds.map((_, idx) => (
                <Area
                  key={idx}
                  type="monotone"
                  dataKey={`fund${idx}`}
                  stroke={chartColors[idx]}
                  strokeWidth={idx === 0 ? 2.5 : 2}
                  fill={`url(#gradCompare${idx})`}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: chartColors[idx],
                    stroke: "#fff",
                    strokeWidth: 2,
                  }}
                  connectNulls
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legend + total returns */}
      <div className="flex flex-wrap gap-6 mt-4 pt-4 border-t border-gray-100">
        {fundIds.map((_, idx) => {
          const ret = totalReturns[idx];
          return (
            <div key={idx} className="flex items-center gap-2">
              <span
                className="inline-block w-3 h-3 rounded-full"
                style={{ backgroundColor: chartColors[idx] }}
              />
              <span className="text-xs text-gray-600 max-w-[180px] truncate">
                {fundNames[idx] || `Fund ${idx + 1}`}
              </span>
              {ret != null && (
                <span
                  className={cn(
                    "text-xs font-semibold tabular-nums",
                    ret >= 0 ? "text-green-600" : "text-red-500"
                  )}
                >
                  {ret >= 0 ? "+" : ""}
                  {ret.toFixed(2)}%
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
