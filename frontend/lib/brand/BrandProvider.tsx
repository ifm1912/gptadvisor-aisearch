"use client";

import React, { createContext, useState, useEffect, useMemo, useCallback, useRef } from "react";
import type { BrandConfig, BrandSeed } from "./types";
import { brands, brandSeeds } from "./brands";
import { generateBrand } from "./generator";
import { brandToCSSVars, applyCSSVars } from "./css-vars";

const STORAGE_KEY = "gptadvisor-brand-seed";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1";

// Backend origin for serving uploaded static files (strip /api/v1 suffix)
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, "");

interface BrandContextValue {
  config: BrandConfig;
  switchBrand: (id: string) => void;
  applyCustomSeed: (seed: BrandSeed) => void;
}

export const BrandContext = createContext<BrandContextValue | null>(null);

// ---------------------------------------------------------------------------
// Image URL helper
// ---------------------------------------------------------------------------

/**
 * Resolve an image path to a full URL.
 * Uploaded images (e.g. "/static/uploads/brand/…") live on the backend server,
 * so they need to be prefixed with the backend origin.
 * Built-in images (e.g. "/img/gptadvisor-logo.png") live in Next.js /public.
 */
function resolveImageUrl(path: string): string {
  if (!path) return path;
  // Already absolute
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  // Uploaded to backend
  if (path.startsWith("/static/")) return `${BACKEND_ORIGIN}${path}`;
  // Local Next.js public asset
  return path;
}


// ---------------------------------------------------------------------------
// localStorage helpers (sync read for instant first-frame)
// ---------------------------------------------------------------------------

function readCachedSeed(): BrandSeed | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.primaryColor && parsed.secondaryColor) {
      return parsed as BrandSeed;
    }
  } catch {
    // corrupt data — ignore
  }
  return null;
}

function cacheSeed(seed: BrandSeed): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  } catch {
    // storage full — ignore
  }
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface BrandProviderProps {
  defaultBrandId: string;
  children: React.ReactNode;
}

export function BrandProvider({ defaultBrandId, children }: BrandProviderProps) {
  const cachedSeed = useRef(readCachedSeed());

  const [brandId, setBrandId] = useState(defaultBrandId);
  const [customConfig, setCustomConfig] = useState<BrandConfig | null>(() => {
    if (cachedSeed.current) {
      return generateBrand(cachedSeed.current);
    }
    return null;
  });

  const config = useMemo(() => {
    if (customConfig) return customConfig;
    if (brands[brandId]) return brands[brandId];
    const seed = brandSeeds[brandId];
    if (seed) return generateBrand(seed);
    return brands[defaultBrandId] ?? Object.values(brands)[0];
  }, [brandId, defaultBrandId, customConfig]);

  // Apply CSS vars whenever config changes
  useEffect(() => {
    applyCSSVars(brandToCSSVars(config));
  }, [config]);

  // Update Google Fonts link dynamically whenever fonts change
  useEffect(() => {
    const fontsUrl = config.fonts.googleFontsUrl;
    const link = document.getElementById("dynamic-google-fonts") as HTMLLinkElement | null;
    if (link && link.href !== fontsUrl) {
      link.href = fontsUrl;
    }
  }, [config.fonts.googleFontsUrl]);

  // Update favicon dynamically whenever config changes.
  // We target our own <link id="dynamic-favicon"> from layout.tsx and remove
  // any extra <link rel="icon"> that Next.js metadata might inject, so the
  // browser always sees exactly one favicon link.
  useEffect(() => {
    const iconHref = resolveImageUrl(config.assets.icon);

    // Remove any Next.js-injected favicon links (they lack our id)
    document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]:not(#dynamic-favicon)').forEach((el) => el.remove());

    // If no icon configured, remove our link too so the browser shows its default
    if (!iconHref) {
      document.getElementById("dynamic-favicon")?.remove();
      return;
    }

    // Update (or create) our single favicon element
    let link = document.getElementById("dynamic-favicon") as HTMLLinkElement | null;
    if (link) {
      link.href = iconHref;
    } else {
      link = document.createElement("link");
      link.id = "dynamic-favicon";
      link.rel = "icon";
      link.href = iconHref;
      document.head.appendChild(link);
    }
  }, [config]);

  // Fetch active brand from server on mount
  useEffect(() => {
    let cancelled = false;
    const defaultBrand = brands[defaultBrandId];

    async function fetchActiveBrand() {
      try {
        const res = await fetch(`${API_BASE}/brand/active`);
        if (!res.ok) return;
        const data = await res.json();

        if (cancelled) return;

        const logoSrc = data.logo?.src
          ? resolveImageUrl(data.logo.src)
          : defaultBrand?.assets.logo.src ?? "/img/myinvestor-logo.svg";

        const faviconSrc = data.favicon
          ? resolveImageUrl(data.favicon)
          : defaultBrand?.assets.icon || undefined;

        const serverSeed: BrandSeed = {
          id: "server",
          name: "Server Brand",
          primaryColor: data.primaryColor,
          secondaryColor: data.secondaryColor,
          logo: data.logo
            ? { src: logoSrc, width: data.logo.width, height: data.logo.height, alt: "Logo" }
            : defaultBrand?.assets.logo ?? { src: "/img/myinvestor-logo.svg", width: 160, height: 32, alt: "MyInvestor" },
          favicon: faviconSrc,
          lang: data.lang ?? "es",
          fonts: data.fonts ? {
            display: data.fonts.display,
            body: data.fonts.body,
            googleFontsUrl: data.fonts.googleFontsUrl,
          } : undefined,
        };

        // Only update if different from what we already have
        const current = cachedSeed.current;
        if (
          !current ||
          current.primaryColor !== serverSeed.primaryColor ||
          current.secondaryColor !== serverSeed.secondaryColor ||
          current.logo?.src !== serverSeed.logo?.src ||
          current.favicon !== serverSeed.favicon ||
          current.lang !== serverSeed.lang ||
          current.fonts?.googleFontsUrl !== serverSeed.fonts?.googleFontsUrl
        ) {
          cachedSeed.current = serverSeed;
          cacheSeed(serverSeed);
          setCustomConfig(generateBrand(serverSeed));
        }
      } catch {
        // Server unreachable — use cached or default, no-op
      }
    }

    fetchActiveBrand();
    return () => { cancelled = true; };
  }, [defaultBrandId]);

  const switchBrand = (id: string) => {
    if (brandSeeds[id] || brands[id]) {
      setCustomConfig(null);
      setBrandId(id);
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
    }
  };

  const applyCustomSeed = useCallback((seed: BrandSeed) => {
    // Resolve image URLs before generating brand config
    const resolvedSeed: BrandSeed = {
      ...seed,
      logo: {
        ...seed.logo,
        src: resolveImageUrl(seed.logo.src),
      },
      favicon: seed.favicon ? resolveImageUrl(seed.favicon) : undefined,
    };
    const generated = generateBrand(resolvedSeed);
    setCustomConfig(generated);
    cacheSeed(resolvedSeed);
  }, []);

  // Expose switchBrand globally for console debugging
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).switchBrand = switchBrand;
    return () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (window as any).switchBrand;
    };
  });

  return (
    <BrandContext.Provider value={{ config, switchBrand, applyCustomSeed }}>
      {children}
    </BrandContext.Provider>
  );
}
