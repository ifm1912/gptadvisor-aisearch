"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchStore } from "@/lib/store";
import {
  saveSession,
  loadSession,
  type SearchSession,
} from "@/lib/search-session";

const DEBOUNCE_MS = 500;
const SESSION_VERSION = 1;

const SESSION_KEYS = [
  "querySpec",
  "quickSearchTerm",
  "aiMessage",
  "followUps",
  "userQuery",
  "conversationHistory",
  "searchDescription",
] as const;

type SessionSlice = Pick<
  ReturnType<typeof useSearchStore.getState>,
  (typeof SESSION_KEYS)[number]
>;

function pickSessionFields(state: ReturnType<typeof useSearchStore.getState>): SessionSlice {
  return {
    querySpec: state.querySpec,
    quickSearchTerm: state.quickSearchTerm,
    aiMessage: state.aiMessage,
    followUps: state.followUps,
    userQuery: state.userQuery,
    conversationHistory: state.conversationHistory,
    searchDescription: state.searchDescription,
  };
}

function sliceToSession(id: string, slice: SessionSlice, now: number): SearchSession {
  const { columns: _columns, ...querySpecWithoutColumns } = slice.querySpec;
  return {
    _version: SESSION_VERSION,
    id,
    createdAt: now,
    updatedAt: now,
    querySpec: querySpecWithoutColumns,
    quickSearchTerm: slice.quickSearchTerm,
    aiMessage: slice.aiMessage,
    followUps: slice.followUps,
    userQuery: slice.userQuery,
    conversationHistory: slice.conversationHistory,
    searchDescription: slice.searchDescription,
  };
}

function shallowEqual(a: SessionSlice, b: SessionSlice): boolean {
  for (const key of SESSION_KEYS) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

export function useSearchSession(sessionId: string): { isLoaded: boolean } {
  const [isLoaded, setIsLoaded] = useState(false);
  const sessionIdRef = useRef(sessionId);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSliceRef = useRef<SessionSlice | null>(null);

  const flushPending = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
      // Save current state under current session
      const slice = pickSessionFields(useSearchStore.getState());
      const now = Date.now();
      const existing = loadSession(sessionIdRef.current);
      saveSession({
        ...sliceToSession(sessionIdRef.current, slice, now),
        createdAt: existing?.createdAt ?? now,
      });
    }
  }, []);

  useEffect(() => {
    // Flush outgoing session if sessionId changed
    if (sessionIdRef.current !== sessionId) {
      flushPending();
    }
    sessionIdRef.current = sessionId;

    // Load session
    const session = loadSession(sessionId);
    const store = useSearchStore.getState();

    if (session) {
      store.resetToSession(session);
    } else {
      store.resetToEmpty();
    }

    lastSliceRef.current = pickSessionFields(useSearchStore.getState());
    setIsLoaded(true);

    // Subscribe to store changes
    const unsub = useSearchStore.subscribe((state) => {
      const slice = pickSessionFields(state);
      if (lastSliceRef.current && shallowEqual(lastSliceRef.current, slice)) {
        return;
      }
      lastSliceRef.current = slice;

      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const now = Date.now();
        const existing = loadSession(sessionIdRef.current);
        saveSession({
          ...sliceToSession(sessionIdRef.current, slice, now),
          createdAt: existing?.createdAt ?? now,
        });
      }, DEBOUNCE_MS);
    });

    return () => {
      unsub();
      flushPending();
    };
  }, [sessionId, flushPending]);

  return { isLoaded };
}
