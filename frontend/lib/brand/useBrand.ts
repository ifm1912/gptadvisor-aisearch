"use client";

import { useContext } from "react";
import { BrandContext } from "./BrandProvider";
import type { BrandConfig } from "./types";

export function useBrand(): { config: BrandConfig; switchBrand: (id: string) => void } {
  const context = useContext(BrandContext);
  if (!context) {
    throw new Error("useBrand must be used within a BrandProvider");
  }
  return context;
}
