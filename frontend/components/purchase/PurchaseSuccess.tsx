"use client";

import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";

interface PurchaseSuccessProps {
  fundId: string;
  operationRef: string;
  productName: string;
}

export function PurchaseSuccess({ fundId, operationRef, productName }: PurchaseSuccessProps) {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center animate-in fade-in zoom-in-95 duration-500">
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-green-100 rounded-full animate-ping opacity-25" />
        <CheckCircle2 className="h-20 w-20 text-green-500 relative" />
      </div>

      <h2 className="text-2xl font-bold text-text-primary mb-2">
        {t("purchase.successTitle")}
      </h2>
      <p className="text-text-secondary mb-6 max-w-md">
        {t("purchase.successMessage").replace("{name}", productName)}
      </p>

      <div className="bg-background-sidebar rounded-xl px-6 py-4 mb-8">
        <p className="text-xs text-text-muted uppercase tracking-wide mb-1">
          {t("purchase.reference")}
        </p>
        <p className="text-lg font-mono font-semibold text-text-primary">
          {operationRef}
        </p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 mb-8 max-w-sm">
        {t("purchase.demoReminder")}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          variant="outline"
          onClick={() => router.push(`/product/${fundId}`)}
        >
          {t("purchase.backToProduct")}
        </Button>
        <Button onClick={() => router.push("/")}>
          {t("purchase.goToSearch")}
        </Button>
      </div>
    </div>
  );
}
