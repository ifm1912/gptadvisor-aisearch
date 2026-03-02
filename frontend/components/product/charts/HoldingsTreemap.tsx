"use client";

import { Treemap, ResponsiveContainer, Tooltip } from "recharts";
import type { ExposureItem } from "@/types/product";
import { useBrand } from "@/lib/brand";
import { useTranslation } from "@/lib/i18n";

interface HoldingsTreemapProps {
  items: ExposureItem[];
}

interface CustomContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  index?: number;
  name?: string;
  value?: number;
  colors: string[];
}

/** SVG text style: white fill with dark outline via paint-order for maximum readability on any background */
const textOutlineStyle: React.CSSProperties = {
  paintOrder: "stroke",
  stroke: "rgba(0,0,0,0.55)",
  strokeWidth: 3,
  strokeLinejoin: "round",
};

function CustomizedContent({ x = 0, y = 0, width = 0, height = 0, index = 0, name = "", value = 0, colors }: CustomContentProps) {
  const bgColor = colors[index % colors.length];

  const minDim = Math.min(width, height);
  const nameFontSize = minDim > 80 ? 12 : minDim > 50 ? 10 : 9;
  const valueFontSize = minDim > 80 ? 13 : 11;
  const maxChars = Math.max(3, Math.floor(width / (nameFontSize * 0.6)));

  const showLabel = width > 45 && height > 30;
  const showValue = width > 35 && height > 22;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: bgColor,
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
          dominantBaseline="central"
          fill="#fff"
          fontSize={nameFontSize}
          fontWeight={600}
          style={textOutlineStyle}
        >
          {name.length > maxChars ? `${name.substring(0, maxChars)}…` : name}
        </text>
      )}
      {showValue && showLabel && (
        <text
          x={x + width / 2}
          y={y + height / 2 + 10}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#fff"
          fontSize={valueFontSize}
          fontWeight={700}
          style={textOutlineStyle}
        >
          {value.toFixed(1)}%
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
      size: number;
    };
  }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  const { t } = useTranslation();
  if (!active || !payload || payload.length === 0) return null;

  const data = payload[0].payload;

  return (
    <div className="bg-white rounded-lg shadow-lg border border-border-light p-3">
      <div className="text-sm font-medium text-text-primary mb-1">{data.name}</div>
      <div className="text-sm text-text-secondary">
        {t("chart.weight")} <span className="font-semibold text-text-primary">{data.size.toFixed(2)}%</span>
      </div>
    </div>
  );
}

export function HoldingsTreemap({ items }: HoldingsTreemapProps) {
  const { config } = useBrand();
  const colors = config.chartColors;
  const { t } = useTranslation();

  if (!items || items.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-text-muted">
        {t("chart.noData")}
      </div>
    );
  }

  // Transform data: weight (0-1) → size (0-100) as percentage
  const data = items.map((item) => ({
    name: item.name,
    size: item.weight * 100,
  }));

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <Treemap
          data={data}
          dataKey="size"
          aspectRatio={4 / 3}
          stroke="#fff"
          fill={colors[0]}
          content={<CustomizedContent colors={colors} />}
        >
          <Tooltip content={<CustomTooltip />} />
        </Treemap>
      </ResponsiveContainer>
    </div>
  );
}
