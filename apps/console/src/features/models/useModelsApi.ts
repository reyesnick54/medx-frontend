import { ApiError, unwrap, useApp } from '@medx/app-kit';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  parseOversightRow,
  parseRegistryModel,
  parseSourceAdapter,
  type ChangeRequestCreate,
  type ChangeRequestView,
  type MonitoringDashboard,
  type OversightRow,
  type RegistrySnapshot,
} from './types';

export function useRegistryQuery() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['console', 'registry'],
    queryFn: async (): Promise<RegistrySnapshot> => {
      const raw = await unwrap(api.GET('/api/medx/registry'));
      const models = (Array.isArray(raw.models) ? raw.models : [])
        .map((m) => parseRegistryModel(m as Record<string, unknown>))
        .filter((m): m is NonNullable<typeof m> => !!m);
      const source_adapters = (Array.isArray(raw.source_adapters) ? raw.source_adapters : [])
        .map((a) => parseSourceAdapter(a as Record<string, unknown>))
        .filter((a): a is NonNullable<typeof a> => !!a);
      return {
        models,
        source_adapters,
        inference_any_enabled: Boolean(raw.inference_any_enabled),
      };
    },
  });
}

export function useMonitoringDashboardQuery() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['console', 'model-monitoring', 'dashboard'],
    queryFn: async () =>
      (await unwrap(api.GET('/api/medical/model_monitoring/dashboard'))) as MonitoringDashboard,
  });
}

export function useOversightQuery(modelId: string | undefined) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['console', 'model-monitoring', 'oversight', modelId],
    enabled: Boolean(modelId),
    queryFn: async (): Promise<OversightRow[]> => {
      const raw = (await unwrap(
        api.GET('/api/medical/model_monitoring/oversight/model/{model_id}', {
          params: { path: { model_id: modelId! } },
        }),
      )) as Record<string, unknown>[];
      return raw
        .map((row) => parseOversightRow(row))
        .filter((r): r is OversightRow => !!r);
    },
  });
}

export function useReenableRouteMutation() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ model_id, reason }: { model_id: string; reason: string }) =>
      unwrap(
        api.POST('/api/medical/model_monitoring/routes/{model_id}/reenable', {
          params: { path: { model_id } },
          body: { reason },
        }),
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['console', 'model-monitoring', 'dashboard'] });
    },
  });
}

export function useProposeChangeMutation() {
  const { api } = useApp();
  return useMutation({
    mutationFn: async (body: ChangeRequestCreate) =>
      (await unwrap(
        api.POST('/api/medical/model_monitoring/change-requests', { body }),
      )) as ChangeRequestView,
  });
}

export function useChangeStepMutation() {
  const { api } = useApp();
  return useMutation({
    mutationFn: async ({ change_id, step }: { change_id: string; step: 'evaluate' | 'approve' | 'apply' }) => {
      const path =
        step === 'evaluate'
          ? '/api/medical/model_monitoring/change-requests/{change_id}/evaluate'
          : step === 'approve'
            ? '/api/medical/model_monitoring/change-requests/{change_id}/approve'
            : '/api/medical/model_monitoring/change-requests/{change_id}/apply';
      return (await unwrap(api.POST(path, { params: { path: { change_id } } }))) as ChangeRequestView;
    },
  });
}

export function changeErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const d = err.detail;
    if (typeof d === 'object' && d && 'detail' in d) return String((d as { detail: unknown }).detail);
    return err.message;
  }
  return err instanceof Error ? err.message : 'unknown_error';
}