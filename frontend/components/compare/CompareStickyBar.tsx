"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { Sparkline } from "@/components/home/Sparkline";
import { Button } from "@/components/ui/button";
import { useProductPerformance, getDateRangeForPeriod } from "@/lib/hooks";
import type { ProductDetailResponse } from "@/types/product";

interface CompareStickyBarProps {
  funds: (ProductDetailResponse | null | undefined)[];
  /** Ref to the header element — sticky bar appears when header scrolls out */
  headerRef: React.RefObject<HTMLElement | null>;
}

export function CompareStickyBar({ funds, headerRef }: CompareStickyBarProps) {
  const { t, lang } = useTranslation();
  const router = useRouter();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting),
      { threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [headerRef]);

  const locale = lang === "en" ? "en-US" : "es-ES";
  const formatNav = (v: number | null | undefined, ccy: string | null | undefined) => {
    if (v == null) return "-";
    return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(v)} ${ccy || "EUR"}`;
  };

  // Fetch 1Y performance for each fund (TanStack Query caches shared with ComparePerformanceChart)
  const { startDate, endDate } = useMemo(() => getDateRangeForPeriod("1Y"), []);
  const fundIds = funds.map((f) => f?.instrument?.id || null);
  const perf0 = useProductPerformance(fundIds[0] || null, startDate, endDate, !!fundIds[0]);
  const perf1 = useProductPerformance(fundIds[1] || null, startDate, endDate, !!fundIds[1]);
  const perf2 = useProductPerformance(fundIds[2] || null, startDate, endDate, !!fundIds[2]);
  const allPerfs = [perf0, perf1, perf2].slice(0, funds.length);

  // Extract sparkline data from 1Y performance series
  const sparklineData = useMemo(
    () =>
      allPerfs.map((p) => {
        const series = p.data?.performance?.series;
        if (!series || series.length < 2) return null;
        // Sample down to ~60 points for the sparkline
        if (series.length > 60) {
          const step = Math.ceil(series.length / 60);
          const sampled = series.filter((_, i) => i % step === 0 || i === series.length - 1);
          return sampled.map((pt) => pt.value);
        }
        return series.map((pt) => pt.value);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allPerfs[0]?.data, allPerfs[1]?.data, allPerfs[2]?.data]
  );

  return (
    <div
      className={cn(
        "sticky top-[68px] z-30 transition-all duration-300",
        "bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-100",
        visible ? "py-4 px-5 translate-y-0 opacity-100" : "h-0 overflow-hidden opacity-0 pointer-events-none"
      )}
    >
      <div
        className="grid gap-4 items-start"
        style={{ gridTemplateColumns: `var(--compare-label-w, 180px) repeat(${funds.length}, 1fr)` }}
      >
        <div />
        {funds.map((fund, idx) => {
          if (!fund) return <div key={idx} />;
          const inst = fund.instrument;
          const pct = inst.rate1Y;
          const spark = sparklineData[idx];

          return (
            <div key={inst.id} className="flex flex-col items-center gap-1.5">
              <InstrumentLogo
                ticker={inst.ticker}
                managementCompany={inst.managementCompanyName}
                isin={inst.isin}
                name={inst.name}
                size="md"
              />
              <p className="text-sm font-semibold text-gray-900 truncate max-w-full text-center">
                {inst.name}
              </p>
              <p className="text-xs text-gray-500 text-center">
                {formatNav(inst.nav, inst.currency)}
              </p>

              {/* Sparkline + 1Y return */}
              <div className="flex items-center gap-1.5">
                {spark && (
                  <Sparkline
                    data={spark}
                    width={48}
                    height={16}
                    color={pct != null ? (pct >= 0 ? "#10B981" : "#EF4444") : undefined}
                    gradient
                  />
                )}
                {pct != null && (
                  <span
                    className={cn(
                      "text-xs font-semibold tabular-nums whitespace-nowrap",
                      pct >= 0 ? "text-green-600" : "text-red-500"
                    )}
                  >
                    {pct >= 0 ? "+" : ""}
                    {pct.toFixed(2)}%
                  </span>
                )}
                <span className="text-[10px] text-gray-400">1Y</span>
              </div>

              <div className="flex items-center gap-2 mt-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1 text-xs h-8"
                  onClick={() => router.push(`/product/${inst.id}`)}
                >
                  <Eye className="h-3 w-3" />
                  {t("compare.viewDetail")}
                </Button>
                <Button
                  size="sm"
                  className="bg-primary text-white hover:bg-primary/90 gap-1 text-xs h-8"
                  onClick={() => router.push(`/product/${inst.id}/purchase`)}
                >
                  <ShoppingCart className="h-3 w-3" />
                  {t("compare.buy")}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
