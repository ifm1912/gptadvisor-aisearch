"use client";

import { useMemo } from "react";
import { generateBrand } from "@/lib/brand/generator";
import type { BrandSeed } from "@/lib/brand/types";
import { useTranslation } from "@/lib/i18n";

interface BrandPreviewCardProps {
  primaryColor: string;
  secondaryColor: string;
  logoSrc?: string | null;
}

export function BrandPreviewCard({ primaryColor, secondaryColor, logoSrc }: BrandPreviewCardProps) {
  const { t } = useTranslation();
  const config = useMemo(() => {
    const seed: BrandSeed = {
      id: "_preview",
      name: "Preview",
      primaryColor,
      secondaryColor,
      logo: { src: logoSrc || "", width: 120, height: 28, alt: "Logo" },
      favicon: "",
    };
    return generateBrand(seed);
  }, [primaryColor, secondaryColor, logoSrc]);

  const p = config.colors.primary;
  const a = config.colors.accent;

  const resolvedLogo = logoSrc
    ? logoSrc.startsWith("/static/")
      ? `${process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") ?? ""}${logoSrc}`
      : logoSrc
    : null;

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-gray-700">{t("admin.preview")}</label>
      <div className="overflow-hidden rounded-xl border border-gray-200">
        {/* Header */}
        <div
          className="flex h-14 items-center justify-between px-4"
          style={{ backgroundColor: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}
        >
          <div className="flex items-center gap-3">
            {resolvedLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resolvedLogo} alt="Logo" className="h-7 object-contain" />
            ) : (
              <div
                className="h-7 w-24 rounded"
                style={{ backgroundColor: p[100] }}
              />
            )}
          </div>
          <button
            type="button"
            className="rounded-lg px-4 py-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: p.DEFAULT }}
          >
            {t("admin.search")}
          </button>
        </div>

        {/* Body */}
        <div className="bg-gray-50 p-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: p.DEFAULT }}
              />
              <div className="h-3 w-40 rounded" style={{ backgroundColor: p[200] }} />
            </div>
            <div className="flex items-center gap-2">
              <div
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: a.DEFAULT }}
              />
              <div className="h-3 w-32 rounded" style={{ backgroundColor: "#E5E7EB" }} />
            </div>
            <div className="flex items-center gap-2">
              <div
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: p[400] }}
              />
              <div className="h-3 w-36 rounded" style={{ backgroundColor: p[100] }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
