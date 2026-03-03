"use client";

import type { InstrumentInfo } from "@/types/product";
import type { AccountInfo, ProductPurchaseConfig } from "@/types/purchase";
import { getProductTypeLabel, formatLocalCurrency } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

interface InfoRowProps {
  label: string;
  value: React.ReactNode;
}

function InfoRow({ label, value }: InfoRowProps) {
  if (!value) return null;
  return (
    <div className="flex justify-between items-start py-2.5 px-3 text-sm">
      <span className="text-text-secondary">{label}</span>
      <span className="text-text-primary font-medium text-right max-w-[60%]">{value}</span>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-1 h-5 bg-primary rounded-full" />
      <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wide">
        {children}
      </h3>
    </div>
  );
}

interface OperationDetailsProps {
  instrument: InstrumentInfo;
  account: AccountInfo;
  config: ProductPurchaseConfig;
}

export function OperationDetails({ instrument, account, config }: OperationDetailsProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="border rounded-xl p-4">
        <SectionTitle>{t("purchase.productData")}</SectionTitle>
        <div className="divide-y divide-border-light">
          <InfoRow label={t("table.name")} value={instrument.name} />
          <InfoRow label={t("purchase.isin")} value={instrument.isin} />
          <InfoRow label={t("purchase.type")} value={getProductTypeLabel(instrument.productType || "", t)} />
          <InfoRow label={t("purchase.manager")} value={instrument.managementCompanyName} />
          <InfoRow label={t("purchase.currency")} value={instrument.currency} />
          <InfoRow
            label={t("purchase.nav")}
            value={formatLocalCurrency(instrument.nav, instrument.currency ?? "EUR", "es-ES", 4)}
          />
          {instrument.navDate && (
            <InfoRow
              label={t("purchase.navDate")}
              value={new Intl.DateTimeFormat("es-ES", {
                year: "numeric",
                month: "short",
                day: "numeric",
              }).format(new Date(instrument.navDate))}
            />
          )}
        </div>
      </div>

      <div className="border rounded-xl p-4">
        <SectionTitle>{t("purchase.account")}</SectionTitle>
        <div className="divide-y divide-border-light">
          <InfoRow label={t("purchase.account")} value={account.accountName} />
          <InfoRow label={t("purchase.accountNumber")} value={account.accountNumber} />
          <InfoRow
            label={t("purchase.availableBalance")}
            value={
              <span className="text-positive font-semibold">
                {formatLocalCurrency(account.availableBalance, account.currency, "es-ES", 4)}
              </span>
            }
          />
        </div>
      </div>

      <div className="border rounded-xl p-4">
        <SectionTitle>{t("purchase.holders")}</SectionTitle>
        <div className="divide-y divide-border-light">
          {account.holders.map((holder, i) => (
            <InfoRow key={i} label={t("purchase.holder").replace("{n}", String(i + 1))} value={holder} />
          ))}
        </div>
      </div>
    </div>
  );
}
