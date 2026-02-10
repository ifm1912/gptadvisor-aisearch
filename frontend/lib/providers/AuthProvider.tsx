"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/stores/auth-store";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setLoading, isLoading, isAuthenticated } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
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

  // Redirect to login if not authenticated (after initial check)
  useEffect(() => {
    if (!isLoading && !isAuthenticated && !pathname.startsWith("/login")) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, pathname, router]);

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
