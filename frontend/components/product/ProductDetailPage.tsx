"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProductDetail } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { ProductTabs } from "./ProductTabs";
import { ProductHeader } from "./ProductHeader";
import { ProductSidebar } from "./ProductSidebar";
import { ProductDetailSkeleton, ProductDetailError } from "./ProductDetailShared";

interface ProductDetailPageProps {
  fundId: string;
}

function Breadcrumb({ fundName }: { fundName: string }) {
  const { t } = useTranslation();
  return (
    <nav className="flex items-center gap-1.5 text-sm mb-4 flex-wrap">
      <Link
        href="/explorar"
        className="text-[#1a3bdf] hover:underline"
      >
        {t("product.breadcrumbProducts")}
      </Link>
      <span className="text-gray-400">·</span>
      <Link
        href="/explorar/fondos"
        className="text-[#1a3bdf] hover:underline"
      >
        {t("product.breadcrumbSearch")}
      </Link>
      <span className="text-gray-400">·</span>
      <span className="text-gray-500">{fundName}</span>
    </nav>
  );
}

export function ProductDetailPage({ fundId }: ProductDetailPageProps) {
  const router = useRouter();
  const { data, isLoading, error } = useProductDetail(fundId);

  return (
    <div className="bg-background-content animate-in fade-in duration-200">
      {isLoading && <ProductDetailSkeleton />}
      {error && <ProductDetailError error={error} />}
      {data && (
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-4 md:py-6">
          <Breadcrumb fundName={data.instrument.name} />
          <div className="flex gap-8">
            <div className="flex-1 min-w-0 space-y-8">
              <ProductHeader
                instrument={data.instrument}
                instrumentId={data.instrument.id}
                onBuyClick={() => router.push(`/product/${fundId}/purchase`)}
              />
              <ProductTabs data={data} />
            </div>

            <aside className="hidden lg:block w-[340px] shrink-0">
              <div className="sticky top-6 space-y-6">
                <ProductSidebar
                  instrument={data.instrument}
                  description={data.instrument.description}
                  performance={data.performance}
                />
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
