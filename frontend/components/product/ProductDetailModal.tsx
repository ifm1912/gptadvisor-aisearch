"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useProductDetail } from "@/lib/hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductTabs } from "./ProductTabs";
import { ProductHeader } from "./ProductHeader";
import { ProductSearchBar } from "./ProductSearchBar";
import { ProductSidebar } from "./ProductSidebar";
import { ProductAIChatInput } from "./ProductAIChatInput";

interface ProductDetailModalProps {
  fundId: string | null;
  onClose: () => void;
}

function ProductDetailSkeleton() {
  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-6 py-6 flex gap-8">
          {/* Main column skeleton */}
          <div className="flex-1 min-w-0 space-y-6">
            {/* Header Skeleton */}
            <div className="space-y-3">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-5 w-full max-w-md" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-16" />
              </div>
            </div>
            {/* Metrics Skeleton */}
            <div className="grid grid-cols-3 gap-x-4 gap-y-3 border-t border-b py-4">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="space-y-1">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-24" />
                </div>
              ))}
            </div>
            {/* Tabs Skeleton */}
            <div className="flex gap-4 border-b">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-24" />
              ))}
            </div>
            {/* Content Skeleton */}
            <Skeleton className="h-96 w-full" />
          </div>
          {/* Right sidebar skeleton */}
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
      {/* Bottom Bar Skeleton */}
      <div className="border-t px-6 py-3">
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
    </>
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

export function ProductDetailModal({
  fundId,
  onClose,
}: ProductDetailModalProps) {
  const router = useRouter();
  const { data, isLoading, error } = useProductDetail(fundId);

  const isOpen = !!fundId;

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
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
      <div
        className="h-full"
      >
        <div className="p-2 h-full">
          <div className="bg-white rounded-3xl shadow-card border overflow-hidden flex flex-col h-full">
            {/* Sticky top bar: back, search, close */}
            <div className="sticky top-0 z-20 border-b px-4 sm:px-6 py-3 flex items-center gap-2 sm:gap-4 bg-white">
              <button
                onClick={onClose}
                className={cn(
                  "flex items-center justify-center h-9 w-9 rounded-lg shrink-0",
                  "text-text-secondary hover:text-text-primary hover:bg-gray-100",
                  "transition-colors"
                )}
                aria-label="Volver"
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
                aria-label="Cerrar"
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
                <div className="border-t px-6 py-3 bg-white">
                  <ProductAIChatInput fundName={data.instrument.name} />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
