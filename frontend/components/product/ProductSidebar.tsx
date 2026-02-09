"use client";

import { useState } from "react";
import type { InstrumentInfo } from "@/types/product";
import { Button } from "@/components/ui/button";

interface ProductSidebarProps {
  instrument: InstrumentInfo;
  description: string | null | undefined;
}

interface InfoRowProps {
  label: string;
  value: React.ReactNode;
}

function InfoRow({ label, value }: InfoRowProps) {
  if (!value) return null;
  return (
    <div className="flex justify-between items-start py-2 px-3 even:bg-gray-50/50 rounded-md text-sm">
      <span className="text-text-secondary">{label}</span>
      <span className="text-text-primary font-medium text-right">{value}</span>
    </div>
  );
}

function FundDescription({ description }: { description: string | null | undefined }) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!description) {
    return (
      <div className="p-4 border rounded-xl bg-gray-50/50">
        <h4 className="font-semibold text-text-primary mb-2">Descripción</h4>
        <p className="text-sm text-text-secondary italic">No hay descripción disponible.</p>
      </div>
    );
  }

  const isLongText = description.length > 200; // Arbitrary length to determine if text needs truncating
  const displayText = isExpanded ? description : `${description.slice(0, 200)}${isLongText ? "..." : ""}`;

  return (
    <div className="p-4 border rounded-xl">
      <h4 className="font-semibold text-text-primary mb-2">Descripción</h4>
      <p className="text-sm text-text-secondary whitespace-pre-line">
        {displayText}
      </p>
      {isLongText && (
        <Button
          variant="link"
          className="px-0 h-auto text-primary text-sm mt-2"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? "Ver menos" : "Ver más"}
        </Button>
      )}
    </div>
  );
}


export function ProductSidebar({ instrument, description }: ProductSidebarProps) {

  const formatDate = (dateStr: string | null | undefined): string => {
    if (!dateStr) return "N/A";
    try {
      return new Intl.DateTimeFormat("es-ES", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const infoRows = [
    { label: "ISIN", value: instrument.isin },
    { label: "Fecha de creación", value: formatDate(instrument.inceptionDate) },
    { label: "Gestora", value: instrument.managementCompanyName },
    { label: "Tipo de activo", value: instrument.assetType },
    { label: "Estructura legal", value: instrument.legalStructure },
    { label: "Domicilio", value: instrument.domicile },
    { label: "Clasif. SFDR", value: instrument.sfdrClassification },
    { label: "Riesgo SRI", value: instrument.sriRisk ? `${instrument.sriRisk}/7` : 'N/A' },
  ];

  return (
    <div className="space-y-6">
      <div className="p-4 border rounded-xl">
        <h4 className="font-semibold text-text-primary mb-2 px-3">Información del fondo</h4>
        <div className="space-y-1">
          {infoRows.map(row => (
            <InfoRow key={row.label} label={row.label} value={row.value} />
          ))}
        </div>
      </div>
      
      <FundDescription description={description} />

      {instrument.benchmarkName && (
        <div className="p-4 border rounded-xl">
           <h4 className="font-semibold text-text-primary mb-2">Benchmark</h4>
           <p className="text-sm text-text-secondary">{instrument.benchmarkName}</p>
        </div>
      )}
    </div>
  );
}
