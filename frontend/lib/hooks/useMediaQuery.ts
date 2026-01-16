"use client";

import { useState, useEffect } from "react";

/**
 * Hook to detect media query matches.
 * Follows the shadcn/ui pattern for responsive components.
 *
 * @param query - CSS media query string (e.g., "(min-width: 768px)")
 * @returns boolean indicating if the media query matches
 *
 * @example
 * const isDesktop = useMediaQuery("(min-width: 768px)");
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    // Set initial value
    setMatches(media.matches);

    // Define listener
    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);

    // Add listener
    media.addEventListener("change", listener);

    // Cleanup
    return () => media.removeEventListener("change", listener);
  }, [query]);

  return matches;
}

/**
 * Convenience hook for mobile detection.
 * Mobile is defined as viewport < 768px (below md breakpoint).
 *
 * @returns true if viewport is mobile-sized
 */
export function useIsMobile(): boolean {
  return !useMediaQuery("(min-width: 768px)");
}

/**
 * Convenience hook for tablet detection.
 * Tablet is defined as 768px <= viewport < 1024px.
 *
 * @returns true if viewport is tablet-sized
 */
export function useIsTablet(): boolean {
  const isMd = useMediaQuery("(min-width: 768px)");
  const isLg = useMediaQuery("(min-width: 1024px)");
  return isMd && !isLg;
}

/**
 * Convenience hook for desktop detection.
 * Desktop is defined as viewport >= 1024px (lg breakpoint and above).
 *
 * @returns true if viewport is desktop-sized
 */
export function useIsDesktop(): boolean {
  return useMediaQuery("(min-width: 1024px)");
}
