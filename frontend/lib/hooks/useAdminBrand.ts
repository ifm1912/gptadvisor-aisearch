"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { BrandProfileCreate, BrandProfileUpdate } from "@/types/admin";

export function useAdminBrand() {
  return useQuery({
    queryKey: ["admin", "brand"],
    queryFn: () => api.admin.getBrand(),
  });
}

export function useSaveBrand() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { primaryColor: string; secondaryColor: string; logo?: { src: string; width: number; height: number } | null; favicon?: string | null }) =>
      api.admin.saveBrand(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "brand"] });
    },
  });
}

export function useUploadLogo() {
  return useMutation({
    mutationFn: (file: File) => api.admin.uploadLogo(file),
  });
}

export function useUploadFavicon() {
  return useMutation({
    mutationFn: (file: File) => api.admin.uploadFavicon(file),
  });
}

// ---------------------------------------------------------------------------
// Multi-profile hooks
// ---------------------------------------------------------------------------

export function useAdminProfiles() {
  return useQuery({
    queryKey: ["admin", "brand", "profiles"],
    queryFn: () => api.admin.listProfiles(),
  });
}

export function useCreateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BrandProfileCreate) => api.admin.createProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "brand", "profiles"] });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: BrandProfileUpdate }) =>
      api.admin.updateProfile(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "brand", "profiles"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "brand"] });
    },
  });
}

export function useDeleteProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.admin.deleteProfile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "brand", "profiles"] });
    },
  });
}

export function useActivateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.admin.activateProfile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "brand", "profiles"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "brand"] });
    },
  });
}

export function useUploadProfileLogo() {
  return useMutation({
    mutationFn: ({ profileId, file }: { profileId: string; file: File }) =>
      api.admin.uploadProfileLogo(profileId, file),
  });
}

export function useUploadProfileFavicon() {
  return useMutation({
    mutationFn: ({ profileId, file }: { profileId: string; file: File }) =>
      api.admin.uploadProfileFavicon(profileId, file),
  });
}
