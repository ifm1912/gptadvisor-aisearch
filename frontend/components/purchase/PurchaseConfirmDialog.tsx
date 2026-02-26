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

interface PurchaseConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: PurchaseSummary | null;
  onConfirm: () => void;
  isProcessing: boolean;
}

const FREQUENCY_LABELS: Record<string, string> = {
  monthly: "Mensual",
  quarterly: "Trimestral",
  semiannual: "Semestral",
  annual: "Anual",
};

const ORDER_TYPE_LABELS: Record<string, string> = {
  market: "A mercado",
  limit: "Limitada",
  stop: "Stop",
};

export function PurchaseConfirmDialog({
  open,
  onOpenChange,
  summary,
  onConfirm,
  isProcessing,
}: PurchaseConfirmDialogProps) {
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
          <DialogTitle>Confirmar operación</DialogTitle>
          <DialogDescription>
            Revisa los datos de tu operación antes de confirmar.
          </DialogDescription>
        </DialogHeader>

        <div className="border rounded-xl p-4 space-y-3 my-2">
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">Producto</span>
            <span className="text-text-primary font-medium text-right max-w-[60%] truncate">
              {summary.productName}
            </span>
          </div>
          {summary.isin && (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">ISIN</span>
              <span className="text-text-primary font-medium">{summary.isin}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">
              {summary.amountMode === "shares" ? "Cantidad" : "Importe"}
            </span>
            <span className="text-text-primary font-bold text-lg">
              {summary.amountMode === "shares"
                ? `${summary.amount} uds.`
                : formatCurrency(summary.amount)}
            </span>
          </div>
          {summary.orderType && (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Tipo de orden</span>
              <span className="text-text-primary font-medium">
                {ORDER_TYPE_LABELS[summary.orderType] ?? summary.orderType}
              </span>
            </div>
          )}
          {summary.limitPrice != null && summary.limitPrice > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Precio límite</span>
              <span className="text-text-primary font-medium">
                {formatCurrency(summary.limitPrice)}
              </span>
            </div>
          )}
          {summary.periodicSubscription && summary.frequency && (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Periodicidad</span>
              <span className="text-text-primary font-medium">
                {FREQUENCY_LABELS[summary.frequency] ?? summary.frequency}
              </span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">Comisión estimada</span>
            <span className="text-text-primary font-medium">
              {formatCurrency(summary.estimatedCommission)}
            </span>
          </div>
          <div className="flex justify-between text-sm border-t pt-3">
            <span className="text-text-secondary">Cuenta de cargo</span>
            <span className="text-text-primary font-medium">{summary.accountNumber}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">Titular</span>
            <span className="text-text-primary font-medium">{summary.holder}</span>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
          Esta es una operación de demostración. No se ejecutará ninguna orden real ni se
          realizará ningún cargo en tu cuenta.
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            Cancelar
          </Button>
          <Button onClick={onConfirm} disabled={isProcessing}>
            {isProcessing ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Procesando...
              </span>
            ) : (
              "Confirmar operación"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
