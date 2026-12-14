import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, unwrap, useApp } from '@medx/app-kit';
import type { FollowUpWorkflowActionRequest } from './actions';
import {
  parseFollowUpInbox,
  parseImagingSearch,
  parseObligationEnvelope,
  parseTeamInbox,
  type FollowUpInbox,
  type ObligationDetail,
  type TeamInbox,
} from './guards';

export type InboxScope = 'mine' | 'team' | 'overdue';

export const followUpsKey = ['followups'] as const;

export function inboxQueryKey(scope: InboxScope, patientId?: string) {
  return [...followUpsKey, 'inbox', scope, patientId ?? ''] as const;
}

export function obligationKey(obligationId: string) {
  return [...followUpsKey, 'obligation', obligationId] as const;
}

export function imagingKey(patientId: string) {
  return [...followUpsKey, 'imaging', patientId] as const;
}

export function useFollowUpInbox(scope: InboxScope, patientId?: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: inboxQueryKey(scope, patientId),
    queryFn: async (): Promise<FollowUpInbox | TeamInbox> => {
      if (scope === 'team') {
        const raw = await unwrap(api.GET('/api/medx/workflow/follow-up/team-inbox'));
        return parseTeamInbox(raw);
      }
      const raw = await unwrap(
        api.GET('/api/medx/workflow/follow-up/inbox', {
          params: {
            query: {
              role: 'clinician',
              patient_id: patientId ?? null,
              overdue_only: scope === 'overdue',
            },
          },
        }),
      );
      return parseFollowUpInbox(raw);
    },
  });
}

export function useObligation(obligationId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: obligationKey(obligationId),
    enabled: Boolean(obligationId),
    queryFn: async (): Promise<ObligationDetail> => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/follow-up/obligations/{obligation_id}', {
          params: { path: { obligation_id: obligationId } },
        }),
      );
      return parseObligationEnvelope(raw);
    },
  });
}

export function useImagingStudies(patientId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: imagingKey(patientId),
    enabled: Boolean(patientId),
    queryFn: async () => {
      const raw = await unwrap(
        api.POST('/api/medx/workflow/imaging/interop/dicomweb/studies/search', {
          body: { patient_id: patientId, source_system: 'synthetic-radiology-pacs', use_recorded_fixture: true },
        }),
      );
      return parseImagingSearch(raw);
    },
  });
}

export function useImagingEpisode(episodeId: string | undefined) {
  const { api } = useApp();
  return useQuery({
    queryKey: [...followUpsKey, 'imaging-episode', episodeId ?? ''],
    enabled: Boolean(episodeId),
    queryFn: async () => unwrap(api.GET('/api/medx/workflow/operational/imaging/episodes/{episode_id}', { params: { path: { episode_id: episodeId! } } })),
  });
}

export type ActionResult = { ok: true } | { ok: false; conflict: true };

export function useFollowUpAction() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: FollowUpWorkflowActionRequest): Promise<ActionResult> => {
      try {
        await unwrap(api.POST('/api/medx/workflow/follow-up/actions', { body: body as never }));
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) return { ok: false, conflict: true };
        throw err;
      }
    },
    onSuccess: async (result, body) => {
      if (!result.ok) return;
      await qc.invalidateQueries({ queryKey: followUpsKey });
      if (body.obligation_id) {
        await qc.invalidateQueries({ queryKey: obligationKey(body.obligation_id) });
      }
    },
  });
}

export function useSummaryDraftCreate() {
  const { api } = useApp();
  return useMutation({
    mutationFn: async (body: {
      case_id: string;
      obligation_id: string;
      destination_id: string;
      checkpoint_id?: string | null;
    }) => unwrap(api.POST('/api/medx/workflow/follow-up/summary-export/drafts', { body })),
  });
}

export function useSummaryDraftPreview(draftId: string | undefined, draftVersion: number | undefined) {
  const { api } = useApp();
  return useQuery({
    queryKey: [...followUpsKey, 'summary-preview', draftId, draftVersion],
    enabled: Boolean(draftId),
    queryFn: async () =>
      unwrap(
        api.GET('/api/medx/workflow/follow-up/summary-export/drafts/{draft_id}/preview', {
          params: {
            path: { draft_id: draftId! },
            query: draftVersion ? { draft_version: draftVersion } : {},
          },
        }),
      ),
  });
}

export function useSummaryDraftApprove() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      draftId: string;
      draft_version: number;
      destination_id: string;
      case_checkpoint_id: string;
      case_id: string;
    }) =>
      unwrap(
        api.POST('/api/medx/workflow/follow-up/summary-export/drafts/{draft_id}/approve', {
          params: { path: { draft_id: args.draftId } },
          body: {
            draft_version: args.draft_version,
            destination_id: args.destination_id,
            case_checkpoint_id: args.case_checkpoint_id,
            case_id: args.case_id,
          },
        }),
      ),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: followUpsKey });
    },
  });
}

export function useOhifHandoff() {
  const { api } = useApp();
  return useMutation({
    mutationFn: async (body: { patient_id: string; study_instance_uid: string }) =>
      unwrap(
        api.POST('/api/medx/workflow/imaging/interop/ohif/handoff', {
          body: { ...body, source_system: 'synthetic-radiology-pacs' },
        }),
      ),
  });
}