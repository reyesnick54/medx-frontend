import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, useApp } from '@medx/app-kit';
import {
  parseInteractionPhenotypes,
  type IntegrativeAssessmentsResponse,
  type InteractionScreenResponse,
  type PgxProfileResponse,
  type PgxRecommendation,
  type ReconcileActionRequest,
  type ReconciliationView,
} from './guards';

export function useReconciliation(patientId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['medications', patientId, 'reconciliation'],
    queryFn: () =>
      unwrap(
        api.GET('/api/medical/med_rec/patients/{patient_id}/reconciliation', {
          params: { path: { patient_id: patientId } },
        }),
      ) as Promise<ReconciliationView>,
    enabled: Boolean(patientId),
  });
}

export function useInteractionPhenotypes(patientId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['medications', patientId, 'pgx-interaction-phenotypes'],
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medical/pgx/patients/{patient_ref}/interaction-phenotypes', {
          params: { path: { patient_ref: patientId } },
        }),
      );
      return parseInteractionPhenotypes(raw) ?? { patient_ref: patientId, phenotypes: {}, draft_notice: '' };
    },
    enabled: Boolean(patientId),
  });
}

export function useInteractionScreen(patientId: string, items: string[], phenotypes: Record<string, string>) {
  const { api } = useApp();
  const itemsKey = items.join('\0');
  const phenoKey = JSON.stringify(phenotypes);
  return useQuery({
    queryKey: ['medications', patientId, 'interactions', itemsKey, phenoKey],
    queryFn: () =>
      unwrap(
        api.POST('/api/medical/interactions/screen', {
          body: { items, phenotypes, patient_ref: patientId },
        }),
      ) as Promise<InteractionScreenResponse>,
    enabled: Boolean(patientId) && items.length > 0,
  });
}

export function usePgxProfile(patientId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['medications', patientId, 'pgx-profile'],
    queryFn: () =>
      unwrap(
        api.GET('/api/medical/pgx/patients/{patient_ref}/profile', {
          params: { path: { patient_ref: patientId } },
        }),
      ) as Promise<PgxProfileResponse>,
    enabled: Boolean(patientId),
  });
}

export function useIntegrativeAssessments(patientId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['medications', patientId, 'integrative'],
    queryFn: () =>
      unwrap(
        api.GET('/api/medical/integrative/assessments/{patient_ref}', {
          params: { path: { patient_ref: patientId } },
        }),
      ) as Promise<IntegrativeAssessmentsResponse>,
    enabled: Boolean(patientId),
  });
}

export type ReconcilePayload = Omit<ReconcileActionRequest, 'patient_id'>;

export function useReconcileMutation(patientId: string) {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ReconcilePayload) =>
      unwrap(
        api.POST('/api/medical/med_rec/patients/{patient_id}/reconcile', {
          params: { path: { patient_id: patientId } },
          body: { ...body, patient_id: patientId },
        }),
      ) as Promise<ReconciliationView>,
    onSuccess: (view) => {
      qc.setQueryData(['medications', patientId, 'reconciliation'], view);
    },
  });
}

export function usePgxRecommendMutation(patientId: string) {
  const { api } = useApp();
  return useMutation({
    mutationFn: (body: { gene: string; phenotype: string; drug: string }) =>
      unwrap(
        api.POST('/api/medical/pgx/recommend', {
          body: { patient_ref: patientId, ...body },
        }),
      ) as Promise<PgxRecommendation>,
  });
}

export function useMemoizedScreenItems(reconciliation: ReconciliationView | undefined) {
  return useMemo(() => reconciliation?.interaction_screen_items ?? [], [reconciliation?.interaction_screen_items]);
}