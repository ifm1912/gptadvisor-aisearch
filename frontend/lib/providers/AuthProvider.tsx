"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/stores/auth-store";
import { DEMO_USER } from "@/data/mock/ai-etf-demo";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setLoading, isLoading, isAuthenticated } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // In demo mode, set a fake user and skip API call
    if (isDemoMode) {
      setUser(DEMO_USER);
      return;
    }

    let cancelled = false;

    async function checkAuth() {
      try {
        const user = await api.auth.me();
        if (!cancelled) {
          setUser(user);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
          if (!pathname.startsWith("/login")) {
            router.replace("/login");
          }
        }
      }
    }

    checkAuth();

    return () => {
      cancelled = true;
    };
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redirect to login if not authenticated (after initial check) — skip in demo mode
  useEffect(() => {
    if (isDemoMode) return;
    if (!isLoading && !isAuthenticated && !pathname.startsWith("/login")) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  // In demo mode, always render children
  if (isDemoMode) {
    return <>{children}</>;
  }

  // Show loading spinner during initial auth check
  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background-app">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // Render children on login page or when authenticated
  if (!pathname.startsWith("/login") && !isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
