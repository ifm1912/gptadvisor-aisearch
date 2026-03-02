"use client";

import { useState } from "react";
import { cn, getInitials } from "@/lib/utils";

const SIZES = {
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
} as const;

interface InstrumentLogoProps {
  ticker: string | null | undefined;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}

function getLogoUrl(ticker: string): string {
  const baseTicker = ticker.split(" ")[0];
  return `https://financialmodelingprep.com/image-stock/${baseTicker}.png`;
}

export function InstrumentLogo({
  ticker,
  name,
  size = "md",
  className,
}: InstrumentLogoProps) {
  const [imgError, setImgError] = useState(false);

  if (ticker && !imgError) {
    return (
      <img
        src={getLogoUrl(ticker)}
        alt={name}
        className={cn(SIZES[size], "rounded object-contain shrink-0 bg-muted", className)}
        onError={() => setImgError(true)}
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
