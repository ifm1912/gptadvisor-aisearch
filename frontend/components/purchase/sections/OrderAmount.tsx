"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { InstrumentInfo } from "@/types/product";
import type { AccountInfo, AmountMode, OrderType, PurchaseFormState } from "@/types/purchase";
import { estimateCommission, getEstimatedDate } from "../purchase-config";

interface OrderAmountProps {
  instrument: InstrumentInfo;
  account: AccountInfo;
  formState: PurchaseFormState;
  onFormChange: (updates: Partial<PurchaseFormState>) => void;
  isETF?: boolean;
}

export function OrderAmount({
  instrument,
  account,
  formState,
  onFormChange,
  isETF = false,
}: OrderAmountProps) {
  const currency = instrument.currency ?? "EUR";
  const amount = parseFloat(formState.amount) || 0;
  const commission = estimateCommission(instrument.productType, amount);
  const estimatedDate = getEstimatedDate(instrument.productType);
  const sharesLabel = isETF ? "participaciones" : "acciones";

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  // Simulated live price for ETF/EQ
  const currentPrice = instrument.nav ?? 0;

  return (
    <div className="space-y-6">
      {/* Amount Mode Selection */}
      <div className="border rounded-xl p-5 space-y-4">
        <Label className="text-sm font-semibold text-text-primary uppercase tracking-wide block">
          ¿Cómo deseas comprar?
        </Label>
        <RadioGroup
          value={formState.amountMode}
          onValueChange={(val) => onFormChange({ amountMode: val as AmountMode, amount: "" })}
          className="flex gap-6"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="amount" id="mode-amount" />
            <Label htmlFor="mode-amount" className="text-sm cursor-pointer">
              Por importe ({currency})
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="shares" id="mode-shares" />
            <Label htmlFor="mode-shares" className="text-sm cursor-pointer">
              Por {sharesLabel}
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Amount Input */}
      <div className="border rounded-xl p-5">
        <Label className="text-sm font-semibold text-text-primary uppercase tracking-wide mb-4 block">
          {formState.amountMode === "amount"
            ? `Importe a invertir`
            : `Número de ${sharesLabel}`}
        </Label>
        <div className="relative">
          <input
            type="text"
            inputMode="decimal"
            placeholder={formState.amountMode === "amount" ? "0,00" : "0"}
            value={formState.amount}
            onChange={(e) => {
              const val = e.target.value.replace(/[^0-9.,]/g, "");
              onFormChange({ amount: val });
            }}
            className="w-full text-3xl font-bold text-right text-text-primary bg-white border border-gray-300 rounded-xl px-4 py-4 pr-16 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xl font-semibold text-text-secondary">
            {formState.amountMode === "amount" ? currency : "uds."}
          </span>
        </div>
        {formState.amountMode === "amount" && (
          <p className="text-sm text-text-secondary text-right mt-2">
            Máximo {formatCurrency(account.availableBalance)}
          </p>
        )}
      </div>

      {/* Order Type */}
      <div className="border rounded-xl p-5 space-y-4">
        <Label className="text-sm font-semibold text-text-primary uppercase tracking-wide block">
          Tipo de orden
        </Label>
        <RadioGroup
          value={formState.orderType}
          onValueChange={(val) =>
            onFormChange({ orderType: val as OrderType, limitPrice: "" })
          }
          className="grid gap-3"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="market" id="order-market" />
            <Label htmlFor="order-market" className="text-sm cursor-pointer">
              A mercado
              <span className="text-text-muted ml-1">(se ejecuta al mejor precio disponible)</span>
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="limit" id="order-limit" />
            <Label htmlFor="order-limit" className="text-sm cursor-pointer">
              Limitada
              <span className="text-text-muted ml-1">(se ejecuta al precio indicado o mejor)</span>
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="stop" id="order-stop" />
            <Label htmlFor="order-stop" className="text-sm cursor-pointer">
              Stop
              <span className="text-text-muted ml-1">(se lanza al alcanzar el precio indicado)</span>
            </Label>
          </div>
        </RadioGroup>

        {/* Limit Price Input (conditional) */}
        {(formState.orderType === "limit" || formState.orderType === "stop") && (
          <div className="pt-2">
            <Label className="text-sm text-text-secondary mb-2 block">
              Precio {formState.orderType === "limit" ? "límite" : "de activación"} ({currency})
            </Label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={formState.limitPrice}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9.,]/g, "");
                onFormChange({ limitPrice: val });
              }}
              className="w-full text-lg font-semibold text-right text-text-primary bg-white border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
            />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="border rounded-xl p-5 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">Precio actual (simulado)</span>
          <span className="text-text-primary font-medium">
            {currentPrice > 0
              ? new Intl.NumberFormat("es-ES", {
                  style: "currency",
                  currency,
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 4,
                }).format(currentPrice)
              : "N/A"}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">Comisión estimada</span>
          <span className="text-text-primary font-medium">
            {amount > 0 ? formatCurrency(commission) : "-"}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">Fecha estimada de liquidación</span>
          <span className="text-text-primary font-medium">{estimatedDate}</span>
        </div>
      </div>
    </div>
  );
}
