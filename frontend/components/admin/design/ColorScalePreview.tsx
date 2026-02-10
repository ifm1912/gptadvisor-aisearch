"use client";

import { useMemo } from "react";
import { generateBrand } from "@/lib/brand/generator";
import type { BrandSeed } from "@/lib/brand/types";

interface ColorScalePreviewProps {
  primaryColor: string;
  secondaryColor: string;
}

const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

export function ColorScalePreview({ primaryColor, secondaryColor }: ColorScalePreviewProps) {
  const scale = useMemo(() => {
    const seed: BrandSeed = {
      id: "_preview",
      name: "Preview",
      primaryColor,
      secondaryColor,
      logo: { src: "", width: 0, height: 0, alt: "" },
      favicon: "",
    };
    const config = generateBrand(seed);
    return config.colors.primary;
  }, [primaryColor, secondaryColor]);

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-gray-700">Escala generada</label>
      <div className="flex gap-1">
        {SCALE_STEPS.map((step) => (
          <div key={step} className="flex flex-col items-center gap-1">
            <div
              className="h-8 w-8 rounded-md border border-gray-200 sm:h-10 sm:w-10"
              style={{ backgroundColor: scale[step] }}
              title={`${step}: ${scale[step]}`}
            />
            <span className="text-[10px] text-gray-400">{step}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
