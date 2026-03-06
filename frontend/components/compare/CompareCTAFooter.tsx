"use client";

import { useRouter } from "next/navigation";
import { ShoppingCart, Eye } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { Button } from "@/components/ui/button";
import type { InstrumentInfo } from "@/types/product";

interface CompareCTAFooterProps {
  instruments: (InstrumentInfo | null | undefined)[];
}

export function CompareCTAFooter({ instruments }: CompareCTAFooterProps) {
  const { t, lang } = useTranslation();
  const router = useRouter();
  const locale = lang === "en" ? "en-US" : "es-ES";

  const formatNav = (v: number | null | undefined, ccy: string | null | undefined) => {
    if (v == null) return "-";
    return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(v)} ${ccy || "EUR"}`;
  };

  return (
    <section className="bg-gray-50 rounded-2xl p-8 mt-4 mb-8">
      <div
        className="grid gap-8"
        style={{ gridTemplateColumns: `repeat(${instruments.filter(Boolean).length}, 1fr)` }}
      >
        {instruments.map((inst, idx) => {
          if (!inst) return null;
          return (
            <div key={inst.id} className="flex flex-col items-center text-center gap-3">
              <InstrumentLogo
                ticker={inst.ticker}
                managementCompany={inst.managementCompanyName}
                isin={inst.isin}
                name={inst.name}
                size="lg"
                className="rounded-full"
              />
              <p className="text-sm font-semibold text-gray-900 line-clamp-2">{inst.name}</p>
              <p className="text-sm text-gray-600">{formatNav(inst.nav, inst.currency)}</p>
              <div className="flex flex-col gap-2 w-full max-w-[200px] mt-2">
                <Button
                  className="bg-primary text-white hover:bg-primary/90 gap-1.5 w-full"
                  onClick={() => router.push(`/product/${inst.id}/purchase`)}
                >
                  <ShoppingCart className="h-4 w-4" />
                  {t("compare.buy")}
                </Button>
                <Button
                  variant="outline"
                  className="gap-1.5 w-full"
                  onClick={() => router.push(`/product/${inst.id}`)}
                >
                  <Eye className="h-4 w-4" />
                  {t("compare.viewDetail")}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
