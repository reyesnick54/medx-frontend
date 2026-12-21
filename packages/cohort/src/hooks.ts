import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { COHORT_BASE, cohortFetch } from './client';
import type {
  CohortResponse,
  InteractionAgent,
  InteractionResult,
  PatientRecordResponse,
  PrecisionResponse,
  ReportCategory,
  ReportedEntry,
  ReportedResponse,
  ReportSubmission,
  CindyReply,
} from './types';

export const cohortKeys = {
  all: ['cohort'] as const,
  list: () => ['cohort', 'list'] as const,
  patient: (id: string) => ['cohort', 'patient', id] as const,
  reported: (id: string, category?: string) => ['cohort', 'reported', id, category ?? 'all'] as const,
  precision: (id: string) => ['cohort', 'precision', id] as const,
  agents: () => ['cohort', 'agents'] as const,
  me: () => ['cohort', 'me'] as const,
};

/** True for ids of the synthetic demo cohort (p-…). */
export const isCohortPatientId = (id: string | undefined | null): boolean => typeof id === 'string' && /^p-[a-z]+$/.test(id);

export function useCohort() {
  return useQuery({
    queryKey: cohortKeys.list(),
    queryFn: () => cohortFetch<CohortResponse>(`${COHORT_BASE}/cohort`),
    staleTime: 30_000,
  });
}

export function usePatientRecord(id: string | undefined) {
  return useQuery({
    queryKey: cohortKeys.patient(id ?? ''),
    enabled: Boolean(id),
    queryFn: () => cohortFetch<PatientRecordResponse>(`${COHORT_BASE}/patients/${encodeURIComponent(id ?? '')}`),
    staleTime: 15_000,
  });
}

export function useReported(id: string | undefined, category?: ReportCategory) {
  return useQuery({
    queryKey: cohortKeys.reported(id ?? '', category),
    enabled: Boolean(id),
    queryFn: () => cohortFetch<ReportedResponse>(`${COHORT_BASE}/patients/${encodeURIComponent(id ?? '')}/reported${category ? `?category=${category}` : ''}`),
    // New patient-app entries should appear without a reload.
    refetchInterval: 15_000,
  });
}

export function usePrecision(id: string | undefined) {
  return useQuery({
    queryKey: cohortKeys.precision(id ?? ''),
    enabled: Boolean(id),
    queryFn: () => cohortFetch<PrecisionResponse>(`${COHORT_BASE}/patients/${encodeURIComponent(id ?? '')}/precision`),
    staleTime: 60_000,
  });
}

export function useInteractionAgents() {
  return useQuery({
    queryKey: cohortKeys.agents(),
    queryFn: () => cohortFetch<{ agents: InteractionAgent[] }>(`${COHORT_BASE}/interactions/agents`),
    staleTime: Infinity,
  });
}

export function useInteractionCheck(patientId: string | undefined, add: string[], exclude: string[]) {
  return useQuery({
    queryKey: ['cohort', 'interactions', patientId ?? '', [...add].sort().join(','), [...exclude].sort().join(',')],
    enabled: Boolean(patientId),
    queryFn: () =>
      cohortFetch<InteractionResult>(`${COHORT_BASE}/interactions/check`, {
        method: 'POST',
        body: { patient_id: patientId, add, exclude },
      }),
    placeholderData: (prev) => prev,
  });
}

export function useAskCindy() {
  return useMutation({
    mutationFn: (input: { message: string; patient_id: string | null }) =>
      cohortFetch<{ reply: CindyReply }>(`${COHORT_BASE}/cindy/ask`, {
        method: 'POST',
        body: input,
      }).then((r) => r.reply),
  });
}

export function useCindySuggestions(patientId: string | null) {
  return useQuery({
    queryKey: ['cohort', 'cindy-suggestions', patientId ?? 'all'],
    queryFn: () => cohortFetch<{ suggestions: string[] }>(`${COHORT_BASE}/cindy/suggestions${patientId ? `?patient_id=${patientId}` : ''}`).then((r) => r.suggestions),
    staleTime: 60_000,
  });
}

/** The patient app's own log (the signed-in demo patient). */
export function useMyReported() {
  return useQuery({
    queryKey: cohortKeys.me(),
    queryFn: () => cohortFetch<ReportedResponse>(`${COHORT_BASE}/me/reported`),
  });
}

export function useSubmitReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entry: ReportSubmission) => cohortFetch<{ entry: ReportedEntry; shared_with: string }>(`${COHORT_BASE}/me/reported`, { method: 'POST', body: entry }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: cohortKeys.all });
    },
  });
}
