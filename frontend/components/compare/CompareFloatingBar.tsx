"use client";

import { useRouter } from "next/navigation";
import { X, GitCompare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useGetFundsByIds } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export function CompareFloatingBar() {
  const { t } = useTranslation();
  const router = useRouter();
  const comparisonIds = useSearchStore((s) => s.comparisonIds);
  const removeFromComparison = useSearchStore((s) => s.removeFromComparison);
  const clearComparison = useSearchStore((s) => s.clearComparison);
  const { funds } = useGetFundsByIds(comparisonIds);

  if (comparisonIds.length === 0) return null;

  const handleCompare = () => {
    router.push(`/comparar?ids=${comparisonIds.join(",")}`);
  };

  return (
    <div
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50",
        "bg-white/95 backdrop-blur-sm border-t border-gray-200 shadow-lg",
        "animate-in slide-in-from-bottom-4 duration-300"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
        {/* Fund chips */}
        <div className="flex items-center gap-2 flex-1 min-w-0 overflow-x-auto">
          <GitCompare className="h-4 w-4 text-primary shrink-0" />
          {comparisonIds.map((id) => {
            const fund = funds.find((f) => f.id === id);
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1.5 bg-gray-100 text-sm text-gray-800 px-3 py-1.5 rounded-full shrink-0 max-w-[200px]"
              >
                <span className="truncate">{fund?.name || `#${id.slice(0, 6)}`}</span>
                <button
                  onClick={() => removeFromComparison(id)}
                  className="hover:text-red-500 transition-colors"
                  aria-label={t("compare.removeFund")}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            );
          })}
          {comparisonIds.length < 3 && (
            <span className="text-sm text-gray-400 shrink-0">
              {t("compare.addFund")}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={clearComparison}
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            {t("compare.clearAll")}
          </button>
          <Button
            size="sm"
            className="bg-primary text-white hover:bg-primary/90 gap-1.5"
            onClick={handleCompare}
            disabled={comparisonIds.length < 1}
          >
            {t("compare.compareFunds").replace("{n}", String(comparisonIds.length))}
          </Button>
        </div>
      </div>
    </div>
  );
}
