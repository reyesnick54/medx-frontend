import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, useApp, useCurrentPatient } from '@medx/app-kit';
import type { AppointmentsWhen } from './patientMe';
import { DEMO_SCHEDULE_ID, fetchMeAppointments, fetchMeReleased } from './patientMe';
import {
  parseJoinToken,
  parseSchedulingAppointment,
  parseSlotsResponse,
  type ReleasedKind,
} from './guards';

export const visitsKey = ['patient', 'visits'] as const;

export function appointmentsKey(when: AppointmentsWhen) {
  return [...visitsKey, 'appointments', when] as const;
}

export function appointmentKey(appointmentId: string) {
  return [...visitsKey, 'appointment', appointmentId] as const;
}

export function releasedKey(kind?: ReleasedKind) {
  return [...visitsKey, 'released', kind ?? 'all'] as const;
}

export function useMeAppointments(when: AppointmentsWhen) {
  const { api } = useApp();
  return useQuery({
    queryKey: appointmentsKey(when),
    queryFn: () => fetchMeAppointments(api, when),
  });
}

export function useMeReleased(kind?: ReleasedKind) {
  const { api } = useApp();
  return useQuery({
    queryKey: releasedKey(kind),
    queryFn: () => fetchMeReleased(api, kind),
  });
}

export function useSchedulingAppointment(appointmentId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: appointmentKey(appointmentId),
    enabled: Boolean(appointmentId),
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/scheduling/appointments/{appointment_id}', {
          params: { path: { appointment_id: appointmentId } },
        }),
      );
      return parseSchedulingAppointment(raw);
    },
  });
}

export function useSearchSlots(enabled: boolean) {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const tenantId = patient.data?.tenant_id ?? 'synthetic-tenant-a';
  const language = patient.data?.language_preference === 'ar' ? 'ar' : 'en';
  return useQuery({
    queryKey: [...visitsKey, 'slots', tenantId, language],
    enabled: enabled && !!patient.data?.patient_id,
    queryFn: async () => {
      const raw = await unwrap(
        api.POST('/api/medx/scheduling/slots/search', {
          body: {
            schedule_id: DEMO_SCHEDULE_ID,
            requirements: {
              visit_type: 'follow_up',
              modality: 'virtual',
              language,
              interpreter_needed: false,
            },
            start_after: new Date().toISOString(),
          },
        }),
      );
      return parseSlotsResponse(raw);
    },
  });
}

export function useCancelAppointment() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (appointmentId: string) =>
      unwrap(
        api.POST('/api/medx/scheduling/appointments/{appointment_id}/cancel', {
          params: { path: { appointment_id: appointmentId } },
        }),
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: visitsKey });
    },
  });
}

export function useBookAppointment() {
  const { api } = useApp();
  const qc = useQueryClient();
  const patient = useCurrentPatient();
  return useMutation({
    mutationFn: async (slotId: string) => {
      const patientId = patient.data?.patient_id;
      if (!patientId) throw new Error('patient_required');
      const tenantId = patient.data?.tenant_id ?? 'synthetic-tenant-a';
      const language = patient.data?.language_preference === 'ar' ? 'ar' : 'en';
      return unwrap(
        api.POST('/api/medx/scheduling/appointments/book', {
          body: {
            tenant_id: tenantId,
            patient_id: patientId,
            slot_id: slotId,
            requirements: {
              visit_type: 'follow_up',
              modality: 'virtual',
              language,
              interpreter_needed: false,
            },
          },
        }),
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: visitsKey });
    },
  });
}

export function useJoinWaitlist() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  return useMutation({
    mutationFn: async () => {
      const patientId = patient.data?.patient_id;
      if (!patientId) throw new Error('patient_required');
      const tenantId = patient.data?.tenant_id ?? 'synthetic-tenant-a';
      const language = patient.data?.language_preference === 'ar' ? 'ar' : 'en';
      return unwrap(
        api.POST('/api/medx/scheduling/waitlist', {
          body: {
            tenant_id: tenantId,
            patient_id: patientId,
            schedule_id: DEMO_SCHEDULE_ID,
            requirements: {
              visit_type: 'follow_up',
              modality: 'virtual',
              language,
              interpreter_needed: false,
            },
          },
        }),
      );
    },
  });
}

export function useSavePrevisit(visitId: string) {
  const { api } = useApp();
  return useMutation({
    mutationFn: async (responses: Record<string, string>) =>
      unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/previsit', {
          params: { path: { visit_id: visitId } },
          body: { responses },
        }),
      ),
  });
}

export function useGrantTelehealthConsent() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  return useMutation({
    mutationFn: async () => {
      const patientId = patient.data?.patient_id;
      if (!patientId) throw new Error('patient_required');
      const tenantId = patient.data?.tenant_id ?? 'synthetic-tenant-a';
      return unwrap(
        api.POST('/api/medx/workflow/telehealth/consent/grant', {
          body: {
            tenant_id: tenantId,
            subject_id: patientId,
            category: 'telehealth',
            purpose: 'treatment',
            granted_by: patientId,
          },
        }),
      );
    },
  });
}

/** Join token for a video visit. The server (MX-54) takes the identity from the session and checks the patient belongs to the visit. */
export function useJoinToken(visitId: string) {
  const { api } = useApp();
  const patient = useCurrentPatient();
  return useMutation({
    mutationFn: async () => {
      if (!patient.data?.patient_id) throw new Error('patient_required');
      const raw = await unwrap(
        api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/join-token', {
          params: { path: { visit_id: visitId } },
          body: { ttl_seconds: 600 },
        }),
      );
      return parseJoinToken(raw);
    },
  });
}