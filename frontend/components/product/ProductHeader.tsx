"use client";

import { Badge } from "@/components/ui/badge";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import type { InstrumentInfo } from "@/types/product";
import {
  ShoppingCart,
  Share2,
  Bell,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FocusListSelector } from "@/components/product/FocusListSelector";
import { useTranslation } from "@/lib/i18n";
import { cn, langToLocale } from "@/lib/utils";

interface ProductHeaderProps {
  instrument: InstrumentInfo;
  onBuyClick?: () => void;
}

function toNumber(value: number | string): number {
  return typeof value === "string" ? parseFloat(value) : value;
}

function formatValue(
  value: number | string | null | undefined,
  type: "currency" | "percent" | "number" | "string",
  options: { currency?: string; decimals?: number; locale?: string } = {}
): string {
  if (value === null || value === undefined) return "N/A";

  const { currency = "EUR", decimals = 2, locale = "es-ES" } = options;

  if (type === "string") return String(value);

  const num = toNumber(value);
  if (isNaN(num)) return "N/A";

  switch (type) {
    case "percent":
      return `${num.toFixed(decimals)}%`;

    case "currency":
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency || "EUR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
      }).format(num);

    case "number":
      return new Intl.NumberFormat(locale, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(num);
  }
}

function formatMillion(value: number | null | undefined, locale?: string): string {
  if (value == null) return "N/A";
  return `${formatValue(value / 1_000_000, "number", { locale })}M`;
}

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
  const { t, lang } = useTranslation();
  const locale = langToLocale(lang);

  const metrics = [
    {
      label: "NAV",
      value: formatValue(instrument.nav, "currency", {
        currency: instrument.currency ?? undefined,
        locale,
      }),
    },
    {
      label: "YTD",
      value: formatValue(instrument.ytdRateOfReturn, "percent"),
      isReturn: true,
    },
    {
      label: t("product.1yLabel"),
      value: formatValue(instrument.rate1Y, "percent"),
      isReturn: true,
    },
    {
      label: t("product.3yAnnual"),
      value: formatValue(instrument.rate3Ya, "percent"),
      isReturn: true,
    },
    {
      label: t("product.5yAnnual"),
      value: formatValue(instrument.rate5Ya, "percent"),
      isReturn: true,
    },
    instrument.totalExpenseRatio != null
      ? {
          label: "TER",
          value: formatValue(instrument.totalExpenseRatio * 100, "percent"),
        }
      : null,
    { label: t("product.currency"), value: instrument.currency || "N/A" },
    instrument.sriRisk != null
      ? { label: t("product.sriRisk"), value: `${instrument.sriRisk}/7` }
      : null,
    {
      label: t("product.patrimony"),
      value: `${formatMillion(instrument.fundSize, locale)} ${instrument.currency || ''}`,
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

export function ProductHeader({ instrument, onBuyClick }: ProductHeaderProps) {
  const { t } = useTranslation();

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
        <div className="flex-1 min-w-0 flex items-center gap-3">
          <InstrumentLogo
            ticker={instrument.ticker}
            managementCompany={instrument.managementCompanyName}
            isin={instrument.isin}
            name={instrument.name}
            size="lg"
          />
          <div className="min-w-0">
          <h1 className="text-2xl font-bold text-text-primary truncate">
            {instrument.name}
          </h1>
          <div className="text-sm text-text-secondary mt-1">
            {metaItems.join(" · ")}
          </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="icon" aria-label={t("product.notifications")}>
            <Bell className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" aria-label={t("product.share")}>
            <Share2 className="h-4 w-4" />
          </Button>
          {instrument.id && <FocusListSelector instrumentId={instrument.id} />}
          <Button
            size="default"
            className="bg-primary hover:bg-primary/90"
            onClick={(e) => {
              e.stopPropagation();
              onBuyClick?.();
            }}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            {t("action.buy")}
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
          <Badge variant="secondary">{t("product.sriRisk")}: {instrument.sriRisk}/7</Badge>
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
