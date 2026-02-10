"use client";

import React, { createContext, useState, useEffect, useMemo } from "react";
import type { BrandConfig } from "./types";
import { brands, brandSeeds } from "./brands";
import { generateBrand } from "./generator";
import { brandToCSSVars, applyCSSVars } from "./css-vars";

interface BrandContextValue {
  config: BrandConfig;
  switchBrand: (id: string) => void;
}

export const BrandContext = createContext<BrandContextValue | null>(null);

interface BrandProviderProps {
  defaultBrandId: string;
  children: React.ReactNode;
}

export function BrandProvider({ defaultBrandId, children }: BrandProviderProps) {
  const [brandId, setBrandId] = useState(defaultBrandId);

  const config = useMemo(() => {
    if (brands[brandId]) return brands[brandId];
    const seed = brandSeeds[brandId];
    if (seed) return generateBrand(seed);
    return brands[defaultBrandId] ?? Object.values(brands)[0];
  }, [brandId, defaultBrandId]);

  useEffect(() => {
    applyCSSVars(brandToCSSVars(config));
  }, [config]);

  const switchBrand = (id: string) => {
    if (brandSeeds[id] || brands[id]) {
      setBrandId(id);
    }
  };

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
    <BrandContext.Provider value={{ config, switchBrand }}>
      {children}
    </BrandContext.Provider>
  );
}
