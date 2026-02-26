"use client";

import { Badge } from "@/components/ui/badge";
import type { InstrumentInfo } from "@/types/product";
import {
  ShoppingCart,
  Share2,
  Bell,
  Star,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ProductHeaderProps {
  instrument: InstrumentInfo;
  onBuyClick?: () => void;
}

// =============================================================================
// Helper Functions
// =============================================================================

function formatValue(
  value: number | string | null | undefined,
  type: "currency" | "percent" | "number" | "string",
  options: { currency?: string; decimals?: number } = {}
): string {
  if (value === null || value === undefined) return "N/A";

  const { currency = "EUR", decimals = 2 } = options;

  switch (type) {
    case "percent":
      const num = typeof value === "string" ? parseFloat(value) : value as number;
      if (isNaN(num)) return "N/A";
      return `${num.toFixed(decimals)}%`;
    
    case "currency":
      const ccyNum = typeof value === "string" ? parseFloat(value) : value as number;
       if (isNaN(ccyNum)) return "N/A";
       return new Intl.NumberFormat("es-ES", {
         style: "currency",
         currency: currency || "EUR",
         minimumFractionDigits: 2,
         maximumFractionDigits: 4,
       }).format(ccyNum);
    
    case "number":
       const n = typeof value === "string" ? parseFloat(value) : value as number;
       if (isNaN(n)) return "N/A";
       return new Intl.NumberFormat("es-ES", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(n);

    case "string":
    default:
      return String(value);
  }
}

const formatMillion = (value: number | null | undefined) => {
  if (value === null || value === undefined) return "N/A";
  const millions = value / 1_000_000;
  return `${formatValue(millions, "number", {decimals:0})}M`;
};


// =============================================================================
// MetricGrid Component
// =============================================================================

interface MetricItemProps {
  label: string;
  value: React.ReactNode;
  isReturn?: boolean;
}

function MetricItem({ label, value, isReturn = false }: MetricItemProps) {
  let displayValue = value;
  let colorClass = "text-text-primary";
  let Icon = null;

  if (isReturn && typeof value === 'string') {
    const num = parseFloat(value.replace('%', '').replace(',', '.'));
    if (!isNaN(num)) {
      if (num > 0) {
        colorClass = "text-green-600";
        Icon = ArrowUpRight;
        displayValue = `+${value}`;
      } else if (num < 0) {
        colorClass = "text-red-600";
        Icon = ArrowDownRight;
      }
    }
  }

  return (
    <div className="flex items-baseline justify-between">
      <span className="text-sm text-text-secondary">{label}</span>
      <div className={cn("flex items-center gap-1 font-semibold", colorClass)}>
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <span>{displayValue}</span>
      </div>
    </div>
  );
}


function MetricGrid({ instrument }: { instrument: InstrumentInfo }) {
  const metrics = [
    {
      label: "NAV",
      value: formatValue(instrument.nav, "currency", {
        currency: instrument.currency ?? undefined,
      }),
    },
    {
      label: "YTD",
      value: formatValue(instrument.ytdRateOfReturn, "percent"),
      isReturn: true,
    },
    {
      label: "1A",
      value: formatValue(instrument.rate1Y, "percent"),
      isReturn: true,
    },
    {
      label: "3A (Anual)",
      value: formatValue(instrument.rate3Ya, "percent"),
      isReturn: true,
    },
    {
      label: "5A (Anual)",
      value: formatValue(instrument.rate5Ya, "percent"),
      isReturn: true,
    },
    instrument.totalExpenseRatio != null
      ? {
          label: "TER",
          value: formatValue(instrument.totalExpenseRatio * 100, "percent"),
        }
      : null,
    { label: "Divisa", value: instrument.currency || "N/A" },
    instrument.sriRisk != null
      ? { label: "Riesgo SRI", value: `${instrument.sriRisk}/7` }
      : null,
    {
      label: "Patrimonio",
      value: `${formatMillion(instrument.fundSize)} ${instrument.currency || ''}`,
    },
  ].filter((m): m is NonNullable<typeof m> => m !== null);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 border-t border-b py-4">
      {metrics.map((metric, index) => (
        <MetricItem key={index} {...metric} />
      ))}
    </div>
  );
}


// =============================================================================
// ProductHeader Component
// =============================================================================

export function ProductHeader({ instrument, onBuyClick }: ProductHeaderProps) {
  const metaItems = [
    instrument.isin,
    instrument.assetType,
    instrument.geography,
    instrument.currency,
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      {/* Fund Name, Metadata, and Actions */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-text-primary truncate">
            {instrument.name}
          </h1>
          <div className="text-sm text-text-secondary mt-1">
            {metaItems.join(" · ")}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="icon" aria-label="Notificaciones">
            <Bell className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" aria-label="Compartir">
            <Share2 className="h-4 w-4" />
          </Button>
           <Button variant="outline" size="icon" aria-label="Favorito">
            <Star className="h-4 w-4" />
          </Button>
          <Button
            size="default"
            className="bg-primary hover:bg-primary/90"
            onClick={(e) => {
              e.stopPropagation();
              onBuyClick?.();
            }}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            Comprar
          </Button>
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-2">
        {instrument.morningstarCategory && (
          <Badge variant="secondary">{instrument.morningstarCategory}</Badge>
        )}
        {instrument.sfdrClassification && (
          <Badge
            variant="outline"
            className="bg-green-50 text-green-700 border-green-200"
          >
            {instrument.sfdrClassification}
          </Badge>
        )}
         {instrument.sriRisk && (
          <Badge variant="secondary">Riesgo SRI: {instrument.sriRisk}/7</Badge>
        )}
        {instrument.focusList && (
          <Badge variant="default" className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
            {instrument.focusList}
          </Badge>
        )}
      </div>

      {/* Key Metrics Grid */}
      <MetricGrid instrument={instrument} />
    </div>
  );
}
