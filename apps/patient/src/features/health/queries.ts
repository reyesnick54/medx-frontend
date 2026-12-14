import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, unwrap, useApp, useCurrentPatient } from '@medx/app-kit';
import { fetchMyMedications, fetchMyReleased, fetchPatientTimeline, nowProvenance } from './api';
import type { MyMedicationsResponse, MyReleasedResponse, PatientTimelineResponse } from './types';
import { validationErrorsFromApi, type FieldErrors } from './utils';

export function useMyMedications() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['patient-health', 'medications'],
    queryFn: () => fetchMyMedications(api),
  });
}

export function useReleasedResults() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['patient-health', 'released', 'result'],
    queryFn: () => fetchMyReleased(api, 'result'),
  });
}

export function useReleasedCarePlans() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['patient-health', 'released', 'care'],
    queryFn: async (): Promise<MyReleasedResponse> => {
      const all = await fetchMyReleased(api);
      return {
        ...all,
        items: all.items.filter((i) => i.kind === 'care_plan' || i.kind === 'precision_plan' || i.kind === 'after_visit_summary'),
      };
    },
  });
}

export function usePatientTimeline() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  return useQuery({
    queryKey: ['patient-health', 'timeline', patient.data?.patient_id],
    enabled: !!patient.data?.patient_id,
    queryFn: () => fetchPatientTimeline(api, patient.data!.patient_id),
  });
}

export function useCulturalFoods() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['patient-health', 'cultural-foods'],
    queryFn: async () => {
      const raw = (await unwrap(api.GET('/api/medx/patient-inputs/cultural-foods'))) as { foods?: unknown[] };
      const foods = Array.isArray(raw?.foods) ? raw.foods : [];
      return foods.filter((f): f is { id: string; name_en: string; name_ar: string } => {
        return !!f && typeof f === 'object' && typeof (f as { id?: unknown }).id === 'string';
      });
    },
  });
}

function invalidateReadings(qc: ReturnType<typeof useQueryClient>, patientId: string) {
  void qc.invalidateQueries({ queryKey: ['patient-health', 'timeline', patientId] });
}

export function useLogBloodPressure() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { systolic: number; diastolic: number; measuredAt: string }) => {
      const patient_id = patient.data?.patient_id;
      if (!patient_id) throw new ApiError(400, { detail: 'no_patient' });
      return unwrap(
        api.POST('/api/medx/patient-inputs/lifestyle', {
          body: {
            patient_id,
            category: 'activity',
            schema_type: 'omnh:PhysicalActivity',
            payload: { kind: 'blood_pressure', systolic: input.systolic, diastolic: input.diastolic, unit: 'mmHg' },
            provenance: { ...nowProvenance(), measured_at: input.measuredAt },
          },
        }),
      );
    },
    onSuccess: () => {
      if (patient.data?.patient_id) invalidateReadings(qc, patient.data.patient_id);
    },
  });
}

export function useLogGlucose() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { value: number; measuredAt: string }) => {
      const patient_id = patient.data?.patient_id;
      if (!patient_id) throw new ApiError(400, { detail: 'no_patient' });
      return unwrap(
        api.POST('/api/medx/patient-inputs/lifestyle', {
          body: {
            patient_id,
            category: 'activity',
            schema_type: 'omnh:PhysicalActivity',
            payload: { kind: 'blood_glucose', value: input.value, unit: 'mg/dL', context: 'patient_log' },
            provenance: { ...nowProvenance(), measured_at: input.measuredAt },
          },
        }),
      );
    },
    onSuccess: () => {
      if (patient.data?.patient_id) invalidateReadings(qc, patient.data.patient_id);
    },
  });
}

export function useLogWeight() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { kg: number; measuredAt: string }) => {
      const patient_id = patient.data?.patient_id;
      if (!patient_id) throw new ApiError(400, { detail: 'no_patient' });
      return unwrap(
        api.POST('/api/medx/patient-inputs/lifestyle', {
          body: {
            patient_id,
            category: 'activity',
            schema_type: 'omnh:PhysicalActivity',
            payload: { kind: 'body_weight', value_kg: input.kg, unit: 'kg' },
            provenance: { ...nowProvenance(), measured_at: input.measuredAt },
          },
        }),
      );
    },
    onSuccess: () => {
      if (patient.data?.patient_id) invalidateReadings(qc, patient.data.patient_id);
    },
  });
}

export function useLogSymptoms() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { label: string; severity: number; notes: string; measuredAt: string }) => {
      const patient_id = patient.data?.patient_id;
      if (!patient_id) throw new ApiError(400, { detail: 'no_patient' });
      return unwrap(
        api.POST('/api/medx/patient-inputs/pro', {
          body: {
            patient_id,
            instrument_key: 'symptom_diary',
            questionnaire_version: 'synthetic-v1',
            answers: [
              { link_id: 'symptom_label', value: input.label },
              { link_id: 'severity', value: input.severity },
              { link_id: 'notes', value: input.notes },
            ],
            provenance: { ...nowProvenance(), measured_at: input.measuredAt },
          },
        }),
      );
    },
    onSuccess: () => {
      if (patient.data?.patient_id) invalidateReadings(qc, patient.data.patient_id);
    },
  });
}

export function useLogWellbeing() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { score: number; measuredAt: string }) => {
      const patient_id = patient.data?.patient_id;
      if (!patient_id) throw new ApiError(400, { detail: 'no_patient' });
      return unwrap(
        api.POST('/api/medx/patient-inputs/lifestyle', {
          body: {
            patient_id,
            category: 'stress',
            schema_type: 'omnh:PerceivedStress',
            payload: { kind: 'wellbeing', score: input.score },
            provenance: { ...nowProvenance(), measured_at: input.measuredAt },
          },
        }),
      );
    },
    onSuccess: () => {
      if (patient.data?.patient_id) invalidateReadings(qc, patient.data.patient_id);
    },
  });
}

export function useLogSupplement() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  return useMutation({
    mutationFn: async (input: { barcode?: string; text: string }) => {
      const patient_id = patient.data?.patient_id;
      if (!patient_id) throw new ApiError(400, { detail: 'no_patient' });
      return unwrap(
        api.POST('/api/medx/patient-inputs/supplements', {
          body: {
            patient_id,
            barcode: input.barcode || null,
            free_text_botanical: input.text || null,
            provenance: nowProvenance(),
          },
        }),
      );
    },
  });
}

export function useLogMeal() {
  const { api } = useApp();
  const patient = useCurrentPatient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { text?: string; culturalFoodId?: string; measuredAt: string }) => {
      const patient_id = patient.data?.patient_id;
      if (!patient_id) throw new ApiError(400, { detail: 'no_patient' });
      return unwrap(
        api.POST('/api/medx/patient-inputs/meals/json', {
          body: {
            patient_id,
            free_text: input.text ?? null,
            cultural_food_id: input.culturalFoodId ?? null,
            provenance: { ...nowProvenance(), measured_at: input.measuredAt },
          },
        }),
      );
    },
    onSuccess: () => {
      if (patient.data?.patient_id) invalidateReadings(qc, patient.data.patient_id);
    },
  });
}

export function fieldErrorsFromMutationError(error: unknown): FieldErrors {
  if (error instanceof ApiError) return validationErrorsFromApi(error.detail);
  return {};
}

export type { MyMedicationsResponse, MyReleasedResponse, PatientTimelineResponse };