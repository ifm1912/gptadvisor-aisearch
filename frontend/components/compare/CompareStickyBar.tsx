"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { Sparkline } from "@/components/home/Sparkline";
import { Button } from "@/components/ui/button";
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

  // Extract sparkline data (last 60 points) for each fund
  const sparklineData = useMemo(
    () =>
      funds.map((fund) => {
        const series = fund?.performance?.series;
        if (!series || series.length < 2) return null;
        const tail = series.slice(-60);
        return tail.map((p) => p.value);
      }),
    [funds]
  );

  return (
    <div
      className={cn(
        "sticky top-[68px] z-30 transition-all duration-300",
        "bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-100",
        "py-4 px-5",
        visible ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0 pointer-events-none"
      )}
    >
      <div
        className="grid gap-4 items-start"
        style={{ gridTemplateColumns: `180px repeat(${funds.length}, 1fr)` }}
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
