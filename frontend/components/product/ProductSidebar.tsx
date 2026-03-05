"use client";

import { useState, useMemo } from "react";
import type { InstrumentInfo, PerformanceData, PerformancePoint } from "@/types/product";
import { useTranslation } from "@/lib/i18n";
import { cn, langToLocale } from "@/lib/utils";
import { ArrowRight, CalendarPlus, RefreshCw } from "lucide-react";
import { PerformanceLineChart } from "./charts/PerformanceLineChart";

interface ProductSidebarProps {
  instrument: InstrumentInfo;
  description: string | null | undefined;
  performance?: PerformanceData | null;
}

type PeriodKey = "1M" | "3M" | "6M" | "YTD" | "1A" | "Todo";

function filterSeriesToPeriod(
  series: PerformancePoint[],
  period: PeriodKey
): PerformancePoint[] {
  if (!series.length) return series;
  if (period === "Todo") return rebaseSeries(series);

  const now = new Date();
  let cutoff: Date;

  switch (period) {
    case "1M":
      cutoff = new Date(now);
      cutoff.setMonth(cutoff.getMonth() - 1);
      break;
    case "3M":
      cutoff = new Date(now);
      cutoff.setMonth(cutoff.getMonth() - 3);
      break;
    case "6M":
      cutoff = new Date(now);
      cutoff.setMonth(cutoff.getMonth() - 6);
      break;
    case "YTD":
      cutoff = new Date(now.getFullYear(), 0, 1);
      break;
    case "1A":
      cutoff = new Date(now);
      cutoff.setFullYear(cutoff.getFullYear() - 1);
      break;
    default:
      return rebaseSeries(series);
  }

  const filtered = series.filter((p) => new Date(p.date) >= cutoff);
  return rebaseSeries(filtered);
}

/** Rebase series so the first point starts at 0% */
function rebaseSeries(series: PerformancePoint[]): PerformancePoint[] {
  if (!series.length) return series;
  const baseValue = series[0].value;
  const baseBenchmark = series[0].benchmark;
  return series.map((p) => ({
    ...p,
    value: p.value - baseValue,
    benchmark:
      p.benchmark != null && baseBenchmark != null
        ? p.benchmark - baseBenchmark
        : p.benchmark,
  }));
}

function EvolutionCard({
  instrument,
  performance,
}: {
  instrument: InstrumentInfo;
  performance: PerformanceData | null | undefined;
}) {
  const { t, lang } = useTranslation();
  const locale = langToLocale(lang);
  const [activePeriod, setActivePeriod] = useState<PeriodKey>("6M");

  const periods: PeriodKey[] = ["1M", "3M", "6M", "YTD", "1A", "Todo"];

  const displayLabel = (p: PeriodKey) => {
    if (p === "YTD") return "2026";
    if (p === "Todo") return "Todo";
    return p;
  };

  const filteredSeries = useMemo(() => {
    if (!performance?.series) return [];
    return filterSeriesToPeriod(performance.series, activePeriod);
  }, [performance?.series, activePeriod]);

  const todayStr = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-lg font-bold text-gray-900">
          {t("product.fundEvolution")}
        </h3>
        <button className="text-gray-400 hover:text-gray-600">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      <p className="text-xs text-gray-500 mb-4">
        {t("product.evolutionSubtitle")
          .replace("{currency}", instrument.currency || "EUR")
          .replace("{date}", todayStr)}
      </p>

      {/* Period tabs */}
      <div className="flex items-center gap-1 mb-4">
        {periods.map((p) => (
          <button
            key={p}
            onClick={() => setActivePeriod(p)}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-full transition-colors",
              activePeriod === p
                ? "bg-gray-900 text-white"
                : "text-gray-500 hover:bg-gray-100"
            )}
          >
            {displayLabel(p)}
          </button>
        ))}
      </div>

      {/* Chart */}
      {filteredSeries.length > 0 ? (
        <div className="overflow-hidden">
          <PerformanceLineChart
            series={filteredSeries}
            fundName={instrument.name}
            benchmarkName={instrument.benchmarkName}
            compact
          />
        </div>
      ) : (
        <div className="h-48 flex items-center justify-center text-sm text-gray-400">
          {t("chart.noData")}
        </div>
      )}
    </div>
  );
}

function ActionsCard({ onBuyClick }: { onBuyClick?: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-100">
      <h3 className="text-lg font-bold text-gray-900 mb-4 text-center">
        {t("product.whatToDo")}
      </h3>
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={onBuyClick}
          className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors"
        >
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
            <ArrowRight className="h-5 w-5 text-blue-600" />
          </div>
          <span className="text-sm font-medium text-gray-900">
            {t("action.buy")}
          </span>
        </button>
        <button className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
          <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center">
            <CalendarPlus className="h-5 w-5 text-orange-600" />
          </div>
          <span className="text-sm font-medium text-gray-900">
            {t("product.scheduleContribution")}
          </span>
        </button>
      </div>
    </div>
  );
}

function RiskCard({ sriRisk }: { sriRisk: number | null }) {
  const { t } = useTranslation();
  const level = sriRisk ?? 4;

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-100">
      <h3 className="text-lg font-bold text-gray-900 mb-3">
        {t("product.riskCategory")}
      </h3>

      {/* Risk scale 1-7 */}
      <div className="flex items-center gap-1 mb-3">
        {Array.from({ length: 7 }, (_, i) => {
          const n = i + 1;
          const isActive = n === level;
          return (
            <div
              key={n}
              className={cn(
                "flex-1 h-8 rounded flex items-center justify-center text-xs font-bold transition-all",
                isActive
                  ? "bg-gray-900 text-white scale-110"
                  : n <= level
                    ? "bg-gray-300 text-gray-600"
                    : "bg-gray-100 text-gray-400"
              )}
            >
              {n}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-gray-500 leading-relaxed">
        {t("product.riskDisclaimer").replace("{level}", String(level))}
      </p>
    </div>
  );
}

export function ProductSidebar({
  instrument,
  description,
  performance,
}: ProductSidebarProps) {
  const router_onBuyClick = () => {
    window.location.href = `/product/${instrument.id}/purchase`;
  };

  return (
    <div className="space-y-6">
      <EvolutionCard instrument={instrument} performance={performance} />
      <ActionsCard onBuyClick={router_onBuyClick} />
      <RiskCard sriRisk={instrument.sriRisk} />
    </div>
  );
}
