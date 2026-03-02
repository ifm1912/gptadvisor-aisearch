"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { PurchaseSummary } from "@/types/purchase";
import { useTranslation } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";

interface PurchaseConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: PurchaseSummary | null;
  onConfirm: () => void;
  isProcessing: boolean;
}

const FREQUENCY_KEYS: Record<string, TranslationKey> = {
  monthly: "purchase.monthly",
  quarterly: "purchase.quarterly",
  semiannual: "purchase.semiAnnual",
  annual: "purchase.annual",
};

const ORDER_TYPE_KEYS: Record<string, TranslationKey> = {
  market: "purchase.marketOrder",
  limit: "purchase.limitOrder",
  stop: "purchase.stopOrder",
};

export function PurchaseConfirmDialog({
  open,
  onOpenChange,
  summary,
  onConfirm,
  isProcessing,
}: PurchaseConfirmDialogProps) {
  const { t } = useTranslation();

  if (!summary) return null;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: summary.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("purchase.confirmTitle")}</DialogTitle>
          <DialogDescription>
            {t("purchase.confirmDesc")}
          </DialogDescription>
        </DialogHeader>

        <div className="border rounded-xl p-4 space-y-3 my-2">
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">{t("purchase.product")}</span>
            <span className="text-text-primary font-medium text-right max-w-[60%] truncate">
              {summary.productName}
            </span>
          </div>
          {summary.isin && (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">{t("purchase.isin")}</span>
              <span className="text-text-primary font-medium">{summary.isin}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">
              {summary.amountMode === "shares" ? t("purchase.quantity") : t("purchase.amount")}
            </span>
            <span className="text-text-primary font-bold text-lg">
              {summary.amountMode === "shares"
                ? `${summary.amount} uds.`
                : formatCurrency(summary.amount)}
            </span>
          </div>
          {summary.orderType && (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">{t("purchase.orderType")}</span>
              <span className="text-text-primary font-medium">
                {ORDER_TYPE_KEYS[summary.orderType]
                  ? t(ORDER_TYPE_KEYS[summary.orderType])
                  : summary.orderType}
              </span>
            </div>
          )}
          {summary.limitPrice != null && summary.limitPrice > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">{t("purchase.limitPrice")}</span>
              <span className="text-text-primary font-medium">
                {formatCurrency(summary.limitPrice)}
              </span>
            </div>
          )}
          {summary.periodicSubscription && summary.frequency && (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">{t("purchase.periodicity")}</span>
              <span className="text-text-primary font-medium">
                {FREQUENCY_KEYS[summary.frequency]
                  ? t(FREQUENCY_KEYS[summary.frequency])
                  : summary.frequency}
              </span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">{t("purchase.estimatedFee")}</span>
            <span className="text-text-primary font-medium">
              {formatCurrency(summary.estimatedCommission)}
            </span>
          </div>
          <div className="flex justify-between text-sm border-t pt-3">
            <span className="text-text-secondary">{t("purchase.debitAccount")}</span>
            <span className="text-text-primary font-medium">{summary.accountNumber}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">{t("purchase.holder").replace("{n}", "1")}</span>
            <span className="text-text-primary font-medium">{summary.holder}</span>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
          {t("purchase.demoWarning")}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            {t("filters.cancel")}
          </Button>
          <Button onClick={onConfirm} disabled={isProcessing}>
            {isProcessing ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {t("action.processing")}
              </span>
            ) : (
              t("purchase.confirmOperation")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
