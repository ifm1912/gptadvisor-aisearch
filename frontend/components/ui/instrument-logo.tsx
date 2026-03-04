"use client";

import { useState } from "react";
import { cn, getInitials } from "@/lib/utils";
import { useLogoRegistry } from "@/lib/logo-registry";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1";

const SIZES = {
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
} as const;

/** Map known company names to their canonical form for better domain guessing. */
const COMPANY_NAME_RULES: { pattern: RegExp; normalized: string }[] = [
  { pattern: /blackrock/i, normalized: "BlackRock" },
  { pattern: /\bdws\b/i, normalized: "DWS" },
];

function normalizeCompanyName(company: string): string {
  for (const rule of COMPANY_NAME_RULES) {
    if (rule.pattern.test(company)) return rule.normalized;
  }
  return company;
}

/** Canonical key overrides: if name contains the pattern, use the canonical key. */
const CANONICAL_OVERRIDES: { pattern: RegExp; key: string }[] = [
  { pattern: /santander/i, key: "santander" },
  { pattern: /blackrock/i, key: "blackrock" },
];

/** Normalize company name to a stable key (mirrors backend normalize_company_key). */
function normalizeCompanyKey(name: string): string {
  // Check canonical overrides first
  for (const { pattern, key } of CANONICAL_OVERRIDES) {
    if (pattern.test(name)) return key;
  }

  let k = name.toLowerCase().trim();
  // Strip accents
  k = k.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // Remove legal suffixes
  k = k.replace(
    /\b(s\.?a\.?u?\.?|a\.?g\.?|ltd\.?|llc|inc\.?|s\.?l\.?|gmbh|plc|n\.?v\.?|s\.?p\.?a\.?|sgiic|sgr|kag|sicav|s\.?c\.?a\.?|se|oy|ab|as|d\.o\.o\.?)\b/gi,
    "",
  );
  // Remove non-alphanumeric except spaces
  k = k.replace(/[^a-z0-9 ]/g, "");
  // Collapse whitespace and join with hyphens
  k = k.split(/\s+/).filter(Boolean).join("-");
  return k;
}

interface InstrumentLogoProps {
  ticker?: string | null;
  managementCompany?: string | null;
  isin?: string | null;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}

/** Derive a plausible domain from a management company name. */
function guessDomain(company: string): string | null {
  const cleaned = company
    .replace(/\b(S\.?A\.?U?\.?|A\.?G\.?|Ltd\.?|LLC|Inc\.?|S\.?L\.?|GmbH|plc|N\.?V\.?|S\.?p\.?A\.?|SGIIC|SGR|KAG|SICAV)\b/gi, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join("")
    .toLowerCase();
  return cleaned ? `${cleaned}.com` : null;
}

function buildLogoUrls(
  registry: { companies: Record<string, string>; funds: Record<string, string> },
  ticker?: string | null,
  managementCompany?: string | null,
  isin?: string | null,
): string[] {
  const urls: string[] = [];

  // 1. Override by ISIN (fund-specific)
  if (isin) {
    const fundUrl = registry.funds[isin.toUpperCase()];
    if (fundUrl) {
      urls.push(fundUrl.startsWith("/") ? `${API_BASE.replace(/\/api\/v1$/, "")}${fundUrl}` : fundUrl);
    }
  }

  // 2. Override by management company
  if (managementCompany) {
    const companyKey = normalizeCompanyKey(managementCompany);
    const companyUrl = registry.companies[companyKey];
    if (companyUrl) {
      urls.push(companyUrl.startsWith("/") ? `${API_BASE.replace(/\/api\/v1$/, "")}${companyUrl}` : companyUrl);
    }
  }

  // 3. FMP by ticker
  if (ticker) {
    const baseTicker = ticker.split(" ")[0];
    urls.push(`https://financialmodelingprep.com/image-stock/${baseTicker}.png`);
  }

  // 4. Google Favicons by management company domain
  if (managementCompany) {
    const domain = guessDomain(normalizeCompanyName(managementCompany));
    if (domain) {
      urls.push(`https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=http://${domain}&size=128`);
    }
  }

  return urls;
}

export function InstrumentLogo({
  ticker,
  managementCompany,
  isin,
  name,
  size = "md",
  className,
}: InstrumentLogoProps) {
  const [urlIndex, setUrlIndex] = useState(0);
  const registry = useLogoRegistry();

  const urls = buildLogoUrls(registry, ticker, managementCompany, isin);
  const currentUrl = urls[urlIndex];

  if (currentUrl) {
    return (
      <img
        src={currentUrl}
        alt={name}
        className={cn(SIZES[size], "rounded object-contain shrink-0 bg-muted", className)}
        onError={() => setUrlIndex((i) => i + 1)}
      />
    );
  }

  return (
    <div
      className={cn(
        SIZES[size],
        "rounded bg-muted shrink-0 flex items-center justify-center font-medium text-text-secondary",
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
