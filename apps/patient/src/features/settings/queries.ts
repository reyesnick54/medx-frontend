import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, useApp, useCurrentPatient } from '@medx/app-kit';
import { commandKeyForScope, clearCommandKeyScope } from '../messages/commandKey';
import { parseAccessLog, parseConsentGrants, parseConsentUiStrings } from './guards';

export function useConsentStrings(locale: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['patient', 'consent', 'strings', locale],
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patient-companion/consent/strings', {
          params: { query: { locale } },
        }),
      );
      return parseConsentUiStrings(raw);
    },
  });
}

export function useConsentGrants() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const patientId = patient.data?.patient_id;
  return useQuery({
    queryKey: ['patient', 'consent', 'grants', patientId],
    enabled: !!patientId && patient.isSuccess,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patient-companion/consent/grants', {
          params: { query: { patient_id: patientId! } },
        }),
      );
      return parseConsentGrants(raw);
    },
  });
}

export function useAccessLog() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const patientId = patient.data?.patient_id;
  return useQuery({
    queryKey: ['patient', 'consent', 'access-log', patientId],
    enabled: !!patientId && patient.isSuccess,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patient-companion/consent/access-log', {
          params: { query: { patient_id: patientId! } },
        }),
      );
      return parseAccessLog(raw);
    },
  });
}

export function useSaveLanguagePreference() {
  const { api, setLocale } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (language: 'en' | 'ar') => {
      setLocale(language);
      return unwrap(
        api.POST('/api/medx/workflow/patient-companion/demo/messages/language-preference', {
          body: { language },
        }),
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['patient', 'messages', 'inbox'] });
      void qc.invalidateQueries({ queryKey: ['patient', 'current'] });
    },
  });
}

export function useSaveRoutineWindow() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  return useMutation({
    mutationFn: async (input: { label: string; window_start: string; window_end: string }) => {
      const patientId = patient.data?.patient_id;
      if (!patientId) throw new Error('No patient');
      return unwrap(
        api.POST('/api/medx/reminders/routine-windows', {
          body: {
            patient_id: patientId,
            label: input.label,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            window_start: input.window_start,
            window_end: input.window_end,
            shift_policy: 'defer_until_after',
          },
        }),
      );
    },
  });
}

export function useSaveChannelConsent() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const scope = 'reminders:channels';
  return useMutation({
    mutationFn: async (channels: string[]) => {
      const patientId = patient.data?.patient_id;
      if (!patientId) throw new Error('No patient');
      const command_key = commandKeyForScope(scope);
      void command_key;
      return unwrap(
        api.POST('/api/medx/reminders/consent', {
          body: {
            patient_id: patientId,
            category: 'reminder_delivery',
            purpose: 'routine_care_reminders',
            channels,
          },
        }),
      );
    },
    onSuccess: () => clearCommandKeyScope(scope),
  });
}

export function useCreateConsentGrant() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  const scope = 'consent:grant';
  return useMutation({
    mutationFn: async (body: {
      grantee_type: string;
      grantee_ref: string;
      categories: string[];
      purposes: string[];
      valid_to?: string | null;
    }) => {
      const patientId = patient.data?.patient_id;
      if (!patientId) throw new Error('No patient');
      const command_key = commandKeyForScope(scope);
      void command_key;
      return unwrap(
        api.POST('/api/medx/workflow/patient-companion/consent/grants', {
          params: { query: { patient_id: patientId } },
          body,
        }),
      );
    },
    onSuccess: () => {
      clearCommandKeyScope(scope);
      void qc.invalidateQueries({ queryKey: ['patient', 'consent', 'grants'] });
    },
  });
}

export function useRevokeConsentGrant() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (grantId: string) => {
      const patientId = patient.data?.patient_id;
      if (!patientId) throw new Error('No patient');
      return unwrap(
        api.POST('/api/medx/workflow/patient-companion/consent/grants/{grant_id}/revoke', {
          params: { path: { grant_id: grantId }, query: { patient_id: patientId } },
        }),
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['patient', 'consent', 'grants'] });
    },
  });
}

export async function fetchConsentFhir(
  api: ReturnType<typeof useApp>['api'],
  grantId: string,
  patientId: string,
): Promise<unknown> {
  return unwrap(
    api.GET('/api/medx/workflow/patient-companion/consent/grants/{grant_id}/fhir', {
      params: { path: { grant_id: grantId }, query: { patient_id: patientId } },
    }),
  );
}