import type { QuerySpec } from "@/types";
import type { ConversationTurn, FollowUpSuggestion } from "@/types/api";

const STORAGE_PREFIX = "gptadvisor_search_";
const MAX_SESSIONS = 20;
const SESSION_VERSION = 1;
const MAX_PERSISTED_TURNS = 3;

export interface SearchSession {
  _version: number;
  id: string;
  createdAt: number;
  updatedAt: number;
  // Search
  querySpec: Omit<QuerySpec, "columns">;
  quickSearchTerm: string;
  // AI
  aiMessage: string | null;
  followUps: FollowUpSuggestion[];
  userQuery: string | null;
  conversationHistory: ConversationTurn[];
  searchDescription: string | null;
}

function storageKey(id: string): string {
  return `${STORAGE_PREFIX}${id}`;
}

function isValidSession(data: unknown): data is SearchSession {
  if (!data || typeof data !== "object") return false;
  const s = data as Record<string, unknown>;
  return (
    s._version === SESSION_VERSION &&
    typeof s.id === "string" &&
    s.querySpec != null &&
    typeof s.querySpec === "object" &&
    (s.querySpec as Record<string, unknown>).base === "instruments" &&
    (s.querySpec as Record<string, unknown>).filters != null
  );
}

export function saveSession(session: SearchSession): boolean {
  const key = storageKey(session.id);
  const payload = {
    ...session,
    conversationHistory: session.conversationHistory.slice(-MAX_PERSISTED_TURNS),
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch (e) {
    if (e instanceof DOMException && e.name === "QuotaExceededError") {
      pruneOldSessions();
      try {
        localStorage.setItem(key, JSON.stringify(payload));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export function loadSession(id: string): SearchSession | null {
  try {
    const raw = localStorage.getItem(storageKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function deleteSession(id: string): void {
  try {
    localStorage.removeItem(storageKey(id));
  } catch {
    // ignore
  }
}

export function listSessions(): { id: string; updatedAt: number; description: string | null }[] {
  const sessions: { id: string; updatedAt: number; description: string | null }[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(STORAGE_PREFIX)) continue;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (isValidSession(parsed)) {
          sessions.push({
            id: parsed.id,
            updatedAt: parsed.updatedAt,
            description: parsed.searchDescription,
          });
        }
      } catch {
        // skip corrupt entries
      }
    }
  } catch {
    // ignore
  }
  return sessions.sort((a, b) => b.updatedAt - a.updatedAt);
}

function pruneOldSessions(): void {
  const sessions = listSessions();
  if (sessions.length <= MAX_SESSIONS) return;
  const toDelete = sessions.slice(MAX_SESSIONS);
  for (const s of toDelete) {
    deleteSession(s.id);
  }
}
