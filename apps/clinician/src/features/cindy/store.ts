import { useCallback, useSyncExternalStore } from 'react';
import { COHORT_BASE, cohortFetch, type CindyReply, type CindySource } from '@medx/cohort';

export interface CindyMessage {
  id: string;
  role: 'user' | 'cindy';
  text: string;
  sources?: CindySource[];
  suggestions?: string[];
  patientName?: string;
  error?: boolean;
}

interface State {
  conversations: Record<string, CindyMessage[]>;
  pending: Record<string, boolean>;
  dockOpen: boolean;
}

// One in-memory store shared by the dock and the full Cindy page (per browser tab, cleared on reload).
let state: State = { conversations: {}, pending: {}, dockOpen: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const keyFor = (patientId: string | null) => patientId ?? 'all';
let seq = 0;
const nextId = () => `m${Date.now().toString(36)}${(seq += 1)}`;

export async function sendToCindy(patientId: string | null, text: string) {
  const key = keyFor(patientId);
  const trimmed = text.trim();
  if (!trimmed || state.pending[key]) return;
  const userMsg: CindyMessage = { id: nextId(), role: 'user', text: trimmed };
  set({
    conversations: {
      ...state.conversations,
      [key]: [...(state.conversations[key] ?? []), userMsg],
    },
    pending: { ...state.pending, [key]: true },
  });
  try {
    const { reply } = await cohortFetch<{ reply: CindyReply }>(`${COHORT_BASE}/cindy/ask`, { method: 'POST', body: { message: trimmed, patient_id: patientId } });
    const msg: CindyMessage = {
      id: nextId(),
      role: 'cindy',
      text: reply.text,
      sources: reply.sources,
      suggestions: reply.suggestions,
      patientName: reply.patient_name,
    };
    set({
      conversations: {
        ...state.conversations,
        [key]: [...(state.conversations[key] ?? []), msg],
      },
    });
  } catch {
    const msg: CindyMessage = {
      id: nextId(),
      role: 'cindy',
      text: 'I could not reach the MEDX record just now. Please try again.',
      error: true,
    };
    set({
      conversations: {
        ...state.conversations,
        [key]: [...(state.conversations[key] ?? []), msg],
      },
    });
  } finally {
    set({ pending: { ...state.pending, [key]: false } });
  }
}

export function clearConversation(patientId: string | null) {
  const conversations = { ...state.conversations };
  delete conversations[keyFor(patientId)];
  set({ conversations });
}

export function useCindyConversation(patientId: string | null) {
  const key = keyFor(patientId);
  const messages = useSyncExternalStore(subscribe, () => state.conversations[key] ?? EMPTY);
  const pending = useSyncExternalStore(subscribe, () => Boolean(state.pending[key]));
  const send = useCallback((text: string) => sendToCindy(patientId, text), [patientId]);
  return { messages, pending, send, clear: () => clearConversation(patientId) };
}

export function useDockOpen(): [boolean, (open: boolean) => void] {
  const open = useSyncExternalStore(subscribe, () => state.dockOpen);
  return [open, (o: boolean) => set({ dockOpen: o })];
}

const EMPTY: CindyMessage[] = [];
