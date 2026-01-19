"use client";

import { Treemap, ResponsiveContainer, Tooltip } from "recharts";
import type { ExposureItem } from "@/types/product";

interface HoldingsTreemapProps {
  items: ExposureItem[];
}

// Santander-inspired color palette with variety
const COLORS = [
  "#EC0000", // Primary Santander red
  "#CC0000", // Darker red
  "#FF3333", // Lighter red
  "#B91C1C", // Red-700
  "#DC2626", // Red-600
  "#991B1B", // Red-800
  "#374151", // Gray-700
  "#4B5563", // Gray-600
  "#6B7280", // Gray-500
  "#9CA3AF", // Gray-400
];

interface CustomContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  index?: number;
  name?: string;
  value?: number;
}

function CustomizedContent({ x = 0, y = 0, width = 0, height = 0, index = 0, name = "", value = 0 }: CustomContentProps) {
  const showLabel = width > 60 && height > 40;
  const showValue = width > 40 && height > 25;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: COLORS[index % COLORS.length],
          stroke: "#fff",
          strokeWidth: 2,
          strokeOpacity: 1,
        }}
        rx={4}
        ry={4}
      />
      {showLabel && (
        <text
          x={x + width / 2}
          y={y + height / 2 - (showValue ? 8 : 0)}
          textAnchor="middle"
          fill="#fff"
          fontSize={11}
          fontWeight={500}
          style={{ textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}
        >
          {name.length > 15 ? `${name.substring(0, 15)}...` : name}
        </text>
      )}
      {showValue && showLabel && (
        <text
          x={x + width / 2}
          y={y + height / 2 + 10}
          textAnchor="middle"
          fill="#fff"
          fontSize={12}
          fontWeight={600}
          style={{ textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}
        >
          {(value * 100).toFixed(1)}%
        </text>
      )}
    </g>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      name: string;
      value: number;
    };
  }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const data = payload[0].payload;

  return (
    <div className="bg-white rounded-lg shadow-lg border border-border-light p-3">
      <div className="text-sm font-medium text-text-primary mb-1">{data.name}</div>
      <div className="text-sm text-text-secondary">
        Peso: <span className="font-semibold text-text-primary">{(data.value * 100).toFixed(2)}%</span>
      </div>
    </div>
  );
}

export function HoldingsTreemap({ items }: HoldingsTreemapProps) {
  if (!items || items.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-text-muted">
        No hay datos disponibles
      </div>
    );
  }

  // Transform data for treemap
  const data = items.map((item) => ({
    name: item.name,
    value: item.weight,
    size: item.weight * 100, // Use percentage as size for better visualization
  }));

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <Treemap
          data={data}
          dataKey="size"
          aspectRatio={4 / 3}
          stroke="#fff"
          fill="#EC0000"
          content={<CustomizedContent />}
        >
          <Tooltip content={<CustomTooltip />} />
        </Treemap>
      </ResponsiveContainer>
    </div>
  );
}
