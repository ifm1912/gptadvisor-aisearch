"use client";

import { useEffect, useState } from "react";
import { cn, getInitials } from "@/lib/utils";
import { useLogoRegistry } from "@/lib/logo-registry";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1";
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/v1$/, "");

const SIZES = {
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
} as const;

/** Legal suffixes stripped when normalizing company names (shared across functions). */
const LEGAL_SUFFIXES_RE =
  /\b(s\.?a\.?u?\.?|a\.?g\.?|ltd\.?|llc|inc\.?|s\.?l\.?|gmbh|plc|n\.?v\.?|s\.?p\.?a\.?|sgiic|sgr|kag|sicav|s\.?c\.?a\.?|se|oy|ab|as|d\.o\.o\.?)\b/gi;

/** Canonical overrides: if the lowercase name contains the keyword, use that key. */
const CANONICAL_OVERRIDES: [string, string][] = [
  ["santander", "santander"],
  ["blackrock", "blackrock"],
  ["fidelity", "fidelity"],
  ["fil distributors", "fidelity"],
];

/** Map known company names to their canonical form for better domain guessing. */
const COMPANY_NAME_RULES: [RegExp, string][] = [
  [/blackrock/i, "BlackRock"],
  [/\bdws\b/i, "DWS"],
];

function normalizeCompanyName(company: string): string {
  for (const [pattern, normalized] of COMPANY_NAME_RULES) {
    if (pattern.test(company)) return normalized;
  }
  return company;
}

/** Normalize company name to a stable key (mirrors backend normalize_company_key). */
function normalizeCompanyKey(name: string): string {
  const lower = name.toLowerCase();
  for (const [keyword, key] of CANONICAL_OVERRIDES) {
    if (lower.includes(keyword)) return key;
  }

  let k = lower.trim();
  k = k.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  k = k.replace(LEGAL_SUFFIXES_RE, "");
  k = k.replace(/[^a-z0-9 ]/g, "");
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
    .replace(LEGAL_SUFFIXES_RE, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join("")
    .toLowerCase();
  return cleaned ? `${cleaned}.com` : null;
}

/** Resolve a registry path (e.g. "/static/uploads/...") to a full URL. */
function resolveRegistryUrl(path: string): string {
  return path.startsWith("/") ? `${BACKEND_ORIGIN}${path}` : path;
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
    if (fundUrl) urls.push(resolveRegistryUrl(fundUrl));
  }

  // 2. Override by management company
  if (managementCompany) {
    const companyUrl = registry.companies[normalizeCompanyKey(managementCompany)];
    if (companyUrl) urls.push(resolveRegistryUrl(companyUrl));
  }

  // 3. FMP by ticker
  if (ticker) {
    urls.push(`https://financialmodelingprep.com/image-stock/${ticker.split(" ")[0]}.png`);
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
  const urlsKey = urls.join("|");

  useEffect(() => {
    // The registry arrives asynchronously. If a fallback already failed before
    // the custom override is loaded, restart from the highest-priority source.
    setUrlIndex(0);
  }, [urlsKey]);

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
