"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SparklineProps {
  /** Array of numeric values to plot */
  data: number[];
  /** Width of the SVG in pixels */
  width?: number;
  /** Height of the SVG in pixels */
  height?: number;
  /** Override the automatic color detection */
  color?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Lightweight sparkline chart component using SVG.
 *
 * Features:
 * - No axes, labels, or grid lines - just the line
 * - Automatic color based on trend (green for positive, red for negative)
 * - Responsive and lightweight
 */
export function Sparkline({
  data,
  width = 80,
  height = 32,
  color,
  className,
}: SparklineProps) {
  // Don't render if no data
  if (!data.length || data.length < 2) {
    return null;
  }

  // Calculate min/max for scaling
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1; // Avoid division by zero

  // Add padding to avoid clipping at edges
  const paddingY = 2;
  const effectiveHeight = height - paddingY * 2;

  // Generate SVG polyline points
  const points = data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = paddingY + effectiveHeight - ((value - min) / range) * effectiveHeight;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  // Determine color based on trend (last value vs first value)
  const trend = data[data.length - 1] - data[0];
  const strokeColor = color || (trend >= 0 ? "#10B981" : "#EF4444"); // positive/negative colors from tailwind config

  return (
    <svg
      width={width}
      height={height}
      className={cn("overflow-visible", className)}
      aria-label="Sparkline chart"
      role="img"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
