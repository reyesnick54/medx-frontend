import { unwrap, type useApp } from '@medx/app-kit';
import type { MeAppointmentsList, MeReleasedList, ReleasedKind } from './guards';
import { apiReleasedKind, parseMeAppointments, parseMeReleased } from './guards';

type MedxApi = ReturnType<typeof useApp>['api'];

/** Demo schedule seeded by S3M-Core `seed_demo_schedule` (synthetic tenant). */
export const DEMO_SCHEDULE_ID = 'sched-demo-1';

export type AppointmentsWhen = 'upcoming' | 'past';

/** The signed-in patient's appointments (S3M-Core MX-54; patient from the session, never a parameter). */
export async function fetchMeAppointments(api: MedxApi, when: AppointmentsWhen): Promise<MeAppointmentsList> {
  return parseMeAppointments(await unwrap(api.GET('/api/medx/me/appointments', { params: { query: { when } } })));
}

/** Clinician-released content for the signed-in patient (MX-54). Never drafts. */
export async function fetchMeReleased(api: MedxApi, kind?: ReleasedKind): Promise<MeReleasedList> {
  // Screen kinds the API has no filter for (education) are fetched unfiltered and filtered here.
  const apiKind = apiReleasedKind(kind);
  return parseMeReleased(await unwrap(api.GET('/api/medx/me/released', { params: { query: apiKind ? { kind: apiKind } : {} } })), kind);
}

/** Live since MX-54; kept so screens that show the "Demo data" badge compile unchanged. */
export function meEndpointsUseDemoData(): boolean {
  return false;
}
