"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { ExposureItem } from "@/types/product";

interface ExposureBarChartProps {
  items: ExposureItem[];
  maxItems?: number;
}

// Santander red tones for chart
const COLORS = [
  "#EC0000", // Primary red
  "#FF3333",
  "#FF5C5C",
  "#FF8585",
  "#FFADAD",
  "#FFD6D6",
  "#374151", // Gray fallback for others
  "#6B7280",
  "#9CA3AF",
  "#D1D5DB",
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      name: string;
      weight: number;
    };
  }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const data = payload[0].payload;

  return (
    <div className="bg-white rounded-lg shadow-lg border border-border-light p-2">
      <div className="text-sm font-medium text-text-primary">{data.name}</div>
      <div className="text-sm text-text-secondary">
        {(data.weight * 100).toFixed(2)}%
      </div>
    </div>
  );
}

export function ExposureBarChart({ items, maxItems = 8 }: ExposureBarChartProps) {
  if (!items || items.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-text-muted">
        No hay datos disponibles
      </div>
    );
  }

  // Sort by weight and take top items
  const sortedItems = [...items]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, maxItems);

  // Group remaining as "Others" if there are more items
  if (items.length > maxItems) {
    const otherWeight = items
      .slice(maxItems)
      .reduce((sum, item) => sum + item.weight, 0);

    if (otherWeight > 0) {
      sortedItems.push({
        name: "Otros",
        weight: otherWeight,
      });
    }
  }

  // Format data for chart
  const chartData = sortedItems.map((item) => ({
    name: item.name.length > 20 ? `${item.name.substring(0, 20)}...` : item.name,
    fullName: item.name,
    weight: item.weight,
    percent: (item.weight * 100).toFixed(1),
  }));

  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 50, left: 0, bottom: 5 }}
        >
          <XAxis
            type="number"
            domain={[0, "auto"]}
            tick={{ fontSize: 10, fill: "#6b7280" }}
            axisLine={{ stroke: "#e5e7eb" }}
            tickLine={{ stroke: "#e5e7eb" }}
            tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: "#374151" }}
            axisLine={{ stroke: "#e5e7eb" }}
            tickLine={false}
            width={120}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="weight" radius={[0, 4, 4, 0]}>
            {chartData.map((_, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
