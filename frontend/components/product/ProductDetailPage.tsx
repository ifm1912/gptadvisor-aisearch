"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useProductDetail } from "@/lib/hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ProductTabs } from "./ProductTabs";
import { ProductHeader } from "./ProductHeader";
import { ProductSidebar } from "./ProductSidebar";

interface ProductDetailPageProps {
  fundId: string;
}

function ProductDetailSkeleton() {
  return (
    <div>
      <div className="max-w-6xl mx-auto px-6 py-6 flex gap-8">
        <div className="flex-1 min-w-0 space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-full max-w-md" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-16" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-x-4 gap-y-3 border-t border-b py-4">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="space-y-1">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-24" />
              </div>
            ))}
          </div>
          <div className="flex gap-4 border-b">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-24" />
            ))}
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
        <div className="hidden lg:block w-[320px] shrink-0 space-y-6">
          <div className="space-y-3 p-4 border rounded-xl">
            <Skeleton className="h-5 w-24 mb-2" />
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex justify-between">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductDetailError({ error }: { error: Error | null }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-12 text-center h-full">
      <div className="text-red-500 mb-4">
        <svg
          className="h-12 w-12 mx-auto"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-text-primary mb-2">
        Error loading fund details
      </h3>
      <p className="text-sm text-text-secondary">
        {error?.message || "An unexpected error occurred"}
      </p>
    </div>
  );
}

export function ProductDetailPage({ fundId }: ProductDetailPageProps) {
  const router = useRouter();
  const { data, isLoading, error } = useProductDetail(fundId);

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  };

  return (
    <div className="bg-white animate-in fade-in duration-200">
      {isLoading && <ProductDetailSkeleton />}
      {error && <ProductDetailError error={error} />}
      {data && (
        <div>
          <div className="max-w-6xl mx-auto px-6 py-6 flex gap-8">
            <div className="flex-1 min-w-0 space-y-8">
              <button
                onClick={handleBack}
                className={cn(
                  "inline-flex items-center gap-1.5 text-sm text-text-muted",
                  "hover:text-text-secondary transition-colors"
                )}
                aria-label="Volver a la búsqueda"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver a búsqueda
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
        </div>
      )}
    </div>
  );
}
