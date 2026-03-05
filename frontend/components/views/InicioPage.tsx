"use client";

import React from "react";
import { useTranslation } from "@/lib/i18n";
import { mockPortfolio } from "@/lib/mock/portfolio-data";

// ── Helpers ────────────────────────────────────────────────────────────────

function formatAmount(value: number): { integer: string; decimal: string } {
  const fixed = value.toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  // Format integer with dots as thousands separator (Spanish)
  const integer = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return { integer, decimal: decPart };
}

function AmountDisplay({
  value,
  integerClassName = "text-[28px] font-bold text-[#1a1a2e]",
  decimalClassName = "text-sm font-bold text-[#1a1a2e]",
}: {
  value: number;
  integerClassName?: string;
  decimalClassName?: string;
}) {
  const { integer, decimal } = formatAmount(value);
  return (
    <span className="inline-flex items-start whitespace-nowrap">
      <span className={`${integerClassName} leading-none`}>{integer}</span>
      <span className={`${decimalClassName} leading-none`}>
        ,{decimal} &euro;
      </span>
    </span>
  );
}

function ReturnBadge({ value }: { value: number }) {
  const positive = value >= 0;
  const color = positive ? "text-[#10B981]" : "text-[#EF4444]";
  return (
    <span className={`text-sm font-semibold ${color}`}>
      {positive ? "+" : ""}
      {value.toFixed(2).replace(".", ",")}%
    </span>
  );
}

// ── Component ──────────────────────────────────────────────────────────────

export function InicioPage() {
  const { t } = useTranslation();
  const p = mockPortfolio;

  return (
    <div className="space-y-6">
      {/* ── Title ─────────────────────────────────────────────────────── */}
      <h2 className="text-2xl font-bold text-[#1a1a2e]">
        {t("view.homeTitle")}
      </h2>

      {/* ── Posicion global card ──────────────────────────────────────── */}
      <div className="bg-white rounded-xl p-5 flex flex-col sm:flex-row gap-4">
        {/* Left: total value + progress bar */}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-[#6B7280] mb-1">
            {t("inicio.globalPosition")}
          </p>
          <div className="mb-3">
            <AmountDisplay value={p.totalValue} />
          </div>

          {/* Progress bar */}
          <div className="w-full h-[6px] rounded-full bg-gray-100 overflow-hidden flex">
            <div
              className="h-full rounded-l-full"
              style={{
                width: `${p.cashPercent}%`,
                backgroundColor: "#06B6D4",
              }}
            />
            <div
              className="h-full rounded-r-full"
              style={{
                width: `${p.investmentPercent}%`,
                backgroundColor: "#8B5CF6",
              }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-xs text-[#6B7280]">
              {p.cashPercent.toFixed(0)} %
            </span>
            <span className="text-xs text-[#6B7280]">
              {p.investmentPercent.toFixed(0)} %
            </span>
          </div>
        </div>

        {/* Right: breakdown */}
        <div className="flex flex-col justify-center gap-2 sm:pl-6 sm:border-l sm:border-gray-100">
          {/* Efectivo */}
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="inline-block w-2 h-2 rounded-full bg-[#06B6D4] flex-shrink-0" />
              <span className="text-xs text-[#6B7280]">
                {t("inicio.cash")}
              </span>
            </div>
            <AmountDisplay
              value={p.cash}
              integerClassName="text-base font-bold text-[#1a1a2e]"
              decimalClassName="text-xs font-bold text-[#1a1a2e]"
            />
          </div>
          {/* Ahorro e inversion */}
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="inline-block w-2 h-2 rounded-full bg-[#8B5CF6] flex-shrink-0" />
              <span className="text-xs text-[#6B7280]">
                {t("inicio.savingsInvestment")}
              </span>
            </div>
            <AmountDisplay
              value={p.investments}
              integerClassName="text-base font-bold text-[#1a1a2e]"
              decimalClassName="text-xs font-bold text-[#1a1a2e]"
            />
          </div>
        </div>
      </div>

      {/* ── Mi dia a dia ──────────────────────────────────────────────── */}
      <section>
        <div className="flex items-start justify-between mb-3">
          <div>
            <h4 className="text-lg font-bold text-[#1a1a2e]">
              {t("inicio.dayToDay")}
            </h4>
            <button className="text-sm font-semibold text-[#1a3bdf] hover:underline">
              {t("inicio.moreInfo")}
            </button>
          </div>
          <div className="text-right">
            <AmountDisplay
              value={p.cash}
              integerClassName="text-xl font-bold text-[#1a1a2e]"
              decimalClassName="text-xs font-bold text-[#1a1a2e]"
            />
            <p className="text-xs text-[#6B7280] mt-0.5">
              {t("inicio.totalBalance")}
            </p>
          </div>
        </div>

        {/* Account card */}
        <div className="bg-white rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-[#6B7280] flex-shrink-0">
            {p.account.initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-[#1a1a2e]">
              {t("inicio.myAccount")}
            </p>
            <p className="text-xs text-[#6B7280]">{t("inicio.balance")}</p>
          </div>
          <AmountDisplay
            value={p.account.balance}
            integerClassName="text-sm font-bold text-[#1a1a2e]"
            decimalClassName="text-xs font-bold text-[#1a1a2e]"
          />
        </div>
      </section>

      {/* ── Mi ahorro e inversion ─────────────────────────────────────── */}
      <section>
        <div className="flex items-start justify-between mb-3">
          <div>
            <h4 className="text-lg font-bold text-[#1a1a2e]">
              {t("inicio.mySavingsInvestment")}
            </h4>
            <button className="text-sm font-semibold text-[#1a3bdf] hover:underline">
              {t("inicio.moreInfo")}
            </button>
          </div>
          <div className="text-right">
            <AmountDisplay
              value={p.investments}
              integerClassName="text-xl font-bold text-[#1a1a2e]"
              decimalClassName="text-xs font-bold text-[#1a1a2e]"
            />
            <p className="text-xs text-[#6B7280] mt-0.5">
              {t("inicio.marketValue")}
            </p>
          </div>
        </div>

        {/* Holdings cards */}
        <div className="space-y-3">
          {p.holdings.map((h) => (
            <div
              key={h.isin}
              className="bg-white rounded-xl p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <button className="text-sm font-semibold text-[#1a3bdf] hover:underline text-left truncate max-w-full block">
                    {h.name}
                  </button>
                  <p className="text-xs text-[#6B7280] mt-0.5">{h.isin}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <AmountDisplay
                    value={h.currentValue}
                    integerClassName="text-sm font-bold text-[#1a1a2e]"
                    decimalClassName="text-xs font-bold text-[#1a1a2e]"
                  />
                  <div className="flex items-center justify-end gap-2 mt-0.5">
                    <ReturnBadge value={h.returnTotal} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
