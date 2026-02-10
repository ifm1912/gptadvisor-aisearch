"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import type { FundCardData } from "@/types/api";

export function useGetFundsByIds(fundIds: string[]) {
  const [funds, setFunds] = useState<FundCardData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function fetchFunds() {
      // Ensure fundIds is a non-empty array of strings
      if (!fundIds || fundIds.length === 0 || !fundIds.every(id => typeof id === 'string')) {
        setFunds([]);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // The API function expects an array of strings
        const response = await api.getFundsByIds(fundIds);
        setFunds(response.funds);
      } catch (err) {
        console.error("Failed to fetch funds by IDs:", err);
        setError(err instanceof Error ? err : new Error("Failed to fetch funds"));
        setFunds([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchFunds();
    // Using a stringified version of fundIds to prevent unnecessary re-renders
  }, [JSON.stringify(fundIds)]);

  return { funds, isLoading, error };
}
