"use client";

import { useState } from "react";
import type { InstrumentInfo } from "@/types/product";
import { Copy, Check } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { cn, langToLocale, getAssetTypeLabel } from "@/lib/utils";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { FocusListSelector } from "./FocusListSelector";
import { Button } from "@/components/ui/button";

interface ProductHeaderProps {
  instrument: InstrumentInfo;
  instrumentId: string;
  onBuyClick?: () => void;
}

function CopyIsinButton({ isin }: { isin: string }) {
  const [copied, setCopied] = useState(false);
  const { t } = useTranslation();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(isin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900 transition-colors"
      title={copied ? t("product.isinCopied") : t("product.copyIsin")}
    >
      <span className="text-sm text-gray-700">{isin}</span>
      {copied ? (
        <Check className="h-4 w-4 text-green-500" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
    </button>
  );
}


function FundDetailsGrid({ instrument }: { instrument: InstrumentInfo }) {
  const { t, lang } = useTranslation();
  const locale = langToLocale(lang);

  const formatDateShort = (dateStr: string | null | undefined): string => {
    if (!dateStr) return "N/A";
    try {
      return new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const formatMoney = (
    value: number | null | undefined,
    currency: string = "EUR"
  ): string => {
    if (value == null) return "N/A";
    const millions = value / 1_000_000;
    return `${new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(millions)}M${currency ? currency : ""}`;
  };

  const allItems: { label: string; value: string | null | undefined }[] = [
    {
      label: t("product.assetType"),
      value: instrument.assetType
        ? getAssetTypeLabel(instrument.assetType, t)
        : null,
    },
    { label: t("product.manager"), value: instrument.managementCompanyName },
    { label: t("product.geography"), value: instrument.geography },
    {
      label: t("product.launch"),
      value: formatDateShort(instrument.inceptionDate),
    },
    {
      label: t("product.currency"),
      value: instrument.currency,
    },
    {
      label: t("product.sriRisk"),
      value: instrument.sriRisk ? `${instrument.sriRisk}/7` : null,
    },
    {
      label: t("product.patrimony"),
      value: instrument.fundSize
        ? formatMoney(instrument.fundSize, instrument.currency || "EUR")
        : null,
    },
  ];

  // Only show items that have a value
  const visibleItems = allItems.filter(
    (item) => item.value && item.value !== "N/A"
  );

  // Arrange in rows of 2
  const rows: { label: string; value: string | null | undefined }[][] = [];
  for (let i = 0; i < visibleItems.length; i += 2) {
    rows.push(visibleItems.slice(i, i + 2));
  }

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-100">
      <h3 className="text-lg font-bold text-gray-900 mb-4">
        {t("product.fundDetails")}
      </h3>
      <div className="space-y-4">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="grid grid-cols-2 gap-8">
            {row.map((item, colIdx) => (
              <div key={colIdx}>
                <p className="text-sm text-gray-500">{item.label}</p>
                <p className="text-sm font-semibold text-gray-900">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function AnnualizedReturnTable({ instrument }: { instrument: InstrumentInfo }) {
  const { t } = useTranslation();

  const formatReturn = (value: number | null | undefined): string => {
    if (value == null) return "-";
    return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
  };

  const returnColor = (value: number | null | undefined): string => {
    if (value == null) return "text-gray-400";
    return value >= 0 ? "text-green-600" : "text-red-600";
  };

  const columns = [
    { label: "2026", value: instrument.ytdRateOfReturn },
    { label: "1A", value: instrument.rate1Y },
    { label: "3A", value: instrument.rate3Ya },
    { label: "5A", value: instrument.rate5Ya },
  ];

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-100">
      <h3 className="text-lg font-bold text-gray-900 mb-4">
        {t("product.annualizedReturn")}
      </h3>
      <div className="grid grid-cols-4 gap-4">
        {columns.map((col) => (
          <div key={col.label} className="text-center">
            <p className="text-sm text-gray-500 mb-1">{col.label}</p>
            <p className={cn("text-sm font-semibold", returnColor(col.value))}>
              {formatReturn(col.value)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductHeader({ instrument, instrumentId, onBuyClick }: ProductHeaderProps) {
  const { t, lang } = useTranslation();
  const locale = langToLocale(lang);

  const formatNav = (value: number | null | undefined): string => {
    if (value == null) return "N/A";
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    }).format(value);
  };

  const formatNavDate = (dateStr: string | null | undefined): string => {
    if (!dateStr) return "";
    try {
      return new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const assetLabel = instrument.assetType
    ? getAssetTypeLabel(instrument.assetType, t)
    : null;


  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="bg-white rounded-xl p-6 border border-gray-100">
        <div className="flex items-start gap-4">
          {/* Fund logo */}
          <InstrumentLogo
            ticker={instrument.ticker}
            managementCompany={instrument.managementCompanyName}
            isin={instrument.isin}
            name={instrument.name}
            size="lg"
          />
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-gray-900">
              {instrument.name}
            </h1>
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {assetLabel && (
                <span className="bg-gray-100 text-gray-700 text-xs font-medium px-3 py-1 rounded-md">
                  {assetLabel}
                </span>
              )}
              {instrument.currency && (
                <span className="bg-gray-100 text-gray-700 text-xs font-medium px-3 py-1 rounded-md">
                  {instrument.currency}
                </span>
              )}
              {instrument.isin && <CopyIsinButton isin={instrument.isin} />}
            </div>

            {/* NAV */}
            <div className="mt-4">
              <p className="text-xs text-gray-500">
                {t("product.navLabel")}
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-gray-900">
                  {formatNav(instrument.nav)}{" "}
                  {instrument.currency === "EUR" ? "EUR" : instrument.currency}
                </span>
                {instrument.navDate && (
                  <span className="text-xs text-gray-400">
                    {formatNavDate(instrument.navDate)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Actions: star + buy */}
          <div className="flex items-center gap-2 shrink-0">
            <FocusListSelector instrumentId={instrumentId} />
            <Button onClick={onBuyClick}>
              {t("action.buy")}
            </Button>
          </div>
        </div>
      </div>

      {/* Fund Details Grid */}
      <FundDetailsGrid instrument={instrument} />

      {/* Annualized Return */}
      <AnnualizedReturnTable instrument={instrument} />
    </div>
  );
}
