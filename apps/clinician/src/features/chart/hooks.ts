import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, unwrap, useApp } from '@medx/app-kit';
import demoPatient360Fixture from './__fixtures__/patient360.json';
import { LEGACY_DEMO_PATIENT_ID, seedForPatientId, syntheticPatientIdFromSeed } from './seed';
import {
  isRoleDenied,
  parsePatient360,
  parsePatientChanges,
  parsePersonalBaseline,
  type CarePlanListResponse,
  type Patient360View,
} from './types';

const CLINICIAN_ROLE = 'medx_demo';

export class RoleDeniedError extends Error {
  constructor(public readonly detail: { role: string; allowed_roles: string[] }) {
    super('role_denied');
  }
}

export class PatientMismatchError extends Error {
  constructor(public readonly expected: string, public readonly actual: string) {
    super('patient_mismatch');
  }
}

export function usePatientSeed(patientId: string) {
  return seedForPatientId(patientId);
}

export function usePatient360(patientId: string) {
  const { api, demo } = useApp();
  const seed = seedForPatientId(patientId);
  return useQuery({
    queryKey: ['chart', 'patient360', patientId, seed],
    enabled: seed !== null,
    queryFn: async (): Promise<Patient360View> => {
      if (seed === null) throw new ApiError(404, { detail: 'unknown_patient' });
      const finish = (raw: unknown) => {
        if (isRoleDenied(raw)) {
          throw new RoleDeniedError({ role: raw.role, allowed_roles: raw.allowed_roles });
        }
        const view = parsePatient360(raw);
        const legacyOk =
          patientId === LEGACY_DEMO_PATIENT_ID && view.patient_id === syntheticPatientIdFromSeed(seed);
        if (view.patient_id !== patientId && !legacyOk) {
          throw new PatientMismatchError(patientId, view.patient_id);
        }
        return view;
      };
      try {
        const raw: unknown = await unwrap(
          api.POST('/api/medx/patient360', {
            body: { seed, role: CLINICIAN_ROLE },
          }),
        );
        return finish(raw);
      } catch (err) {
        if (demo && patientId === LEGACY_DEMO_PATIENT_ID) {
          return finish(demoPatient360Fixture);
        }
        throw err;
      }
    },
  });
}

export function usePatientChanges(patientId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['chart', 'changes', patientId],
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patients/{patient_id}/changes', {
          params: { path: { patient_id: patientId }, query: { limit: 20, after_event_seq: 0 } },
        }),
      );
      return parsePatientChanges(raw);
    },
  });
}

export function useMarkChangesRead(patientId: string) {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (eventSeq: number) =>
      unwrap(
        api.POST('/api/medx/workflow/patients/{patient_id}/changes/read_checkpoint', {
          params: { path: { patient_id: patientId } },
          body: { reviewer_id: 'synthetic-reviewer', event_seq: eventSeq },
        }),
      ),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['chart', 'changes', patientId] });
    },
  });
}

export function usePersonalBaseline(patientId: string, measurementCode: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['chart', 'baseline', patientId, measurementCode],
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patients/{patient_id}/personal-baseline', {
          params: { path: { patient_id: patientId }, query: { measurement_code: measurementCode } },
        }),
      );
      return parsePersonalBaseline(raw);
    },
  });
}

export function useCarePlans(patientId: string) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['chart', 'care-plans', patientId],
    queryFn: async () => {
      const raw: unknown = await unwrap(
        api.GET('/api/medx/care-plans/patient/{patient_id}', {
          params: { path: { patient_id: patientId } },
        }),
      );
      return raw as CarePlanListResponse;
    },
  });
}

export function useDemoPatient360() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['chart', 'patient360', 'demo'],
    queryFn: async () => {
      const raw: unknown = await unwrap(
        api.GET('/api/medx/patient360/demo', {
          params: { query: { seed: 42 } },
        }),
      );
      if (isRoleDenied(raw)) throw new RoleDeniedError({ role: raw.role, allowed_roles: raw.allowed_roles });
      return parsePatient360(raw);
    },
  });
}