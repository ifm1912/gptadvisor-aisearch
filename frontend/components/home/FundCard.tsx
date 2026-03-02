"use client";

import React from "react";
import { cn, formatPercent, formatProductType } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { Sparkline } from "./Sparkline";
import type { FundCardData } from "@/types/api";

interface FundCardProps {
  /** Fund data to display */
  fund: FundCardData;
  /** Additional CSS classes */
  className?: string;
  /** Click handler (e.g., to track recently viewed) */
  onClick?: () => void;
  /** Animation delay in milliseconds */
  animationDelay?: number;
}

/**
 * Fund card component for the home state.
 *
 * Displays:
 * - Fund name (main title)
 * - ISIN | Management company (secondary text)
 * - Product type badge (top right)
 * - 3-month return with color coding
 * - Sparkline visualization
 */
export function FundCard({
  fund,
  className,
  onClick,
  animationDelay = 0,
}: FundCardProps) {
  const rate3m = fund.rate_3m;
  const hasReturn = rate3m !== null && rate3m !== undefined;
  const isPositive = hasReturn && rate3m >= 0;

  // Build secondary text from ISIN and management company
  const secondaryParts: string[] = [];
  if (fund.isin) {
    secondaryParts.push(fund.isin);
  }
  if (fund.management_company_name) {
    secondaryParts.push(fund.management_company_name);
  }
  const secondaryText = secondaryParts.join(" | ");

  return (
    <div
      className={cn(
        "group relative cursor-pointer",
        "bg-white rounded-xl border border-border-light",
        "p-4",
        "shadow-soft",
        "transition-all duration-300 ease-out",
        "hover:shadow-card hover:-translate-y-1 hover:border-primary/20",
        "active:scale-[0.98] active:translate-y-0",
        "opacity-0 animate-chip-in",
        "min-w-[200px] max-w-[280px] w-full",
        className
      )}
      style={{ animationDelay: `${animationDelay}ms`, animationFillMode: "forwards" }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onClick?.();
        }
      }}
    >
      {/* Product Type Badge - Top Right */}
      {fund.product_type && (
        <Badge
          variant="secondary"
          className="absolute top-3 right-3 text-2xs"
        >
          {formatProductType(fund.product_type)}
        </Badge>
      )}

      {/* Fund Name */}
      <div className="flex items-start gap-2 pr-16 mb-1">
        <InstrumentLogo
          ticker={fund.ticker}
          managementCompany={fund.management_company_name}
          name={fund.name}
          size="sm"
          className="mt-0.5"
        />
        <h3 className="font-medium text-text-primary text-sm leading-tight line-clamp-2 min-w-0">
          {fund.name}
        </h3>
      </div>

      {/* Secondary Info: ISIN | Management Company */}
      {secondaryText && (
        <p className="text-xs text-text-muted truncate mb-3">
          {secondaryText}
        </p>
      )}

      {/* Bottom Row: Return + Sparkline */}
      <div className="flex items-center justify-between mt-auto">
        {/* 3-Month Return with period label */}
        <div className="flex items-baseline gap-1">
          <span
            className={cn(
              "text-sm font-semibold tabular-nums",
              hasReturn
                ? isPositive
                  ? "text-positive"
                  : "text-negative"
                : "text-text-muted"
            )}
          >
            {hasReturn ? formatPercent(rate3m) : "-"}
          </span>
          {hasReturn && (
            <span className="text-2xs text-text-muted font-normal">3M</span>
          )}
        </div>

        {/* Sparkline */}
        {fund.sparkline_data && fund.sparkline_data.length > 1 && (
          <Sparkline
            data={fund.sparkline_data}
            width={80}
            height={28}
            className="ml-2"
          />
        )}
      </div>
    </div>
  );
}
