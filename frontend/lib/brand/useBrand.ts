"use client";

import { useContext } from "react";
import { BrandContext } from "./BrandProvider";
import type { BrandConfig, BrandSeed } from "./types";

export function useBrand(): {
  config: BrandConfig;
  switchBrand: (id: string) => void;
  applyCustomSeed: (seed: BrandSeed) => void;
} {
  const context = useContext(BrandContext);
  if (!context) {
    throw new Error("useBrand must be used within a BrandProvider");
  }
  return context;
}
