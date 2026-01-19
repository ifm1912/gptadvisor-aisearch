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
    kiid: "KID",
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

  return (
    <div className="space-y-6">
      {/* KID/KIID (most important) */}
      {groupedDocs["kiid"] && groupedDocs["kiid"].length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-text-primary mb-3">
            Documento de Datos Fundamentales (KID)
          </h3>
          <div className="space-y-2">
            {groupedDocs["kiid"].map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        </div>
      )}

      {/* Factsheet */}
      {groupedDocs["factsheet"] && groupedDocs["factsheet"].length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-text-primary mb-3">
            Ficha del fondo
          </h3>
          <div className="space-y-2">
            {groupedDocs["factsheet"].map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        </div>
      )}

      {/* Prospectus */}
      {groupedDocs["prospectus"] && groupedDocs["prospectus"].length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-text-primary mb-3">
            Folleto informativo
          </h3>
          <div className="space-y-2">
            {groupedDocs["prospectus"].map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        </div>
      )}

      {/* Reports */}
      {(groupedDocs["annual_report"] ||
        groupedDocs["semi_annual_report"] ||
        groupedDocs["quarterly_report"]) && (
        <div>
          <h3 className="text-sm font-medium text-text-primary mb-3">
            Informes periódicos
          </h3>
          <div className="space-y-2">
            {groupedDocs["annual_report"]?.map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
            {groupedDocs["semi_annual_report"]?.map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
            {groupedDocs["quarterly_report"]?.map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        </div>
      )}

      {/* Other documents */}
      {Object.entries(groupedDocs)
        .filter(
          ([type]) =>
            ![
              "kiid",
              "factsheet",
              "prospectus",
              "annual_report",
              "semi_annual_report",
              "quarterly_report",
            ].includes(type)
        )
        .map(([type, docs]) => (
          <div key={type}>
            <h3 className="text-sm font-medium text-text-primary mb-3">
              {getDocumentTypeLabel(type)}
            </h3>
            <div className="space-y-2">
              {docs.map((doc) => (
                <DocumentCard key={doc.id} document={doc} />
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
