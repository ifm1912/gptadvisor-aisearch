"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1";

interface LogoRegistry {
  companies: Record<string, string>;
  funds: Record<string, string>;
}

const EMPTY: LogoRegistry = { companies: {}, funds: {} };

const LogoRegistryContext = createContext<LogoRegistry>(EMPTY);

export function LogoRegistryProvider({ children }: { children: ReactNode }) {
  const [registry, setRegistry] = useState<LogoRegistry>(EMPTY);

  useEffect(() => {
    fetch(`${API_BASE}/logos/registry`)
      .then((r) => (r.ok ? r.json() : EMPTY))
      .then(setRegistry)
      .catch(() => {});
  }, []);

  return (
    <LogoRegistryContext.Provider value={registry}>
      {children}
    </LogoRegistryContext.Provider>
  );
}

export function useLogoRegistry(): LogoRegistry {
  return useContext(LogoRegistryContext);
}
