"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/hooks";
import { Button } from "@/components/ui/button";
import type { PurchaseFlowStep, PurchaseFormState, PurchaseSummary } from "@/types/purchase";
import { getPurchaseConfig, getMockAccount, generateOperationRef, estimateCommission } from "@/components/purchase/purchase-config";
import { PurchaseForm } from "@/components/purchase/PurchaseForm";
import { PurchaseConfirmDialog } from "@/components/purchase/PurchaseConfirmDialog";
import { useTranslation } from "@/lib/i18n";
import { getDemoProductDetail } from "@/data/mock/ai-etf-demo";
import { DemoPurchaseSuccess } from "./DemoPurchaseSuccess";

interface DemoPurchasePageProps {
  fundId: string;
}

export function DemoPurchasePage({ fundId }: DemoPurchasePageProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const data = getDemoProductDetail(fundId);
  const { user } = useAuth();

  const instrument = data.instrument;
  const config = getPurchaseConfig(instrument.productType);
  const account = getMockAccount(user?.username ?? "Demo User");

  const [step, setStep] = useState<PurchaseFlowStep>("form");
  const [operationRef, setOperationRef] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const [formState, setFormState] = useState<PurchaseFormState>({
    amount: "",
    amountMode: config.defaultAmountMode,
    orderType: "market",
    limitPrice: "",
    periodicSubscription: false,
    frequency: "monthly",
  });

  const handleFormChange = useCallback((updates: Partial<PurchaseFormState>) => {
    setFormState((prev) => ({ ...prev, ...updates }));
  }, []);

  const parsedAmount = parseFloat(formState.amount.replace(",", ".")) || 0;
  const currency = instrument.currency ?? "EUR";

  const buildSummary = (): PurchaseSummary | null => {
    if (!instrument || parsedAmount <= 0) return null;
    return {
      productName: instrument.name,
      isin: instrument.isin,
      operationType: config.operationType,
      amount: parsedAmount,
      amountMode: formState.amountMode,
      currency,
      orderType: config.supportsOrderType ? formState.orderType : undefined,
      limitPrice:
        config.supportsOrderType && formState.orderType !== "market"
          ? parseFloat(formState.limitPrice.replace(",", ".")) || undefined
          : undefined,
      periodicSubscription: formState.periodicSubscription,
      frequency: formState.periodicSubscription ? formState.frequency : undefined,
      estimatedNav: instrument.nav,
      estimatedCommission: estimateCommission(instrument.productType, parsedAmount),
      accountNumber: account.accountNumber,
      holder: account.holders[0],
    };
  };

  const handleContinue = () => {
    if (parsedAmount <= 0) return;
    setStep("confirming");
  };

  const handleConfirm = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setOperationRef(generateOperationRef());
      setStep("success");
    }, 2000);
  };

  if (step === "success") {
    return (
      <div className="bg-white animate-in fade-in duration-200">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <DemoPurchaseSuccess
            fundId={fundId}
            operationRef={operationRef}
            productName={instrument.name}
          />
        </div>
      </div>
    );
  }

  const formattedTotal =
    formState.amountMode === "shares"
      ? `${formState.amount} uds.`
      : new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(parsedAmount);

  return (
    <div className="bg-white animate-in fade-in duration-200 min-h-full flex flex-col">
      <div className="flex-1">
        <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
          <button
            onClick={() => router.push(`/demo/product/${fundId}`)}
            className={cn(
              "inline-flex items-center gap-1.5 text-sm text-text-muted",
              "hover:text-text-secondary transition-colors"
            )}
            aria-label={t("purchase.backToProduct")}
          >
            <ArrowLeft className="h-4 w-4" />
            {t("purchase.backToProduct")}
          </button>

          <div className="flex items-center gap-3">
            <div className="w-1 h-8 bg-primary rounded-full" />
            <h1 className="text-2xl font-bold text-text-primary">{config.title}</h1>
          </div>

          <PurchaseForm
            instrument={instrument}
            account={account}
            config={config}
            formState={formState}
            onFormChange={handleFormChange}
          />
        </div>
      </div>

      <div className="sticky bottom-0 bg-white border-t border-border-light px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="text-sm text-text-secondary">
            {parsedAmount > 0 && (
              <>
                {t("purchase.total")}{" "}
                <span className="font-bold text-text-primary text-base">{formattedTotal}</span>
              </>
            )}
          </div>
          <Button size="lg" onClick={handleContinue} disabled={parsedAmount <= 0} className="min-w-[180px]">
            {t("action.continue")}
          </Button>
        </div>
      </div>

      <PurchaseConfirmDialog
        open={step === "confirming"}
        onOpenChange={(open) => {
          if (!open) setStep("form");
        }}
        summary={buildSummary()}
        onConfirm={handleConfirm}
        isProcessing={isProcessing}
      />
    </div>
  );
}
