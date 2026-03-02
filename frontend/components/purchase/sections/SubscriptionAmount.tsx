"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { InstrumentInfo } from "@/types/product";
import type { AccountInfo, PurchaseFormState, PurchaseFrequency } from "@/types/purchase";
import { estimateCommission, getEstimatedDate } from "../purchase-config";
import { useTranslation } from "@/lib/i18n";

interface SubscriptionAmountProps {
  instrument: InstrumentInfo;
  account: AccountInfo;
  formState: PurchaseFormState;
  onFormChange: (updates: Partial<PurchaseFormState>) => void;
}

export function SubscriptionAmount({
  instrument,
  account,
  formState,
  onFormChange,
}: SubscriptionAmountProps) {
  const { t } = useTranslation();
  const currency = instrument.currency ?? "EUR";
  const amount = parseFloat(formState.amount) || 0;
  const commission = estimateCommission(instrument.productType, amount);
  const estimatedDate = getEstimatedDate(instrument.productType);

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
      <div className="border rounded-xl p-5">
        <Label className="text-sm font-semibold text-text-primary uppercase tracking-wide mb-4 block">
          {t("purchase.subscriptionAmount")}
        </Label>
        <div className="relative">
          <input
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={formState.amount}
            onChange={(e) => {
              const val = e.target.value.replace(/[^0-9.,]/g, "");
              onFormChange({ amount: val });
            }}
            className="w-full text-3xl font-bold text-right text-text-primary bg-white border border-gray-300 rounded-xl px-4 py-4 pr-16 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xl font-semibold text-text-secondary">
            {currency}
          </span>
        </div>
        <p className="text-sm text-text-secondary text-right mt-2">
          {t("purchase.maxBalance").replace("{amount}", formatCurrency(account.availableBalance))}
        </p>
      </div>

      <div className="border rounded-xl p-5 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">{t("purchase.subscriptionFee")}</span>
          <span className="text-text-primary font-medium">
            {amount > 0 ? formatCurrency(commission) : "-"}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">{t("purchase.currentNav")}</span>
          <span className="text-text-primary font-medium">
            {instrument.nav != null ? formatPrice(instrument.nav) : "N/A"}
          </span>
        </div>
        {instrument.maxEntryCharge != null && (
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">{t("purchase.maxEntryFee")}</span>
            <span className="text-text-primary font-medium">
              {(instrument.maxEntryCharge * 100).toFixed(2)}%
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">{t("purchase.estimatedDate")}</span>
          <span className="text-text-primary font-medium">{estimatedDate}</span>
        </div>
      </div>

      <div className="border rounded-xl p-5 space-y-4">
        <Label className="text-sm font-semibold text-text-primary uppercase tracking-wide block">
          {t("purchase.periodicSubscription")}
        </Label>
        <RadioGroup
          value={formState.periodicSubscription ? "yes" : "no"}
          onValueChange={(val) =>
            onFormChange({ periodicSubscription: val === "yes" })
          }
          className="flex gap-6"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="no" id="periodic-no" />
            <Label htmlFor="periodic-no" className="text-sm cursor-pointer">
              {t("filters.no")}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="yes" id="periodic-yes" />
            <Label htmlFor="periodic-yes" className="text-sm cursor-pointer">
              {t("filters.yes")}
            </Label>
          </div>
        </RadioGroup>

        {formState.periodicSubscription && (
          <div className="pt-2">
            <Label className="text-sm text-text-secondary mb-2 block">
              {t("purchase.frequency")}
            </Label>
            <Select
              value={formState.frequency}
              onValueChange={(val) =>
                onFormChange({ frequency: val as PurchaseFrequency })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">{t("purchase.monthly")}</SelectItem>
                <SelectItem value="quarterly">{t("purchase.quarterly")}</SelectItem>
                <SelectItem value="semiannual">{t("purchase.semiAnnual")}</SelectItem>
                <SelectItem value="annual">{t("purchase.annual")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
    </div>
  );
}
