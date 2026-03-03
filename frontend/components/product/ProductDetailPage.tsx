"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useProductDetail } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ProductTabs } from "./ProductTabs";
import { ProductHeader } from "./ProductHeader";
import { ProductSidebar } from "./ProductSidebar";
import { ProductDetailSkeleton, ProductDetailError } from "./ProductDetailShared";

interface ProductDetailPageProps {
  fundId: string;
}

export function ProductDetailPage({ fundId }: ProductDetailPageProps) {
  const router = useRouter();
  const { data, isLoading, error } = useProductDetail(fundId);
  const { t } = useTranslation();

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <div className="bg-background-content animate-in fade-in duration-200">
      {isLoading && <ProductDetailSkeleton />}
      {error && <ProductDetailError error={error} />}
      {data && (
        <div className="max-w-6xl mx-auto px-6 py-6 flex gap-8">
          <div className="flex-1 min-w-0 space-y-8">
            <button
              onClick={handleBack}
              className={cn(
                "inline-flex items-center gap-1.5 text-sm text-text-muted",
                "hover:text-text-secondary transition-colors"
              )}
              aria-label={t("product.backToSearch")}
            >
              <ArrowLeft className="h-4 w-4" />
              {t("product.backToSearch")}
            </button>

            <ProductHeader
              instrument={data.instrument}
              onBuyClick={() => router.push(`/product/${fundId}/purchase`)}
            />
            <ProductTabs data={data} />
          </div>

          <aside className="hidden lg:block w-[320px] shrink-0">
            <div className="sticky top-6 space-y-6">
              <ProductSidebar
                instrument={data.instrument}
                description={data.instrument.description}
              />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
