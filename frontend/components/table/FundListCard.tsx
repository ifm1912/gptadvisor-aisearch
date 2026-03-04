"use client";

import { ShoppingCart, Star } from "lucide-react";
import { cn, formatPercent, formatTER, getProductTypeLabel, getAssetTypeLabel } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { useTranslation } from "@/lib/i18n";
import type { Instrument } from "@/types/api";

interface FundListCardProps {
  instrument: Instrument;
  onClick: () => void;
  onBuyClick?: (id: number) => void;
  animationDelay?: number;
}

export function FundListCard({ instrument, onClick, onBuyClick, animationDelay = 0 }: FundListCardProps) {
  const { t } = useTranslation();
  const ytd = instrument.ytd_rate_of_return;
  const ter = instrument.total_expense_ratio;

  return (
    <div
      className={cn(
        "bg-background-content rounded-xl border border-border-light p-4",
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
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <Badge variant="secondary" className="text-xs">
            {getProductTypeLabel(instrument.product_type || "", t)}
          </Badge>
          {instrument.focus_list && (
            <Badge
              variant="secondary"
              className="text-xs bg-yellow-50 text-yellow-700 border border-yellow-200"
            >
              <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" />
              {instrument.focus_list}
            </Badge>
          )}
        </div>
        <Button
          size="sm"
          className="h-9 px-3"
          onClick={(e) => {
            e.stopPropagation();
            onBuyClick?.(instrument.id);
          }}
        >
          <ShoppingCart className="h-3.5 w-3.5 mr-1.5" />
          {t("action.buy")}
        </Button>
      </div>

      {/* Fund name (max 2 lines) */}
      <div className="flex items-start gap-2.5 mb-1">
        <InstrumentLogo
          ticker={instrument.ticker}
          managementCompany={instrument.management_company_name}
          isin={instrument.isin}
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
          <span>{getAssetTypeLabel(instrument.asset_type || "", t)}</span>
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
