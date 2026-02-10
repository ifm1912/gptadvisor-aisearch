"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, APIError } from "@/lib/api";
import { useAuthStore } from "@/lib/stores/auth-store";
import type { ChangePasswordRequest } from "@/types/auth";

export function useAuth() {
  return useAuthStore((s) => ({
    user: s.user,
    isAuthenticated: s.isAuthenticated,
    isLoading: s.isLoading,
  }));
}

export function useLogin() {
  const { setUser } = useAuthStore();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.auth.login({ email, password });
      setUser(response.user);
      router.replace("/");
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError("Error de conexión");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { login, isLoading, error };
}

export function useLogout() {
  const { logout: clearAuth } = useAuthStore();
  const router = useRouter();

  const logout = async () => {
    try {
      await api.auth.logout();
    } catch {
      // Ignore errors on logout
    }
    clearAuth();
    router.replace("/login");
  };

  return { logout };
}

export function useChangePassword() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const changePassword = async (data: ChangePasswordRequest) => {
    setIsLoading(true);
    setError(null);
    setSuccess(false);
    try {
      await api.auth.changePassword(data);
      setSuccess(true);
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError("Error de conexión");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { changePassword, isLoading, error, success };
}
