import type { BrandSeed, BrandConfig } from "../types";
import { generateBrand } from "../generator";
import { santanderSeed } from "./santander";
import { bankinterSeed } from "./bankinter";
import { myinvestorSeed } from "./myinvestor";

export const brandSeeds: Record<string, BrandSeed> = {
  santander: santanderSeed,
  bankinter: bankinterSeed,
  myinvestor: myinvestorSeed,
};

export const brands: Record<string, BrandConfig> = Object.fromEntries(
  Object.entries(brandSeeds).map(([id, seed]) => [id, generateBrand(seed)])
);
