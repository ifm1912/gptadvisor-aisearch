"use client";

import { useRef, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  TrendingUp,
  BarChart3,
  Shield,
  DollarSign,
  Tags,
  Globe,
  Info,
} from "lucide-react";
import { cn, formatReturnES, formatTERES, getAssetTypeLabel, langToLocale } from "@/lib/utils";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { useBrand } from "@/lib/brand";
import { useProductDetail } from "@/lib/hooks";
import { useSearchStore } from "@/lib/store";
import { Skeleton } from "@/components/ui/skeleton";

import { CompareHeader } from "./CompareHeader";
import { CompareStickyBar } from "./CompareStickyBar";
import { ComparePerformanceChart } from "./ComparePerformanceChart";
import { CompareSection } from "./CompareSection";
import { CompareRow, findBestIndex } from "./CompareRow";
import { CompareRiskBar } from "./CompareRiskBar";
import type { ProductDetailResponse, InstrumentInfo, ExposureItem } from "@/types/product";

// ── Helpers ──────────────────────────────────────────────────────────────

function ReturnValue({ value }: { value: number | null | undefined }) {
  if (value == null) return <span className="text-gray-400">-</span>;
  return (
    <span className={cn("tabular-nums", value >= 0 ? "text-green-600" : "text-red-500")}>
      {value >= 0 ? "+" : ""}
      {value.toFixed(2)}%
    </span>
  );
}

function FeeValue({ value }: { value: number | null | undefined }) {
  if (value == null) return <span className="text-gray-400">-</span>;
  return <span className="tabular-nums text-gray-700">{formatTERES(value)}</span>;
}

function RatioValue({ value }: { value: number | null | undefined }) {
  if (value == null) return <span className="text-gray-400">-</span>;
  return (
    <span className={cn("tabular-nums", value >= 0 ? "text-gray-700" : "text-red-500")}>
      {value.toFixed(2)}
    </span>
  );
}

function TextValue({ value }: { value: string | null | undefined }) {
  return <span className="text-gray-700">{value || "-"}</span>;
}

function HeroReturn({ value, label }: { value: number | null | undefined; label: string }) {
  if (value == null)
    return (
      <div className="text-center">
        <p className="text-2xl sm:text-3xl font-bold text-gray-300">-</p>
        <p className="text-xs text-gray-400 mt-1">{label}</p>
      </div>
    );
  return (
    <div className="text-center">
      <p className={cn("text-2xl sm:text-3xl font-bold tabular-nums", value >= 0 ? "text-green-600" : "text-red-500")}>
        {value >= 0 ? "+" : ""}
        {value.toFixed(2)}%
      </p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  );
}

function ExposureMiniBar({ items }: { items: ExposureItem[] }) {
  const { config } = useBrand();
  const { t } = useTranslation();

  if (!items || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-3 text-gray-300">
        <Globe className="h-4 w-4 mb-1" />
        <span className="text-[10px]">{t("chart.noData")}</span>
      </div>
    );
  }

  const top3 = items.slice(0, 3);

  return (
    <div className="space-y-2 w-full px-1">
      {top3.map((item, idx) => (
        <div key={item.name}>
          <div className="flex justify-between text-xs mb-0.5">
            <span className="text-gray-600 truncate mr-2">{item.name}</span>
            <span className="text-gray-400 tabular-nums whitespace-nowrap">
              {(item.weight * 100).toFixed(1)}%
            </span>
          </div>
          <div className="h-2 md:h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(item.weight * 100, 100)}%`,
                backgroundColor: config.chartColors[idx],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main ComparePage ─────────────────────────────────────────────────────

export function ComparePage() {
  const { t, lang } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const headerRef = useRef<HTMLElement>(null);
  const locale = langToLocale(lang);

  const removeFromComparison = useSearchStore((s) => s.removeFromComparison);
  const addToComparison = useSearchStore((s) => s.addToComparison);

  // Get IDs from URL
  const idsParam = searchParams.get("ids") || "";
  const fundIds = useMemo(
    () => idsParam.split(",").filter(Boolean).slice(0, 3),
    [idsParam]
  );

  // Fetch full detail for each fund
  const detail0 = useProductDetail(fundIds[0] || null, !!fundIds[0]);
  const detail1 = useProductDetail(fundIds[1] || null, !!fundIds[1]);
  const detail2 = useProductDetail(fundIds[2] || null, !!fundIds[2]);

  const allDetails = [detail0, detail1, detail2].slice(0, fundIds.length);
  const isLoading = allDetails.some((d) => d.isLoading);
  const funds: (ProductDetailResponse | null | undefined)[] = allDetails.map((d) => d.data);
  const instruments: (InstrumentInfo | null | undefined)[] = funds.map((f) => f?.instrument);

  // Fund names for chart legend
  const fundNames = instruments.map((inst, i) => inst?.name || `Fund ${i + 1}`);

  const handleRemove = (id: string) => {
    removeFromComparison(id);
    const remaining = fundIds.filter((fid) => fid !== id);
    if (remaining.length === 0) {
      router.push("/");
    } else {
      router.replace(`/comparar?ids=${remaining.join(",")}`);
    }
  };

  const handleAddClick = () => {
    // Navigate to search page - user can add from there via the table
    router.push("/explorar/fondos");
  };

  // Helper to get numeric values across funds for comparison rows
  const vals = (getter: (inst: InstrumentInfo) => number | null | undefined) =>
    instruments.map((inst) => (inst ? getter(inst) : null));

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return "-";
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

  if (fundIds.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-500">{t("compare.noFundsSelected")}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-64 mx-auto mb-8" />
        <div className="grid grid-cols-3 gap-6 mb-8">
          {Array.from({ length: fundIds.length }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[360px] rounded-xl" />
      </div>
    );
  }

  const numFunds = instruments.filter(Boolean).length;

  return (
    <div className="max-w-7xl mx-auto px-4 pb-8 [--compare-label-w:110px] md:[--compare-label-w:180px]">
      {/* Sticky Bar (appears on scroll) */}
      <CompareStickyBar funds={funds} headerRef={headerRef} />

      {/* Header with fund selectors */}
      <CompareHeader
        instruments={instruments}
        onRemove={handleRemove}
        onAddClick={handleAddClick}
        headerRef={headerRef}
      />

      {/* Performance Chart */}
      <ComparePerformanceChart fundIds={fundIds} fundNames={fundNames} />

      {/* Divider */}
      <div className="border-t border-gray-100 my-2" />

      {/* ── Summary Section ──────────────────────────────────────────── */}
      <CompareSection title={t("compare.summary")} icon={<TrendingUp className="h-5 w-5" />}>
        {/* Hero 1Y return */}
        <div
          className="grid gap-4 mb-6"
          style={{ gridTemplateColumns: `var(--compare-label-w, 180px) repeat(${numFunds}, 1fr)` }}
        >
          <div />
          {instruments.map((inst, idx) => (
            <HeroReturn key={idx} value={inst?.rate1Y} label={t("compare.return1y")} />
          ))}
        </div>

        <CompareRow
          label={t("compare.assetType")}
          values={instruments.map((inst) => (
            <TextValue value={inst?.assetType ? getAssetTypeLabel(inst.assetType, t) : null} />
          ))}
        />
        <CompareRow
          label={t("compare.riskLevel")}
          values={instruments.map((inst) => (
            <CompareRiskBar level={inst?.sriRisk} />
          ))}
        />
      </CompareSection>

      <div className="border-t border-gray-100" />

      {/* ── Returns Section ──────────────────────────────────────────── */}
      <CompareSection title={t("compare.returns")} icon={<BarChart3 className="h-5 w-5" />}>
        {([
          ["compare.ytd", (i: InstrumentInfo) => i.ytdRateOfReturn],
          ["compare.1y", (i: InstrumentInfo) => i.rate1Y],
          ["compare.3ya", (i: InstrumentInfo) => i.rate3Ya],
          ["compare.5ya", (i: InstrumentInfo) => i.rate5Ya],
        ] as [TranslationKey, (i: InstrumentInfo) => number | null | undefined][]).map(([key, getter]) => {
          const numVals = vals(getter);
          const best = findBestIndex(numVals as (number | null)[], "higher");
          return (
            <CompareRow
              key={key}
              label={t(key)}
              bestIndex={best}
              values={numVals.map((v) => <ReturnValue value={v} />)}
            />
          );
        })}
      </CompareSection>

      <div className="border-t border-gray-100" />

      {/* ── Risk Section ─────────────────────────────────────────────── */}
      <CompareSection title={t("compare.risk")} icon={<Shield className="h-5 w-5" />}>
        <CompareRow
          label={t("compare.sriRisk")}
          values={instruments.map((inst) => (
            <CompareRiskBar level={inst?.sriRisk} />
          ))}
        />
        {([
          ["compare.volatility", "standardDeviation", "lower"],
          ["compare.drawdown", "maxDrawdown", "higher"],
          ["compare.sharpe", "sharpeRatio", "higher"],
          ["compare.alpha", "alpha", "higher"],
          ["compare.beta", "beta", "none"],
        ] as const).map(([key, metric, mode]) => {
          const numVals = funds.map((f) => {
            const pm = f?.risks?.[metric as keyof NonNullable<typeof f.risks>];
            return (pm as { Y1?: number | null } | null)?.Y1 ?? null;
          });
          const best = mode === "none" ? -1 : findBestIndex(numVals, mode);
          return (
            <CompareRow
              key={key}
              label={t(key as TranslationKey)}
              bestIndex={best}
              values={numVals.map((v) => <RatioValue value={v} />)}
            />
          );
        })}
      </CompareSection>

      <div className="border-t border-gray-100" />

      {/* ── Fees Section ─────────────────────────────────────────────── */}
      <CompareSection title={t("compare.fees")} icon={<DollarSign className="h-5 w-5" />}>
        {([
          ["compare.ter", (i: InstrumentInfo) => i.totalExpenseRatio],
          ["compare.managementFee", (i: InstrumentInfo) => i.maxAnnualCharge],
          ["compare.subscriptionFee", (i: InstrumentInfo) => i.maxEntryCharge],
          ["compare.redemptionFee", (i: InstrumentInfo) => i.maxExitCharge],
          ["compare.performanceFee", (i: InstrumentInfo) => i.performanceFee],
        ] as [TranslationKey, (i: InstrumentInfo) => number | null | undefined][]).map(([key, getter]) => {
          const numVals = vals(getter);
          const best = findBestIndex(numVals as (number | null)[], "lower");
          return (
            <CompareRow
              key={key}
              label={t(key)}
              bestIndex={best}
              values={numVals.map((v) => <FeeValue value={v} />)}
            />
          );
        })}
      </CompareSection>

      <div className="border-t border-gray-100" />

      {/* ── Classification Section ───────────────────────────────────── */}
      <CompareSection title={t("compare.classification")} icon={<Tags className="h-5 w-5" />}>
        {([
          ["compare.assetType", (i: InstrumentInfo) => i.assetType ? getAssetTypeLabel(i.assetType, t) : null],
          ["compare.geography", (i: InstrumentInfo) => i.geography],
          ["compare.manager", (i: InstrumentInfo) => i.managementCompanyName],
          ["compare.sustainability", (i: InstrumentInfo) => i.sfdrClassification],
          ["compare.currency", (i: InstrumentInfo) => i.currency],
        ] as [TranslationKey, (i: InstrumentInfo) => string | null | undefined][]).map(([key, getter]) => (
          <CompareRow
            key={key}
            label={t(key)}
            values={instruments.map((inst) => (
              <TextValue value={inst ? getter(inst) : null} />
            ))}
          />
        ))}
      </CompareSection>

      <div className="border-t border-gray-100" />

      {/* ── Exposures Section ────────────────────────────────────────── */}
      <CompareSection title={t("compare.exposures")} icon={<Globe className="h-5 w-5" />}>
        <CompareRow
          label={t("compare.topCountries")}
          align="left"
          values={funds.map((f) => (
            <ExposureMiniBar items={f?.exposures?.country || []} />
          ))}
        />
        <CompareRow
          label={t("compare.topSectors")}
          align="left"
          values={funds.map((f) => (
            <ExposureMiniBar items={f?.exposures?.equitySector || []} />
          ))}
        />
        <CompareRow
          label={t("compare.topHoldings")}
          align="left"
          values={funds.map((f) => (
            <ExposureMiniBar items={f?.exposures?.top10Positions || []} />
          ))}
        />
      </CompareSection>

      <div className="border-t border-gray-100" />

      {/* ── Additional Info Section ──────────────────────────────────── */}
      <CompareSection title={t("compare.additionalInfo")} icon={<Info className="h-5 w-5" />}>
        <CompareRow
          label={t("compare.isin")}
          values={instruments.map((inst) => (
            <span className="font-mono text-xs text-gray-600">{inst?.isin || "-"}</span>
          ))}
        />
        <CompareRow
          label={t("compare.currency")}
          values={instruments.map((inst) => <TextValue value={inst?.currency} />)}
        />
        <CompareRow
          label={t("compare.navDate")}
          values={instruments.map((inst) => (
            <span className="text-gray-600 text-xs">{formatDate(inst?.navDate)}</span>
          ))}
        />
      </CompareSection>

    </div>
  );
}
