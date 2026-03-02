"use client";

import type { ProductDetailResponse } from "@/types/product";
import { PerformanceLineChart } from "../charts/PerformanceLineChart";
import { useTranslation } from "@/lib/i18n";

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

function formatDate(dateStr: string | null | undefined, locale: string = "es-ES"): string {
  if (!dateStr) return "N/A";
  try {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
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

export function SummaryTab({ data }: SummaryTabProps) {
  const { t, lang } = useTranslation();
  const locale = lang === "en" ? "en-US" : "es-ES";
  const { instrument, performance } = data;

  return (
    <div className="space-y-6">
      {/* Fund Description */}
      {instrument.description && (
        <div className="bg-background-sidebar/30 rounded-lg p-4 border-l-4 border-primary">
          <h3 className="text-sm font-medium text-text-primary mb-2">
            {t("product.investmentObjective")}
          </h3>
          <p className="text-sm text-text-secondary leading-relaxed">
            {instrument.description}
          </p>
        </div>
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
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            {t("product.fundInfo")}
          </h3>
          <div className="space-y-0">
            <InfoRow label="ISIN" value={instrument.isin} />
            <InfoRow label={t("product.manager")} value={instrument.managementCompanyName} />
            <InfoRow label={t("product.assetType")} value={instrument.assetType} />
            <InfoRow label={t("product.currency")} value={instrument.currency} />
            <InfoRow label={t("product.geography")} value={instrument.geography} />
            <InfoRow label={t("product.startDate")} value={formatDate(instrument.inceptionDate, locale)} />
          </div>
        </div>

        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            {t("product.classification")}
          </h3>
          <div className="space-y-0">
            <InfoRow label={t("product.morningstarCategory")} value={instrument.morningstarCategory} />
            <InfoRow label={t("product.legalStructure")} value={instrument.legalStructure} />
            <InfoRow label={t("product.domicile")} value={instrument.domicile} />
            <InfoRow label={t("product.sfdrClassification")} value={instrument.sfdrClassification} />
            <InfoRow label={t("product.sriRisk")} value={instrument.sriRisk ? `${instrument.sriRisk}/7` : undefined} />
            <InfoRow label={t("product.patrimony")} value={formatMoney(instrument.fundSize, locale)} />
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
