"use client";

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "gptadvisor_recently_viewed";
const MAX_ITEMS = 10;
const DISPLAY_ITEMS = 5;

interface RecentlyViewedState {
  fundIds: string[];  // UUID strings
  isLoaded: boolean;
}

/**
 * Hook for managing recently viewed funds in localStorage.
 *
 * - Stores up to 10 fund IDs in localStorage
 * - Returns only the 5 most recent for display
 * - Handles SSR safely (only accesses localStorage on client)
 */
export function useRecentlyViewed() {
  const [state, setState] = useState<RecentlyViewedState>({
    fundIds: [],
    isLoaded: false,
  });

  // Load from localStorage on mount (client-side only)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setState({
            fundIds: parsed.filter((id): id is string => typeof id === "string"),
            isLoaded: true,
          });
          return;
        }
      }
    } catch (e) {
      console.warn("Failed to load recently viewed:", e);
    }
    setState({ fundIds: [], isLoaded: true });
  }, []);

  /**
   * Add a fund to recently viewed list.
   * If already exists, moves it to the front.
   */
  const addFund = useCallback((id: string) => {
    setState((prev) => {
      // Remove if already exists, then add to front
      const filtered = prev.fundIds.filter((fid) => fid !== id);
      const updated = [id, ...filtered].slice(0, MAX_ITEMS);

      // Persist to localStorage
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to save recently viewed:", e);
      }

      return { ...prev, fundIds: updated };
    });
  }, []);

  /**
   * Clear all recently viewed funds.
   */
  const clearAll = useCallback(() => {
    setState((prev) => ({ ...prev, fundIds: [] }));
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn("Failed to clear recently viewed:", e);
    }
  }, []);

  return {
    /** Fund IDs for display (max 5) */
    fundIds: state.fundIds.slice(0, DISPLAY_ITEMS),
    /** All stored fund IDs (max 10) */
    allFundIds: state.fundIds,
    /** Whether localStorage has been loaded */
    isLoaded: state.isLoaded,
    /** Whether there are any recently viewed funds */
    hasRecentlyViewed: state.fundIds.length > 0,
    /** Add a fund to recently viewed */
    addFund,
    /** Clear all recently viewed */
    clearAll,
  };
}
