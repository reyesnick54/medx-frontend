import { useQuery } from '@tanstack/react-query';
import { unwrap, useApp, useCurrentPatient } from '@medx/app-kit';
import { fetchMeAppointments, fetchMeReleased } from '../visits/patientMe';
import { parseInAppReminders, parsePatientSessionName, parseTimelineEvents, pickLatestReadings } from './guards';

export const homeKey = ['patient', 'home'] as const;

export function usePatientGreeting() {
  const { api } = useApp();
  return useQuery({
    queryKey: [...homeKey, 'session-name'],
    queryFn: async () => {
      const raw = await unwrap(api.GET('/api/medx/workflow/patient-companion/demo/session'));
      return parsePatientSessionName(raw);
    },
  });
}

export function useHomeNextVisit() {
  const { api } = useApp();
  return useQuery({
    queryKey: [...homeKey, 'next-visit'],
    queryFn: () => fetchMeAppointments(api, 'upcoming'),
    select: (data) => data.items[0] ?? null,
  });
}

export function useHomeReleasedHistory() {
  const { api } = useApp();
  return useQuery({
    queryKey: [...homeKey, 'history'],
    queryFn: async () => {
      const data = await fetchMeReleased(api);
      return data.items
        .filter((i) => i.kind === 'result' || i.kind === 'after_visit_summary')
        .sort((a, b) => new Date(b.released_at).getTime() - new Date(a.released_at).getTime());
    },
  });
}

export function useHomeEducation() {
  const { api } = useApp();
  return useQuery({
    queryKey: [...homeKey, 'education'],
    queryFn: async () => {
      const data = await fetchMeReleased(api, 'education');
      return data.items[0] ?? null;
    },
  });
}

export function useHomeTodayReminders() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const patientId = patient.data?.patient_id ?? '';
  return useQuery({
    queryKey: [...homeKey, 'reminders', patientId],
    enabled: Boolean(patientId),
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/reminders/in-app/{patient_id}', {
          params: { path: { patient_id: patientId } },
        }),
      );
      return parseInAppReminders(raw, patientId);
    },
  });
}

export function useHomeReadings() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const patientId = patient.data?.patient_id ?? '';
  return useQuery({
    queryKey: [...homeKey, 'readings', patientId],
    enabled: Boolean(patientId),
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/patient-inputs/timeline/{patient_id}', {
          params: { path: { patient_id: patientId } },
        }),
      );
      return pickLatestReadings(parseTimelineEvents(raw));
    },
  });
}