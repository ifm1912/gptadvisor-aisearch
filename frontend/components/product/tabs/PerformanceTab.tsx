"use client";

import { useState, useMemo } from "react";
import type { ProductDetailResponse, PerformancePeriod } from "@/types/product";
import { PerformanceLineChart } from "../charts/PerformanceLineChart";
import { Button } from "@/components/ui/button";
import { useProductPerformance, getDateRangeForPeriod } from "@/lib/hooks";
import { Loader2 } from "lucide-react";

interface PerformanceTabProps {
  data: ProductDetailResponse;
}

const PERIODS: { value: PerformancePeriod; label: string }[] = [
  { value: "1M", label: "1M" },
  { value: "3M", label: "3M" },
  { value: "6M", label: "6M" },
  { value: "YTD", label: "YTD" },
  { value: "1Y", label: "1A" },
  { value: "3Y", label: "3A" },
  { value: "5Y", label: "5A" },
  { value: "MAX", label: "MAX" },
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
            Evolución del rendimiento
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
                {period.label}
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
            No hay datos de rendimiento disponibles
          </div>
        )}
      </div>

      {/* Accumulated returns table */}
      <div className="bg-background-sidebar/30 rounded-lg p-4">
        <h3 className="text-sm font-medium text-text-primary mb-4">
          Rentabilidad acumulada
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
                <th className="py-2 px-3 text-right font-medium text-text-secondary">1A</th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">3A*</th>
                <th className="py-2 px-3 text-right font-medium text-text-secondary">5A*</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border-light">
                <td className="py-2 font-medium text-text-primary">Fondo</td>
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
                  <td className="py-2 font-medium text-text-secondary">Benchmark</td>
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
          <p className="text-xs text-text-muted mt-2">* Rentabilidad anualizada</p>
        </div>
      </div>

      {/* Yearly returns */}
      {yearlyReturns.length > 0 && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Rentabilidad por año
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">Año</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">Fondo</th>
                  {instrument.benchmarkName && (
                    <th className="py-2 px-3 text-right font-medium text-text-secondary">Benchmark</th>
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
