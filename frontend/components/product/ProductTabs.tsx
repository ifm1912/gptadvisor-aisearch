"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

export function ProductTabs({ data }: ProductTabsProps) {
  return (
    <Tabs defaultValue="summary" className="w-full">
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm pb-2 -mx-6 px-6 pt-2 -mt-2 border-b border-transparent [&:not(:first-child)]:border-border-light/50">
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6 h-auto gap-1 bg-background-sidebar/50 p-1 rounded-lg">
        <TabsTrigger
          value="summary"
          className="text-xs sm:text-sm py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
        >
          Resumen
        </TabsTrigger>
        <TabsTrigger
          value="performance"
          className="text-xs sm:text-sm py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
        >
          Rentabilidad
        </TabsTrigger>
        <TabsTrigger
          value="risk"
          className="text-xs sm:text-sm py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
        >
          Riesgo
        </TabsTrigger>
        <TabsTrigger
          value="fees"
          className="text-xs sm:text-sm py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
        >
          Comisiones
        </TabsTrigger>
        <TabsTrigger
          value="exposures"
          className="text-xs sm:text-sm py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
        >
          Desglose
        </TabsTrigger>
        <TabsTrigger
          value="documents"
          className="text-xs sm:text-sm py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
        >
          Documentos
        </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="summary" className="mt-4">
        <SummaryTab data={data} />
      </TabsContent>

      <TabsContent value="performance" className="mt-4">
        <PerformanceTab data={data} />
      </TabsContent>

      <TabsContent value="risk" className="mt-4">
        <RiskTab risks={data.risks} />
      </TabsContent>

      <TabsContent value="fees" className="mt-4">
        <FeesTab instrument={data.instrument} />
      </TabsContent>

      <TabsContent value="exposures" className="mt-4">
        <ExposuresTab exposures={data.exposures} />
      </TabsContent>

      <TabsContent value="documents" className="mt-4">
        <DocumentsTab documents={data.documents} />
      </TabsContent>
    </Tabs>
  );
}
