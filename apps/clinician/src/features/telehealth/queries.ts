import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, unwrap, useApp } from '@medx/app-kit';
import { fetchWorklist } from '../worklist/worklistSource';
import {
  attachVisitIds,
  parseAfterVisitSummary,
  parseCompliance,
  parseVisitBrief,
  parseVisitDetail,
  parseVisitNote,
  type AfterVisitSummary,
  type ComplianceEvaluation,
  type TelehealthWorklistItem,
  type VisitBrief,
  type VisitDetail,
  type VisitNote,
} from './guards';
import { fetchJoinToken, joinTokenUsesDemoContract } from './joinToken';
import type { TelehealthJoinToken } from './guards';
import { todayIsoDate } from './format';

export interface TelehealthListData {
  items: TelehealthWorklistItem[];
  date: string;
  demoVisitIds: boolean;
}

export function useTelehealthWorklist(date: string = todayIsoDate()) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['telehealth', 'worklist', date],
    queryFn: async (): Promise<TelehealthListData> => {
      const worklist = await fetchWorklist(api, date);
      const tele = worklist.items.filter((i) => i.channel === 'telehealth');
      const { items, demoVisitIds } = attachVisitIds({ ...worklist, items: tele });
      return { items, date: worklist.date, demoVisitIds };
    },
  });
}

export function useTelehealthVisit(visitId: string | undefined) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['telehealth', 'visit', visitId],
    enabled: !!visitId,
    queryFn: async (): Promise<VisitDetail> => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/telehealth/visits/{visit_id}', { params: { path: { visit_id: visitId! } } }),
      );
      return parseVisitDetail(raw);
    },
  });
}

export function useVisitBrief(visitId: string | undefined) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['telehealth', 'brief', visitId],
    enabled: !!visitId,
    queryFn: async (): Promise<VisitBrief> => {
      const raw = await unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/brief', { params: { path: { visit_id: visitId! } } }),
      );
      return parseVisitBrief(raw);
    },
  });
}

export function useComplianceCheck(visit: VisitDetail | undefined, evaluationDate: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['telehealth', 'compliance', visit?.visit_id, evaluationDate],
    enabled: !!visit,
    queryFn: async (): Promise<ComplianceEvaluation> => {
      const raw = await unwrap(
        api.POST('/api/medx/workflow/telehealth/compliance/evaluate', {
          body: {
            evaluation_date: evaluationDate,
            jurisdiction: 'US',
            visit_type: visit!.visit_type,
          },
        }),
      );
      return parseCompliance(raw);
    },
  });
}

export function useJoinToken(visitId: string | undefined, enabled: boolean) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['telehealth', 'join-token', visitId],
    enabled: !!visitId && enabled,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<{ token: TelehealthJoinToken; demoContract: boolean }> => ({
      token: await fetchJoinToken(api, visitId!),
      demoContract: joinTokenUsesDemoContract(),
    }),
  });
}

export function useAmbientNote(visitId: string | undefined, enabled: boolean) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['telehealth', 'ambient-note', visitId],
    enabled: !!visitId && enabled,
    retry: false,
    queryFn: async (): Promise<VisitNote | null> => {
      try {
        const raw = await unwrap(
          api.GET('/api/medx/workflow/telehealth/visits/{visit_id}/ambient/note', {
            params: { path: { visit_id: visitId! } },
          }),
        );
        return parseVisitNote(raw);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
  });
}

export function useAmbientTranscribe() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      visitId,
      tenantId,
      patientId,
      audio,
    }: {
      visitId: string;
      tenantId: string;
      patientId: string;
      audio: Blob;
    }) => {
      const form = new FormData();
      form.append('audio', audio, 'ambient.wav');
      return unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/ambient/transcribe', {
          params: {
            path: { visit_id: visitId },
            query: { tenant_id: tenantId, patient_id: patientId, speaker_labels: true, retention_seconds: 0 },
          },
          // OpenAPI types expect a string path; runtime uses multipart FormData.
          body: form as unknown as { audio: string },
        }),
      );
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['telehealth', 'ambient-note', vars.visitId] });
    },
  });
}

export function useNoteEdit() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ visitId, edits }: { visitId: string; edits: Record<string, string> }) => {
      const raw = await unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/ambient/note/edit', {
          params: { path: { visit_id: visitId } },
          body: { edits },
        }),
      );
      return parseVisitNote(raw);
    },
    onSuccess: (note) => {
      void qc.setQueryData(['telehealth', 'ambient-note', note.visit_id], note);
    },
  });
}

export function useNoteSignOff() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ visitId, clinicianId }: { visitId: string; clinicianId: string }) => {
      const raw = await unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/ambient/note/sign-off', {
          params: { path: { visit_id: visitId } },
          body: { clinician_id: clinicianId },
        }),
      );
      return parseVisitNote(raw);
    },
    onSuccess: (note) => {
      void qc.setQueryData(['telehealth', 'ambient-note', note.visit_id], note);
      void qc.invalidateQueries({ queryKey: ['telehealth', 'visit', note.visit_id] });
    },
  });
}

export function useStartRecording() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ visitId, tenantId, patientId }: { visitId: string; tenantId: string; patientId: string }) =>
      unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/recording/start', {
          params: { path: { visit_id: visitId }, query: { tenant_id: tenantId, patient_id: patientId } },
        }),
      ),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['telehealth', 'visit', vars.visitId] });
    },
  });
}

export function useAvsSignOff() {
  const { api } = useApp();
  return useMutation({
    mutationFn: async ({
      visitId,
      clinicianId,
      locale,
    }: {
      visitId: string;
      clinicianId: string;
      locale: string;
    }): Promise<AfterVisitSummary> => {
      const raw = await unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/avs/sign-off', {
          params: { path: { visit_id: visitId } },
          body: { clinician_id: clinicianId, locale },
        }),
      );
      return parseAfterVisitSummary(raw);
    },
  });
}

export function useAvsRelease() {
  const { api } = useApp();
  return useMutation({
    mutationFn: async ({ visitId, locale }: { visitId: string; locale: string }): Promise<AfterVisitSummary> => {
      const raw = await unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/avs/release', {
          params: { path: { visit_id: visitId }, query: { locale } },
        }),
      );
      return parseAfterVisitSummary(raw);
    },
  });
}

export function useCompleteVisit() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (visitId: string) =>
      unwrap(api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/complete', { params: { path: { visit_id: visitId } } })),
    onSuccess: (_data, visitId) => {
      void qc.invalidateQueries({ queryKey: ['telehealth', 'visit', visitId] });
      void qc.invalidateQueries({ queryKey: ['telehealth', 'worklist'] });
    },
  });
}