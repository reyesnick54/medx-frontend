import { unwrap, useApp } from '@medx/app-kit';

type MedxApi = ReturnType<typeof useApp>['api'];
import medicationsFixture from './__fixtures__/medications.json';
import releasedFixture from './__fixtures__/released.json';
import { parseMedications, parseReleased, parseTimeline } from './guards';
import type { MyMedicationsResponse, MyReleasedResponse, PatientTimelineResponse } from './types';

/** Set true when OpenAPI includes GET /api/medx/me/medications (MX-54). */
const USE_LIVE_MEDICATIONS = false;

/** Set true when OpenAPI includes GET /api/medx/me/released (MX-54). */
const USE_LIVE_RELEASED = false;

export async function fetchMyMedications(api: MedxApi): Promise<MyMedicationsResponse> {
  if (USE_LIVE_MEDICATIONS) {
    // TODO(MX-54): return parseMedications(await unwrap(api.GET('/api/medx/me/medications')));
    void api;
  }
  return parseMedications(medicationsFixture);
}

export function usingDemoMedications(): boolean {
  return !USE_LIVE_MEDICATIONS;
}

export async function fetchMyReleased(api: MedxApi, kind?: string): Promise<MyReleasedResponse> {
  if (USE_LIVE_RELEASED) {
    // TODO(MX-54): return parseReleased(await unwrap(api.GET('/api/medx/me/released', { params: { query: { kind } } })));
    void kind;
    void api;
  }
  const parsed = parseReleased(releasedFixture);
  if (!kind) return parsed;
  return { ...parsed, items: parsed.items.filter((i) => i.kind === kind) };
}

export function usingDemoReleased(): boolean {
  return !USE_LIVE_RELEASED;
}

export async function fetchPatientTimeline(api: MedxApi, patientId: string): Promise<PatientTimelineResponse> {
  const raw = await unwrap(
    api.GET('/api/medx/patient-inputs/timeline/{patient_id}', {
      params: { path: { patient_id: patientId } },
    }),
  );
  return parseTimeline(raw);
}

export function nowProvenance() {
  const measured_at = new Date().toISOString();
  return {
    source: 'patient' as const,
    measured_at,
    entered_at: measured_at,
    verified: false,
  };
}