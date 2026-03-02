"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { InstrumentInfo } from "@/types/product";
import type { AccountInfo, AmountMode, OrderType, PurchaseFormState } from "@/types/purchase";
import { estimateCommission, getEstimatedDate } from "../purchase-config";
import { useTranslation } from "@/lib/i18n";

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
  const { t } = useTranslation();
  const currency = instrument.currency ?? "EUR";
  const amount = parseFloat(formState.amount) || 0;
  const commission = estimateCommission(instrument.productType, amount);
  const estimatedDate = getEstimatedDate(instrument.productType);
  const sharesLabel = isETF ? t("purchase.shares") : t("purchase.stocks");
  const nav = instrument.nav ?? 0;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  const formatPrice = (value: number) =>
    new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(value);

  return (
    <div className="space-y-6">
      <div className="border rounded-xl p-5 space-y-4">
        <Label className="text-sm font-semibold text-text-primary uppercase tracking-wide block">
          {t("purchase.howToBuy")}
        </Label>
        <RadioGroup
          value={formState.amountMode}
          onValueChange={(val) => onFormChange({ amountMode: val as AmountMode, amount: "" })}
          className="flex gap-6"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="amount" id="mode-amount" />
            <Label htmlFor="mode-amount" className="text-sm cursor-pointer">
              {t("purchase.byAmount").replace("{currency}", currency)}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="shares" id="mode-shares" />
            <Label htmlFor="mode-shares" className="text-sm cursor-pointer">
              {t("purchase.byShares").replace("{label}", sharesLabel)}
            </Label>
          </div>
        </RadioGroup>
      </div>

      <div className="border rounded-xl p-5">
        <Label className="text-sm font-semibold text-text-primary uppercase tracking-wide mb-4 block">
          {formState.amountMode === "amount"
            ? t("purchase.amountToInvest")
            : t("purchase.numberOfShares").replace("{label}", sharesLabel)}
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
            {t("purchase.maxBalance").replace("{amount}", formatCurrency(account.availableBalance))}
          </p>
        )}
      </div>

      <div className="border rounded-xl p-5 space-y-4">
        <Label className="text-sm font-semibold text-text-primary uppercase tracking-wide block">
          {t("purchase.orderType")}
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
              {t("purchase.marketOrder")}
              <span className="text-text-muted ml-1">{t("purchase.marketOrderDesc")}</span>
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="limit" id="order-limit" />
            <Label htmlFor="order-limit" className="text-sm cursor-pointer">
              {t("purchase.limitOrder")}
              <span className="text-text-muted ml-1">{t("purchase.limitOrderDesc")}</span>
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="stop" id="order-stop" />
            <Label htmlFor="order-stop" className="text-sm cursor-pointer">
              {t("purchase.stopOrder")}
              <span className="text-text-muted ml-1">{t("purchase.stopOrderDesc")}</span>
            </Label>
          </div>
        </RadioGroup>

        {formState.orderType !== "market" && (
          <div className="pt-2">
            <Label className="text-sm text-text-secondary mb-2 block">
              {t("purchase.priceLabel")
                .replace("{type}", formState.orderType === "limit" ? "límite" : "de activación")
                .replace("{currency}", currency)}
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

      <div className="border rounded-xl p-5 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">{t("purchase.simulatedPrice")}</span>
          <span className="text-text-primary font-medium">
            {nav > 0 ? formatPrice(nav) : "N/A"}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">{t("purchase.estimatedFee")}</span>
          <span className="text-text-primary font-medium">
            {amount > 0 ? formatCurrency(commission) : "-"}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">{t("purchase.settlementDate")}</span>
          <span className="text-text-primary font-medium">{estimatedDate}</span>
        </div>
      </div>
    </div>
  );
}
