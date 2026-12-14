/** MX-54 patient medications list (not yet in OpenAPI). */
export interface MedicationCode {
  system: string;
  code: string;
}

export interface MedicationItem {
  name: string;
  dose: string;
  route: string;
  frequency: string;
  instructions: string;
  since: string | null;
  codes: MedicationCode[];
}

export interface MyMedicationsResponse {
  synthetic: boolean;
  last_reconciled_at: string | null;
  items: MedicationItem[];
}

export type ReleasedKind = 'care_plan' | 'precision_plan' | 'after_visit_summary' | 'result' | 'education';

export interface ReleasedPerson {
  id: string;
  display_name: string;
}

export interface ReleasedSection {
  heading: string;
  body: string;
}

export interface ReleasedResult {
  code: string;
  system: string;
  display: string;
  value: string;
  unit: string;
  reference_range: string;
  flag: 'high' | 'low' | 'normal' | null;
}

export interface ReleasedEvidence {
  id: string;
  tier: number;
  title: string;
  url: string | null;
}

export interface ReleasedItem {
  id: string;
  kind: ReleasedKind;
  title: string;
  released_at: string;
  released_by: ReleasedPerson;
  locale: 'en' | 'ar';
  sections: ReleasedSection[];
  result: ReleasedResult | null;
  evidence: ReleasedEvidence[];
}

export interface MyReleasedResponse {
  synthetic: boolean;
  items: ReleasedItem[];
}

/** Optional chart hints — not in S3M-Core timeline yet; fixtures may include them. */
export interface TimelineMeasureHint {
  kind: 'blood_pressure' | 'blood_glucose' | 'body_weight' | 'wellbeing' | 'symptom';
  value: number;
  secondary?: number;
  unit?: string;
}

export interface PatientTimelineEvent {
  occurred_at: string;
  type: string;
  label: string;
  reference?: string;
  measure?: TimelineMeasureHint;
}

export interface PatientTimelineResponse {
  patient_id: string;
  events: PatientTimelineEvent[];
  synthetic?: boolean;
}

export const CARE_PLAN_KINDS: ReleasedKind[] = ['care_plan', 'precision_plan', 'after_visit_summary'];