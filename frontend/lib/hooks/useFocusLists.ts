"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { FocusListSummary } from "@/types/focus-list";

const LISTS_KEY = ["focus-lists"] as const;

export function useFocusLists() {
  return useQuery({
    queryKey: LISTS_KEY,
    queryFn: () => api.focusLists.list(),
  });
}

export function useFocusListInstruments(name: string | null) {
  return useQuery({
    queryKey: ["focus-lists", name, "instruments"],
    queryFn: () => api.focusLists.getInstruments(name!),
    enabled: !!name,
  });
}

export function useInstrumentFocusLists(instrumentId: string | null) {
  return useQuery({
    queryKey: ["focus-lists", "instrument", instrumentId],
    queryFn: () => api.focusLists.getListsForInstrument(instrumentId!),
    enabled: !!instrumentId,
  });
}

export function useAddInstrumentsToFocusList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ name, instrumentIds }: { name: string; instrumentIds: string[] }) =>
      api.focusLists.addInstruments(name, instrumentIds),
    onMutate: async ({ name, instrumentIds }) => {
      // Cancel outgoing refetches so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: LISTS_KEY });

      // Optimistic update: for each instrument, add the list name
      for (const id of instrumentIds) {
        const instrKey = ["focus-lists", "instrument", id];
        await queryClient.cancelQueries({ queryKey: instrKey });
        queryClient.setQueryData<string[]>(instrKey, (old) =>
          old ? (old.includes(name) ? old : [...old, name]) : [name]
        );
      }

      // Optimistic update: add/increment in the lists summary
      queryClient.setQueryData<FocusListSummary[]>(LISTS_KEY, (old) => {
        if (!old) return [{ name, instrumentCount: instrumentIds.length }];
        const existing = old.find((l) => l.name === name);
        if (existing) {
          return old.map((l) =>
            l.name === name
              ? { ...l, instrumentCount: l.instrumentCount + instrumentIds.length }
              : l
          );
        }
        return [...old, { name, instrumentCount: instrumentIds.length }];
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["focus-lists"] });
      // Refresh search results after backend materialized view updates (~3s)
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["search"] });
      }, 3000);
    },
  });
}

export function useRemoveInstrumentsFromFocusList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ name, instrumentIds }: { name: string; instrumentIds: string[] }) =>
      api.focusLists.removeInstruments(name, instrumentIds),
    onMutate: async ({ name, instrumentIds }) => {
      await queryClient.cancelQueries({ queryKey: LISTS_KEY });

      // Optimistic update: for each instrument, remove the list name
      for (const id of instrumentIds) {
        const instrKey = ["focus-lists", "instrument", id];
        await queryClient.cancelQueries({ queryKey: instrKey });
        queryClient.setQueryData<string[]>(instrKey, (old) =>
          old ? old.filter((n) => n !== name) : []
        );
      }

      // Optimistic update: decrement/remove from lists summary
      queryClient.setQueryData<FocusListSummary[]>(LISTS_KEY, (old) => {
        if (!old) return [];
        return old
          .map((l) =>
            l.name === name
              ? { ...l, instrumentCount: l.instrumentCount - instrumentIds.length }
              : l
          )
          .filter((l) => l.instrumentCount > 0);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["focus-lists"] });
      // Refresh search results after backend materialized view updates (~3s)
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["search"] });
      }, 3000);
    },
  });
}

export function useRenameFocusList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ oldName, newName }: { oldName: string; newName: string }) =>
      api.focusLists.rename(oldName, newName),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["focus-lists"] });
    },
  });
}

export function useDeleteFocusList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.focusLists.delete(name),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["focus-lists"] });
    },
  });
}
