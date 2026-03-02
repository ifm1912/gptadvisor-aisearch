"use client";

import { useState, useMemo } from "react";
import type { ProductDetailResponse, PerformancePeriod } from "@/types/product";
import { PerformanceLineChart } from "../charts/PerformanceLineChart";
import { Button } from "@/components/ui/button";
import { useProductPerformance, getDateRangeForPeriod } from "@/lib/hooks";
import { Loader2 } from "lucide-react";
import { useTranslation, type TranslationKey } from "@/lib/i18n";

interface PerformanceTabProps {
  data: ProductDetailResponse;
}

const PERIODS: { value: PerformancePeriod; key: TranslationKey }[] = [
  { value: "1M", key: "perf.period1M" },
  { value: "3M", key: "perf.period3M" },
  { value: "6M", key: "perf.period6M" },
  { value: "YTD", key: "perf.periodYTD" },
  { value: "1Y", key: "perf.period1Y" },
  { value: "3Y", key: "perf.period3Y" },
  { value: "5Y", key: "perf.period5Y" },
  { value: "MAX", key: "perf.periodMAX" },
];

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  // API returns values already in percentage format (5.25 = 5.25%)
  const formatted = value.toFixed(2);
  return value >= 0 ? `+${formatted}%` : `${formatted}%`;
}

function PerformanceCell({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) {
    return <span className="text-text-muted">—</span>;
  }
  const isPositive = value >= 0;
  return (
    <span className={isPositive ? "text-green-600" : "text-red-600"}>
      {formatPercent(value)}
    </span>
  );
}

export function PerformanceTab({ data }: PerformanceTabProps) {
  const { t } = useTranslation();
  const [selectedPeriod, setSelectedPeriod] = useState<PerformancePeriod>("1Y");
  const { instrument, performance: initialPerformance } = data;

  // Calculate date range for selected period
  const dateRange = useMemo(() => getDateRangeForPeriod(selectedPeriod), [selectedPeriod]);

  // Fetch performance data for the selected period (skip for MAX which uses initial data)
  const {
    data: periodData,
    isLoading: isPeriodLoading,
  } = useProductPerformance(
    instrument.id,
    selectedPeriod !== "MAX" ? dateRange.startDate : undefined,
    selectedPeriod !== "MAX" ? dateRange.endDate : undefined,
    selectedPeriod !== "MAX" // Only fetch when not MAX
  );

  // Use period-specific data if available, otherwise fall back to initial data
  const performance = periodData?.performance || initialPerformance;

  const fundAcc = performance?.fundAccumulated;
  const benchAcc = performance?.benchmarkAccumulated;
  const yearlyReturns = performance?.yearlyReturns || [];

  return (
    <div className="space-y-6">
      {/* Chart with period selector */}
      <div className="bg-background-sidebar/30 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h3 className="text-sm font-medium text-text-primary">
            {t("perf.evolution")}
          </h3>
          <div className="flex flex-wrap gap-1">
            {PERIODS.map((period) => (
              <Button
                key={period.value}
                variant={selectedPeriod === period.value ? "default" : "outline"}
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => setSelectedPeriod(period.value)}
              >
                {t(period.key)}
              </Button>
            ))}
          </div>
        </div>

        {isPeriodLoading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : performance && performance.series.length > 0 ? (
          <PerformanceLineChart
            series={performance.series}
            fundName={instrument.name}
            benchmarkName={instrument.benchmarkName}
          />
        ) : (
          <div className="h-64 flex items-center justify-center text-text-muted">
            {t("perf.noData")}
          </div>
        )}
      </div>

      {/* Accumulated returns table */}
      <div className="bg-background-sidebar/30 rounded-lg p-4">
        <h3 className="text-sm font-medium text-text-primary mb-4">
          {t("perf.accumulated")}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-light">
                <th className="py-2 text-left font-medium text-text-secondary"></th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">MTD</th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">3M</th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">6M</th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">YTD</th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("perf.period1Y")}</th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("perf.col3Ya")}</th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("perf.col5Ya")}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border-light">
                <td className="py-2 font-medium text-text-primary">{t("perf.fund")}</td>
                <td className="py-2 px-3 text-right"><PerformanceCell value={fundAcc?.MTD} /></td>
                <td className="py-2 px-3 text-right"><PerformanceCell value={fundAcc?.M3} /></td>
                <td className="py-2 px-3 text-right"><PerformanceCell value={fundAcc?.M6} /></td>
                <td className="py-2 px-3 text-right"><PerformanceCell value={fundAcc?.YTD} /></td>
                <td className="py-2 px-3 text-right"><PerformanceCell value={fundAcc?.Y1} /></td>
                <td className="py-2 px-3 text-right"><PerformanceCell value={fundAcc?.Y3A} /></td>
                <td className="py-2 px-3 text-right"><PerformanceCell value={fundAcc?.Y5A} /></td>
              </tr>
              {instrument.benchmarkName && (
                <tr className="border-b border-border-light">
                  <td className="py-2 font-medium text-text-secondary">{t("product.benchmark")}</td>
                  <td className="py-2 px-3 text-right"><PerformanceCell value={benchAcc?.MTD} /></td>
                  <td className="py-2 px-3 text-right"><PerformanceCell value={benchAcc?.M3} /></td>
                  <td className="py-2 px-3 text-right"><PerformanceCell value={benchAcc?.M6} /></td>
                  <td className="py-2 px-3 text-right"><PerformanceCell value={benchAcc?.YTD} /></td>
                  <td className="py-2 px-3 text-right"><PerformanceCell value={benchAcc?.Y1} /></td>
                  <td className="py-2 px-3 text-right"><PerformanceCell value={benchAcc?.Y3A} /></td>
                  <td className="py-2 px-3 text-right"><PerformanceCell value={benchAcc?.Y5A} /></td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="text-xs text-text-muted mt-2">{t("perf.annualized")}</p>
        </div>
      </div>

      {/* Yearly returns */}
      {yearlyReturns.length > 0 && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            {t("perf.yearly")}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">{t("perf.year")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("perf.fund")}</th>
                  {instrument.benchmarkName && (
                    <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("product.benchmark")}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {yearlyReturns.map((yr) => (
                  <tr key={yr.year} className="border-b border-border-light last:border-0">
                    <td className="py-2 font-medium text-text-primary">{yr.year}</td>
                    <td className="py-2 px-3 text-right"><PerformanceCell value={yr.fund} /></td>
                    {instrument.benchmarkName && (
                      <td className="py-2 px-3 text-right"><PerformanceCell value={yr.benchmark} /></td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
