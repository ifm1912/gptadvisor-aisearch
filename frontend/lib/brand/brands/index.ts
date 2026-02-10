import type { BrandSeed, BrandConfig } from "../types";
import { generateBrand } from "../generator";
import { santanderSeed } from "./santander";
import { bankinterSeed } from "./bankinter";

export const brandSeeds: Record<string, BrandSeed> = {
  santander: santanderSeed,
  bankinter: bankinterSeed,
};

export const brands: Record<string, BrandConfig> = Object.fromEntries(
  Object.entries(brandSeeds).map(([id, seed]) => [id, generateBrand(seed)])
);
