"use client";

import { useProductDetail, useIsMobile } from "@/lib/hooks";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { ProductTabs } from "./ProductTabs";
import { ProductHeader } from "./ProductHeader";

interface ProductDetailModalProps {
  fundId: string | null;
  onClose: () => void;
}

function ProductDetailSkeleton() {
  return (
    <div className="space-y-4 p-6">
      {/* Header skeleton */}
      <div className="space-y-3">
        <Skeleton className="h-8 w-3/4" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-32" />
        </div>
      </div>

      {/* Metrics skeleton */}
      <div className="grid grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-6 w-20" />
          </div>
        ))}
      </div>

      {/* Chart skeleton */}
      <Skeleton className="h-64 w-full" />

      {/* Tabs skeleton */}
      <div className="flex gap-2">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-24" />
        ))}
      </div>

      {/* Content skeleton */}
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    </div>
  );
}

function ProductDetailError({ error }: { error: Error | null }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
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

export function ProductDetailModal({ fundId, onClose }: ProductDetailModalProps) {
  const isMobile = useIsMobile();
  const { data, isLoading, error } = useProductDetail(fundId);

  const isOpen = !!fundId;

  // Mobile: use Drawer
  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader className="border-b border-border-light">
            <DrawerTitle className="text-left">
              {data?.instrument.name || "Fund Details"}
            </DrawerTitle>
          </DrawerHeader>
          <ScrollArea className="flex-1 overflow-auto">
            {isLoading && <ProductDetailSkeleton />}
            {error && <ProductDetailError error={error} />}
            {data && (
              <div className="p-4 space-y-4">
                <ProductHeader instrument={data.instrument} />
                <ProductTabs data={data} />
              </div>
            )}
          </ScrollArea>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: use Dialog
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span className="truncate">{data?.instrument.name || "Fund Details"}</span>
            {data?.instrument.isin && (
              <Badge variant="secondary" className="text-xs font-mono">
                {data.instrument.isin}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="flex-1 overflow-auto">
          {isLoading && <ProductDetailSkeleton />}
          {error && <ProductDetailError error={error} />}
          {data && (
            <div className="p-6 space-y-6">
              <ProductHeader instrument={data.instrument} />
              <ProductTabs data={data} />
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
