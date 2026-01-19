"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { PerformancePoint } from "@/types/product";

interface PerformanceLineChartProps {
  series: PerformancePoint[];
  fundName: string;
  benchmarkName: string | null | undefined;
}

function formatDate(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      year: "2-digit",
      month: "short",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function formatValue(value: number): string {
  return value.toFixed(2);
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
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-white rounded-lg shadow-lg border border-border-light p-3">
      <div className="text-xs text-text-muted mb-2">
        {label && formatDate(label)}
      </div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center gap-2 text-sm">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-text-secondary">{entry.name}:</span>
          <span className="font-medium text-text-primary">
            {formatValue(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function PerformanceLineChart({
  series,
  fundName,
  benchmarkName,
}: PerformanceLineChartProps) {
  if (!series || series.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-text-muted">
        No hay datos disponibles
      </div>
    );
  }

  // Normalize data to 100 at start
  const firstFundValue = series[0]?.value || 100;
  const firstBenchValue = series[0]?.benchmark || 100;

  const normalizedData = series.map((point) => ({
    date: point.date,
    fund: point.value ? (point.value / firstFundValue) * 100 : null,
    benchmark: point.benchmark
      ? (point.benchmark / firstBenchValue) * 100
      : null,
  }));

  const hasBenchmark = series.some((p) => p.benchmark !== null && p.benchmark !== undefined);

  // Calculate min/max for Y axis
  const allValues = normalizedData.flatMap((d) =>
    [d.fund, d.benchmark].filter((v): v is number => v !== null)
  );
  const minValue = Math.min(...allValues);
  const maxValue = Math.max(...allValues);
  const yDomain = [
    Math.floor(minValue - 5),
    Math.ceil(maxValue + 5),
  ];

  // Reduce data points for performance
  const dataPointsToShow = normalizedData.length > 200
    ? normalizedData.filter((_, i) => i % Math.ceil(normalizedData.length / 200) === 0)
    : normalizedData;

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={dataPointsToShow}
          margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fontSize: 11, fill: "#6b7280" }}
            axisLine={{ stroke: "#e5e7eb" }}
            tickLine={{ stroke: "#e5e7eb" }}
            interval="preserveStartEnd"
            minTickGap={50}
          />
          <YAxis
            domain={yDomain}
            tick={{ fontSize: 11, fill: "#6b7280" }}
            axisLine={{ stroke: "#e5e7eb" }}
            tickLine={{ stroke: "#e5e7eb" }}
            tickFormatter={(v) => `${v}`}
            width={40}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="top"
            height={36}
            iconType="line"
            formatter={(value) => (
              <span className="text-sm text-text-secondary">{value}</span>
            )}
          />
          <Line
            type="monotone"
            dataKey="fund"
            name={fundName.length > 30 ? `${fundName.substring(0, 30)}...` : fundName}
            stroke="#16a34a"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: "#16a34a" }}
          />
          {hasBenchmark && (
            <Line
              type="monotone"
              dataKey="benchmark"
              name={benchmarkName || "Benchmark"}
              stroke="#3b82f6"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              activeDot={{ r: 4, fill: "#3b82f6" }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
