import { unwrap, type useApp } from '@medx/app-kit';

type MedxApi = ReturnType<typeof useApp>['api'];
import upcomingFixture from './__fixtures__/appointments-upcoming.json';
import pastFixture from './__fixtures__/appointments-past.json';
import releasedFixture from './__fixtures__/released.json';
import type { MeAppointmentsList, MeReleasedList, ReleasedKind } from './guards';
import { parseMeAppointments, parseMeReleased } from './guards';

/** Demo schedule seeded by S3M-Core `seed_demo_schedule` (synthetic tenant). */
export const DEMO_SCHEDULE_ID = 'sched-demo-1';

export type AppointmentsWhen = 'upcoming' | 'past';

// TODO(MX-54): flip to true when GET /api/medx/me/appointments ships in OpenAPI.
const USE_LIVE_ME_APPOINTMENTS = false;

// TODO(MX-54): flip to true when GET /api/medx/me/released ships in OpenAPI.
const USE_LIVE_ME_RELEASED = false;

/**
 * Patient appointments for the signed-in patient (session-bound).
 * TODO(MX-54): replace body with:
 *   unwrap(api.GET('/api/medx/me/appointments', { params: { query: { when } } }))
 */
export async function fetchMeAppointments(api: MedxApi, when: AppointmentsWhen): Promise<MeAppointmentsList> {
  if (USE_LIVE_ME_APPOINTMENTS) {
    // TODO(MX-54): unwrap(api.GET('/api/medx/me/appointments', { params: { query: { when } } }))
    void unwrap;
    void api;
    void when;
    throw new Error('MX-54 me/appointments not in OpenAPI yet');
  }
  const fixture = when === 'past' ? pastFixture : upcomingFixture;
  return parseMeAppointments(fixture);
}

/** TODO(MX-54): replace with unwrap(api.GET('/api/medx/me/released', { params: { query: { kind } } })) */
export async function fetchMeReleased(api: MedxApi, kind?: ReleasedKind): Promise<MeReleasedList> {
  if (USE_LIVE_ME_RELEASED) {
    void unwrap;
    void api;
    void kind;
    throw new Error('MX-54 me/released not in OpenAPI yet');
  }
  return parseMeReleased(releasedFixture, kind);
}

export function meEndpointsUseDemoData(): boolean {
  return !USE_LIVE_ME_APPOINTMENTS || !USE_LIVE_ME_RELEASED;
}