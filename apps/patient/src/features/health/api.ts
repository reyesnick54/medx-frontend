import { unwrap, useApp } from '@medx/app-kit';

type MedxApi = ReturnType<typeof useApp>['api'];
import { parseMedications, parseReleased, parseTimeline } from './guards';
import { apiReleasedKind } from '../visits/guards';
import type { ReleasedKind } from './types';
import type { MyMedicationsResponse, MyReleasedResponse, PatientTimelineResponse } from './types';


/** Clinician-reconciled medication list of the signed-in patient (S3M-Core MX-54). */
export async function fetchMyMedications(api: MedxApi): Promise<MyMedicationsResponse> {
  return parseMedications(await unwrap(api.GET('/api/medx/me/medications')));
}

/** Live since MX-54. */
export function usingDemoMedications(): boolean {
  return false;
}

/** Clinician-released content of the signed-in patient (MX-54). Never drafts. */
export async function fetchMyReleased(api: MedxApi, kind?: string): Promise<MyReleasedResponse> {
  const apiKind = apiReleasedKind(kind as ReleasedKind | undefined);
  const parsed = parseReleased(await unwrap(api.GET('/api/medx/me/released', { params: { query: apiKind ? { kind: apiKind } : {} } })));
  return kind ? { ...parsed, items: parsed.items.filter((i) => i.kind === kind) } : parsed;
}

/** Live since MX-54. */
export function usingDemoReleased(): boolean {
  return false;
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