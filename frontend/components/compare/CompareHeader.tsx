"use client";

import React from "react";
import { X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import type { InstrumentInfo } from "@/types/product";

interface CompareHeaderProps {
  instruments: (InstrumentInfo | null | undefined)[];
  onRemove: (id: string) => void;
  onAddClick: () => void;
  headerRef: React.Ref<HTMLElement>;
}

export function CompareHeader({ instruments, onRemove, onAddClick, headerRef }: CompareHeaderProps) {
  const { t } = useTranslation();

  return (
    <header ref={headerRef} className="pt-4 pb-6">
      <h1 className="text-2xl font-bold text-gray-900 text-center mb-5">
        {t("compare.title")}
      </h1>

      <div
        className="grid gap-3 md:gap-6"
        style={{ gridTemplateColumns: `repeat(${instruments.filter(Boolean).length + (instruments.length < 3 ? 1 : 0)}, 1fr)` }}
      >
        {instruments.map((inst, idx) => {
          if (!inst) return null;
          return (
            <div
              key={inst.id}
              className="flex flex-col items-center text-center bg-white rounded-xl border border-gray-100 p-3 md:p-4 relative group"
            >
              <button
                onClick={() => onRemove(inst.id)}
                className="absolute top-2 right-2 p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                aria-label={t("compare.removeFund")}
              >
                <X className="h-4 w-4" />
              </button>
              <InstrumentLogo
                ticker={inst.ticker}
                managementCompany={inst.managementCompanyName}
                isin={inst.isin}
                name={inst.name}
                size="lg"
                className="mb-3"
              />
              <p className="text-sm font-semibold text-gray-900 line-clamp-2 mb-1">
                {inst.name}
              </p>
              <p className="text-xs text-gray-500">{inst.managementCompanyName}</p>
            </div>
          );
        })}

        {/* Empty slot */}
        {instruments.length < 3 && (
          <button
            onClick={onAddClick}
            className={cn(
              "flex flex-col items-center justify-center text-center",
              "rounded-xl border-2 border-dashed border-gray-200 p-4",
              "hover:border-primary/40 hover:bg-primary/5 transition-all cursor-pointer",
              "min-h-[140px]"
            )}
          >
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
              <Plus className="h-5 w-5 text-gray-400" />
            </div>
            <span className="text-sm text-gray-400">{t("compare.addFund")}</span>
          </button>
        )}
      </div>
    </header>
  );
}
