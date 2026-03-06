"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useProductDetail } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { ArrowLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductTabs } from "./ProductTabs";
import { ProductHeader } from "./ProductHeader";
import { ProductSearchBar } from "./ProductSearchBar";
import { ProductSidebar } from "./ProductSidebar";
import { ProductAIChatInput } from "./ProductAIChatInput";
import { ProductDetailSkeleton, ProductDetailError } from "./ProductDetailShared";

interface ProductDetailModalProps {
  fundId: string | null;
  onClose: () => void;
}

export function ProductDetailModal({
  fundId,
  onClose,
}: ProductDetailModalProps) {
  const router = useRouter();
  const { data, isLoading, error } = useProductDetail(fundId);
  const { t } = useTranslation();

  const isOpen = !!fundId;

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // Handle Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed top-14 bottom-0 left-0 right-0 z-20 animate-in fade-in duration-200"
      aria-modal="true"
      role="dialog"
    >
      <div className="p-2 h-full">
          <div className="bg-background-content rounded-3xl shadow-card border overflow-hidden flex flex-col h-full">
            {/* Sticky top bar: back, search, close */}
            <div className="sticky top-0 z-20 border-b px-4 sm:px-6 py-3 flex items-center gap-2 sm:gap-4 bg-background-content">
              <button
                onClick={onClose}
                className={cn(
                  "flex items-center justify-center h-9 w-9 rounded-lg shrink-0",
                  "text-text-secondary hover:text-text-primary hover:bg-gray-100",
                  "transition-colors"
                )}
                aria-label={t("action.back")}
              >
                <ArrowLeft className="h-5 w-5" />
              </button>

              <div className="flex-1 flex justify-center px-4">
                <ProductSearchBar className="max-w-[550px] w-full" />
              </div>

              <button
                onClick={onClose}
                className={cn(
                  "flex items-center justify-center h-9 w-9 rounded-lg shrink-0",
                  "text-text-secondary hover:text-text-primary hover:bg-gray-100",
                  "transition-colors"
                )}
                aria-label={t("action.close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Main content area */}
            {isLoading && <ProductDetailSkeleton />}
            {error && <ProductDetailError error={error} />}
            {data && (
              <>
                {/* Scrollable two-column content */}
                <div className="flex-1 overflow-y-auto">
                  <div className="max-w-6xl mx-auto px-6 py-6 flex gap-8">
                    {/* Main column */}
                    <div className="flex-1 min-w-0 space-y-8">
                      <ProductHeader
                        instrument={data.instrument}
                        instrumentId={data.instrument.id}
                        onBuyClick={() => {
                          onClose();
                          router.push(`/product/${fundId}/purchase`);
                        }}
                      />
                      <ProductTabs data={data} />
                    </div>

                    {/* Right sidebar (sticky) */}
                    <aside className="hidden lg:block w-[320px] shrink-0">
                      <div className="sticky top-6 space-y-6">
                        <ProductSidebar
                          instrument={data.instrument}
                          description={data.instrument.description}
                        />
                      </div>
                    </aside>
                  </div>
                </div>

                {/* Sticky AI chat input at bottom */}
                <div className="border-t px-6 py-3 bg-background-content">
                  <ProductAIChatInput fundName={data.instrument.name} />
                </div>
              </>
            )}
          </div>
        </div>
    </div>
  );
}
