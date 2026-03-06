"use client";

import { useState } from "react";
import type { ProductDetailResponse } from "@/types/product";
import { PerformanceLineChart } from "../charts/PerformanceLineChart";
import { useTranslation } from "@/lib/i18n";
import { cn, formatDate, langToLocale } from "@/lib/utils";

interface SummaryTabProps {
  data: ProductDetailResponse;
}

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex justify-between py-2 border-b border-border-light last:border-0">
      <span className="text-sm text-text-secondary">{label}</span>
      <span className="text-sm font-medium text-text-primary">{value}</span>
    </div>
  );
}

function formatMoney(value: number | null | undefined, locale: string = "es-ES"): string {
  if (value === null || value === undefined) return "N/A";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function DescriptionBlock({ title, text }: { title: string; text: string }) {
  const [expanded, setExpanded] = useState(false);
  const { t } = useTranslation();
  return (
    <div className="bg-background-sidebar/30 rounded-lg p-4 border-l-4 border-primary">
      <h3 className="text-sm font-medium text-text-primary mb-2">{title}</h3>
      <p className={cn(
        "text-sm text-text-secondary leading-relaxed",
        !expanded && "line-clamp-3 md:line-clamp-none"
      )}>
        {text}
      </p>
      <button
        onClick={() => setExpanded(!expanded)}
        className="text-sm font-medium text-primary mt-1 md:hidden"
        style={{ display: text.length <= 200 ? "none" : undefined }}
      >
        {expanded ? t("product.readLess") : t("product.readMore")}
      </button>
    </div>
  );
}

export function SummaryTab({ data }: SummaryTabProps) {
  const { t, lang } = useTranslation();
  const locale = langToLocale(lang);
  const { instrument, performance } = data;

  return (
    <div className="space-y-6">
      {/* Fund Description */}
      {instrument.description && (
        <DescriptionBlock title={t("product.investmentObjective")} text={instrument.description} />
      )}

      {/* Performance Chart */}
      {performance && performance.series.length > 0 && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            {t("product.navEvolution")}
          </h3>
          <PerformanceLineChart
            series={performance.series}
            fundName={instrument.name}
            benchmarkName={instrument.benchmarkName}
          />
        </div>
      )}

      {/* Fund Information */}
      <div className="bg-background-sidebar/30 rounded-lg p-4">
        <h3 className="text-sm font-medium text-text-primary mb-4">
          {t("product.fundInfo")}
        </h3>
        <div className="grid md:grid-cols-2 gap-x-8">
          <div className="space-y-0">
            <InfoRow label="ISIN" value={instrument.isin} />
            <InfoRow label={t("product.manager")} value={instrument.managementCompanyName} />
            <InfoRow label={t("product.assetType")} value={instrument.assetType} />
            <InfoRow label={t("product.currency")} value={instrument.currency} />
          </div>
          <div className="space-y-0">
            <InfoRow label={t("product.geography")} value={instrument.geography} />
            <InfoRow label={t("product.startDate")} value={instrument.inceptionDate ? formatDate(instrument.inceptionDate, locale, "long") : undefined} />
            <InfoRow label={t("product.sriRisk")} value={instrument.sriRisk ? `${instrument.sriRisk}/7` : undefined} />
            <InfoRow label={t("product.patrimony")} value={instrument.fundSize ? formatMoney(instrument.fundSize, locale) : undefined} />
          </div>
        </div>
      </div>

      {/* Benchmark Info */}
      {instrument.benchmarkName && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-2">
            {t("product.benchmark")}
          </h3>
          <p className="text-sm text-text-secondary">{instrument.benchmarkName}</p>
        </div>
      )}
    </div>
  );
}
