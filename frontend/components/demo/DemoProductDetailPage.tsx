"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/lib/i18n";
import { ProductTabs } from "@/components/product/ProductTabs";
import { ProductHeader } from "@/components/product/ProductHeader";
import { ProductSidebar } from "@/components/product/ProductSidebar";
import { getDemoProductDetail } from "@/data/mock/ai-etf-demo";

interface DemoProductDetailPageProps {
  fundId: string;
}

function DemoBreadcrumb({ fundName }: { fundName: string }) {
  const { t } = useTranslation();
  return (
    <nav className="flex items-center gap-1.5 text-sm mb-4 flex-wrap">
      <Link href="/demo" className="text-[#1a3bdf] hover:underline">
        {t("product.breadcrumbProducts")}
      </Link>
      <span className="text-gray-400">·</span>
      <Link href="/demo/search" className="text-[#1a3bdf] hover:underline">
        {t("product.breadcrumbSearch")}
      </Link>
      <span className="text-gray-400">·</span>
      <span className="text-gray-500">{fundName}</span>
    </nav>
  );
}

export function DemoProductDetailPage({ fundId }: DemoProductDetailPageProps) {
  const router = useRouter();
  const data = getDemoProductDetail(fundId);

  return (
    <div className="bg-background-content animate-in fade-in duration-200">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-4 md:py-6">
        <DemoBreadcrumb fundName={data.instrument.name} />
        <div className="flex gap-8">
          <div className="flex-1 min-w-0 space-y-8">
            <ProductHeader
              instrument={data.instrument}
              instrumentId={data.instrument.id}
              onBuyClick={() => router.push(`/demo/product/${fundId}/purchase`)}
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
    </div>
  );
}
