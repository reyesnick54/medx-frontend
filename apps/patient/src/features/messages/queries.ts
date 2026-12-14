import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, useApp, useCurrentPatient } from '@medx/app-kit';
import {
  parseContributions,
  parseDeliveryHistory,
  parseFollowUpHome,
  parseMessageInbox,
  type ContributionRow,
  type MessageInbox,
} from './guards';
import { clearCommandKeyScope, commandKeyForScope } from './commandKey';

export function usePatientInbox() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const patientId = patient.data?.patient_id;
  return useQuery({
    queryKey: ['patient', 'messages', 'inbox', patientId],
    enabled: !!patientId && patient.isSuccess,
    queryFn: async (): Promise<MessageInbox> => {
      const raw = await unwrap(api.GET('/api/medx/workflow/patient-companion/demo/messages/inbox'));
      return parseMessageInbox(raw);
    },
  });
}

export function useFollowUpHome() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const patientId = patient.data?.patient_id;
  return useQuery({
    queryKey: ['patient', 'follow-up', 'home', patientId],
    enabled: !!patientId && patient.isSuccess,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patient-companion/follow-up/home', {
          params: { query: { patient_id: patientId! } },
        }),
      );
      return parseFollowUpHome(raw);
    },
  });
}

export function useMessageDeliveries(messageId: string | undefined) {
  const { api } = useApp();
  const patient = useCurrentPatient();
  return useQuery({
    queryKey: ['patient', 'messages', 'deliveries', messageId],
    enabled: !!messageId && patient.isSuccess,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patient-companion/demo/messages/{message_id}/deliveries', {
          params: { path: { message_id: messageId! } },
        }),
      );
      return parseDeliveryHistory(raw);
    },
  });
}

export function useContributions() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  return useQuery({
    queryKey: ['patient', 'contributions'],
    enabled: patient.isSuccess,
    queryFn: async (): Promise<ContributionRow[]> => {
      const raw = await unwrap(api.GET('/api/medx/workflow/patient-companion/demo/contributions'));
      return parseContributions(raw);
    },
  });
}

export function useSubmitRequestResponse(requestId: string) {
  const { api, locale } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  const scope = `response:${requestId}`;
  return useMutation({
    mutationFn: async (input: { body: string; correctionOfResponseId?: string | null }) => {
      const patientId = patient.data?.patient_id;
      if (!patientId) throw new Error('No patient session');
      const command_key = commandKeyForScope(scope);
      return unwrap(
        api.POST('/api/medx/workflow/patient-companion/follow-up/requests/{request_id}/responses', {
          params: { path: { request_id: requestId } },
          body: {
            body: input.body,
            command_key,
            patient_id: patientId,
            language: locale,
            correction_of_response_id: input.correctionOfResponseId ?? null,
          },
        }),
      );
    },
    onSuccess: () => {
      clearCommandKeyScope(scope);
      void qc.invalidateQueries({ queryKey: ['patient', 'messages', 'inbox'] });
      void qc.invalidateQueries({ queryKey: ['patient', 'follow-up', 'home'] });
    },
  });
}

export function useSubmitContribution() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  const scope = 'contribution:share';
  return useMutation({
    mutationFn: async (notes: string) => {
      const client_request_id = commandKeyForScope(scope);
      return unwrap(
        api.POST('/api/medx/workflow/patient-companion/demo/contributions', {
          body: {
            client_request_id,
            contribution_type: 'symptom_diary',
            occurred_at: new Date().toISOString(),
            stated_source: 'patient_portal',
            symptom_diary: { symptom_label: 'General update', severity: 1, notes },
            patient_id: patient.data?.patient_id ?? null,
          },
        }),
      );
    },
    onSuccess: () => {
      clearCommandKeyScope(scope);
      void qc.invalidateQueries({ queryKey: ['patient', 'contributions'] });
    },
  });
}