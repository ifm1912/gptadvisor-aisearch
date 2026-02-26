"use client";

import type { InstrumentInfo } from "@/types/product";
import type { AccountInfo, ProductPurchaseConfig, PurchaseFormState } from "@/types/purchase";
import { OperationDetails } from "./sections/OperationDetails";
import { SubscriptionAmount } from "./sections/SubscriptionAmount";
import { OrderAmount } from "./sections/OrderAmount";

interface PurchaseFormProps {
  instrument: InstrumentInfo;
  account: AccountInfo;
  config: ProductPurchaseConfig;
  formState: PurchaseFormState;
  onFormChange: (updates: Partial<PurchaseFormState>) => void;
}

export function PurchaseForm({
  instrument,
  account,
  config,
  formState,
  onFormChange,
}: PurchaseFormProps) {
  const isIF = config.operationType === "subscription";

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* Left column: Operation Details */}
      <div className="w-full lg:w-[380px] lg:shrink-0">
        <OperationDetails
          instrument={instrument}
          account={account}
          config={config}
        />
      </div>

      {/* Right column: Amount section (varies by product type) */}
      <div className="flex-1 min-w-0">
        {isIF ? (
          <SubscriptionAmount
            instrument={instrument}
            account={account}
            formState={formState}
            onFormChange={onFormChange}
          />
        ) : (
          <OrderAmount
            instrument={instrument}
            account={account}
            formState={formState}
            onFormChange={onFormChange}
            isETF={config.operationType === "market_order"}
          />
        )}
      </div>
    </div>
  );
}
