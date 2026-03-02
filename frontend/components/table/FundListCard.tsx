"use client";

import { ShoppingCart } from "lucide-react";
import { cn, formatPercent, formatTER, formatProductType, formatAssetType } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import type { Instrument } from "@/types/api";

interface FundListCardProps {
  instrument: Instrument;
  onClick: () => void;
  onBuyClick?: (id: number) => void;
  animationDelay?: number;
}

export function FundListCard({ instrument, onClick, onBuyClick, animationDelay = 0 }: FundListCardProps) {
  const ytd = instrument.ytd_rate_of_return;
  const ter = instrument.total_expense_ratio;

  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-border-light p-4",
        "shadow-soft hover:shadow-card",
        "transition-all duration-200",
        "cursor-pointer active:scale-[0.99]",
        "opacity-0 animate-row-in"
      )}
      style={{
        animationDelay: `${animationDelay}ms`,
        animationFillMode: "forwards"
      }}
      onClick={onClick}
    >
      {/* Top row: Badge + Buy button */}
      <div className="flex items-center justify-between mb-2">
        <Badge variant="secondary" className="text-xs">
          {formatProductType(instrument.product_type)}
        </Badge>
        <Button
          size="sm"
          className="h-9 px-3"
          onClick={(e) => {
            e.stopPropagation();
            onBuyClick?.(instrument.id);
          }}
        >
          <ShoppingCart className="h-3.5 w-3.5 mr-1.5" />
          Comprar
        </Button>
      </div>

      {/* Fund name (max 2 lines) */}
      <div className="flex items-start gap-2.5 mb-1">
        <InstrumentLogo
          ticker={instrument.ticker}
          managementCompany={instrument.management_company_name}
          name={instrument.name}
          size="md"
          className="mt-0.5"
        />
        <h3 className="font-medium text-text-primary text-base leading-snug line-clamp-2 min-w-0">
          {instrument.name}
        </h3>
      </div>

      {/* ISIN and management company */}
      <p className="text-xs text-text-muted mb-3">
        {instrument.isin}
        {instrument.management_company_name && ` · ${instrument.management_company_name}`}
      </p>

      {/* Bottom row: Category, Market, YTD, TER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <span>{formatAssetType(instrument.asset_type)}</span>
          {instrument.market && (
            <>
              <span className="text-text-muted">•</span>
              <span>{instrument.market}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm">
          {/* YTD */}
          <div className="text-right">
            <span className="text-xs text-text-muted mr-1">YTD</span>
            <span
              className={cn(
                "font-medium tabular-nums",
                ytd == null ? "text-text-muted" : ytd >= 0 ? "text-positive" : "text-negative"
              )}
            >
              {ytd != null ? formatPercent(ytd) : "-"}
            </span>
          </div>

          {/* TER */}
          {ter != null && (
            <div className="text-right text-text-secondary">
              <span className="text-xs text-text-muted mr-1">TER</span>
              <span className="tabular-nums">{formatTER(ter)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
