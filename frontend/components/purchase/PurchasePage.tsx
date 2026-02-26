"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProductDetail, useAuth } from "@/lib/hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { PurchaseFlowStep, PurchaseFormState, PurchaseSummary } from "@/types/purchase";
import { getPurchaseConfig, getMockAccount, generateOperationRef, estimateCommission } from "./purchase-config";
import { PurchaseForm } from "./PurchaseForm";
import { PurchaseConfirmDialog } from "./PurchaseConfirmDialog";
import { PurchaseSuccess } from "./PurchaseSuccess";

interface PurchasePageProps {
  fundId: string;
}

function PurchasePageSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-8 w-72" />
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="w-full lg:w-[380px] space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="border rounded-xl p-4 space-y-3">
              <Skeleton className="h-5 w-40" />
              {[1, 2, 3].map((j) => (
                <div key={j} className="flex justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-32" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="flex-1 space-y-6">
          <div className="border rounded-xl p-5">
            <Skeleton className="h-5 w-40 mb-4" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
          <div className="border rounded-xl p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PurchasePageError({ error }: { error: Error | null }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <div className="text-red-500 mb-4">
        <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-text-primary mb-2">
        Error al cargar el producto
      </h3>
      <p className="text-sm text-text-secondary">
        {error?.message || "Error desconocido"}
      </p>
    </div>
  );
}

export function PurchasePage({ fundId }: PurchasePageProps) {
  const router = useRouter();
  const { data, isLoading, error } = useProductDetail(fundId);
  const { user } = useAuth();

  const [step, setStep] = useState<PurchaseFlowStep>("form");
  const [operationRef, setOperationRef] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const instrument = data?.instrument;
  const config = getPurchaseConfig(instrument?.productType);
  const account = getMockAccount(user?.username ?? "Usuario Demo");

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

  const handleBack = () => {
    router.push(`/product/${fundId}`);
  };

  const parsedAmount = parseFloat(formState.amount.replace(",", ".")) || 0;

  const buildSummary = (): PurchaseSummary | null => {
    if (!instrument || parsedAmount <= 0) return null;
    return {
      productName: instrument.name,
      isin: instrument.isin,
      operationType: config.operationType,
      amount: parsedAmount,
      amountMode: formState.amountMode,
      currency: instrument.currency ?? "EUR",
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
    // Simulate processing delay
    setTimeout(() => {
      setIsProcessing(false);
      setOperationRef(generateOperationRef());
      setStep("success");
    }, 2000);
  };

  if (isLoading) return <PurchasePageSkeleton />;
  if (error) return <PurchasePageError error={error} />;
  if (!data || !instrument) return null;

  if (step === "success") {
    return (
      <div className="bg-white animate-in fade-in duration-200">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <PurchaseSuccess
            fundId={fundId}
            operationRef={operationRef}
            productName={instrument.name}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white animate-in fade-in duration-200 min-h-full flex flex-col">
      <div className="flex-1">
        <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
          {/* Back Button */}
          <button
            onClick={handleBack}
            className={cn(
              "inline-flex items-center gap-1.5 text-sm text-text-muted",
              "hover:text-text-secondary transition-colors"
            )}
            aria-label="Volver al producto"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al producto
          </button>

          {/* Title with accent bar */}
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 bg-primary rounded-full" />
            <h1 className="text-2xl font-bold text-text-primary">
              {config.title}
            </h1>
          </div>

          {/* Form */}
          <PurchaseForm
            instrument={instrument}
            account={account}
            config={config}
            formState={formState}
            onFormChange={handleFormChange}
          />
        </div>
      </div>

      {/* Sticky bottom bar */}
      <div className="sticky bottom-0 bg-white border-t border-border-light px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="text-sm text-text-secondary">
            {parsedAmount > 0 && (
              <>
                Total:{" "}
                <span className="font-bold text-text-primary text-base">
                  {formState.amountMode === "shares"
                    ? `${formState.amount} uds.`
                    : new Intl.NumberFormat("es-ES", {
                        style: "currency",
                        currency: instrument.currency ?? "EUR",
                      }).format(parsedAmount)}
                </span>
              </>
            )}
          </div>
          <Button
            size="lg"
            onClick={handleContinue}
            disabled={parsedAmount <= 0}
            className="min-w-[180px]"
          >
            Continuar
          </Button>
        </div>
      </div>

      {/* Confirmation Dialog */}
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
