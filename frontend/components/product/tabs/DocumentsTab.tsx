"use client";

import type { DocumentInfo } from "@/types/product";
import { FileText, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface DocumentsTabProps {
  documents: DocumentInfo[];
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function getDocumentTypeLabel(type: string | null | undefined): string {
  if (!type) return "Documento";

  const typeLabels: Record<string, string> = {
    kid: "KID",
    kiid: "KID",
    mr: "Informe mensual",
    mc: "Informe comercial",
    bro: "Folleto",
    sp: "Informe semestral",
    factsheet: "Ficha mensual",
    prospectus: "Folleto",
    annual_report: "Informe anual",
    semi_annual_report: "Informe semestral",
    quarterly_report: "Informe trimestral",
    sustainability: "Sostenibilidad",
    other: "Otro",
  };

  return typeLabels[type.toLowerCase()] || type;
}

function getLanguageLabel(lang: string | null | undefined): string {
  if (!lang) return "";

  const langLabels: Record<string, string> = {
    es: "ES",
    en: "EN",
    de: "DE",
    fr: "FR",
    it: "IT",
    pt: "PT",
  };

  return langLabels[lang.toLowerCase()] || lang.toUpperCase();
}

function DocumentCard({ document }: { document: DocumentInfo }) {
  return (
    <div className="flex items-center justify-between p-4 bg-background-sidebar/30 rounded-lg hover:bg-background-sidebar/50 transition-colors">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <FileText className="h-5 w-5 text-primary" />
        </div>
        <div>
          <div className="font-medium text-sm text-text-primary">
            {document.name}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline" className="text-xs">
              {getDocumentTypeLabel(document.documentType || document.type)}
            </Badge>
            {document.language && (
              <Badge variant="secondary" className="text-xs">
                {getLanguageLabel(document.language)}
              </Badge>
            )}
            {document.date && (
              <span className="text-xs text-text-muted">
                {formatDate(document.date)}
              </span>
            )}
          </div>
        </div>
      </div>
      {document.url && (
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => window.open(document.url!, "_blank")}
        >
          <ExternalLink className="h-4 w-4" />
          <span className="hidden sm:inline">Abrir</span>
        </Button>
      )}
    </div>
  );
}

export function DocumentsTab({ documents }: DocumentsTabProps) {
  if (!documents || documents.length === 0) {
    return (
      <div className="text-center py-12 text-text-muted">
        No hay documentos disponibles
      </div>
    );
  }

  // Group documents by type
  const groupedDocs = documents.reduce((acc, doc) => {
    const type = doc.documentType || doc.type || "other";
    if (!acc[type]) acc[type] = [];
    acc[type].push(doc);
    return acc;
  }, {} as Record<string, DocumentInfo[]>);

  // Display order: KID first, then the rest alphabetically by label
  const typeOrder = ["kid", "kiid", "mr", "mc", "bro", "sp"];
  const sortedTypes = Object.keys(groupedDocs).sort((a, b) => {
    const idxA = typeOrder.indexOf(a);
    const idxB = typeOrder.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return getDocumentTypeLabel(a).localeCompare(getDocumentTypeLabel(b));
  });

  return (
    <div className="space-y-6">
      {sortedTypes.map((type) => (
        <div key={type}>
          <h3 className="text-sm font-medium text-text-primary mb-3">
            {getDocumentTypeLabel(type)}
          </h3>
          <div className="space-y-2">
            {groupedDocs[type].map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
