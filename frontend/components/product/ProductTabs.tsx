"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import type { ProductDetailResponse } from "@/types/product";
import { SummaryTab } from "./tabs/SummaryTab";
import { PerformanceTab } from "./tabs/PerformanceTab";
import { RiskTab } from "./tabs/RiskTab";
import { FeesTab } from "./tabs/FeesTab";
import { ExposuresTab } from "./tabs/ExposuresTab";
import { DocumentsTab } from "./tabs/DocumentsTab";

interface ProductTabsProps {
  data: ProductDetailResponse;
}

const tabItems: { value: string; key: TranslationKey }[] = [
  { value: "summary", key: "product.summary" },
  { value: "performance", key: "product.performance" },
  { value: "risk", key: "product.risk" },
  { value: "fees", key: "product.fees" },
  { value: "exposures", key: "product.exposures" },
  { value: "documents", key: "product.documents" },
];

export function ProductTabs({ data }: ProductTabsProps) {
  const { t } = useTranslation();

  return (
    <Tabs defaultValue="summary" className="w-full">
      <div className="sticky top-0 z-10 bg-background-content/95 backdrop-blur-sm -mx-6 px-6">
        <TabsList className="h-auto bg-transparent p-0 border-b rounded-none justify-start">
          {tabItems.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="text-sm rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-text-primary data-[state=active]:shadow-none text-text-secondary hover:text-text-primary px-4 py-3 data-[state=active]:font-semibold"
            >
              {t(tab.key)}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      <div className="mt-6">
        <TabsContent value="summary">
          <SummaryTab data={data} />
        </TabsContent>

        <TabsContent value="performance">
          <PerformanceTab data={data} />
        </TabsContent>

        <TabsContent value="risk">
          <RiskTab risks={data.risks} />
        </TabsContent>

        <TabsContent value="fees">
          <FeesTab instrument={data.instrument} />
        </TabsContent>

        <TabsContent value="exposures">
          <ExposuresTab exposures={data.exposures} />
        </TabsContent>

        <TabsContent value="documents">
          <DocumentsTab documents={data.documents} />
        </TabsContent>
      </div>
    </Tabs>
  );
}
