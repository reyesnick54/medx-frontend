/** Types for the synthetic MEDX demo cohort (services/demo-api). All patients are fictional. */

export type ReportCategory = 'food' | 'sleep' | 'fitness' | 'wellness' | 'lifestyle' | 'work' | 'symptom' | 'vitals';
export const REPORT_CATEGORIES: ReportCategory[] = ['food', 'sleep', 'fitness', 'wellness', 'lifestyle', 'work', 'symptom', 'vitals'];

export type FlagSeverity = 'critical' | 'warning' | 'info';
export type RouteStatus = 'recommended' | 'consider' | 'hold' | 'avoid';
export type RouteCategory = 'pharmacologic' | 'deprescribe' | 'nutraceutical' | 'lifestyle' | 'diagnostic';
export type Severity = 'major' | 'moderate' | 'minor';

export interface Clinician {
  id: string;
  display_name: string;
  short_name: string;
  initials: string;
  specialty: string;
  clinic: string;
}

export interface Flag {
  kind: string;
  label: string;
  severity: FlagSeverity;
}

export interface Appointment {
  id: string;
  start: string;
  reason: string;
  channel: 'clinic' | 'telehealth';
  status: string;
}

export interface PatientSummary {
  id: string;
  mrn: string;
  display_name: string;
  given_name: string;
  initials: string;
  age: number;
  sex: 'male' | 'female';
  city: string;
  occupation: string;
  headline: string;
  tags: string[];
  risk: {
    level: 'high' | 'moderate' | 'low';
    score: number;
    drivers: string[];
  };
  conditions: string[];
  next_appointment: Appointment | null;
  flags: Flag[];
  top_route: {
    id: string;
    name: string;
    score: number;
    status: RouteStatus;
  } | null;
  data_coverage: number;
  reported_live?: number;
}

export interface CohortResponse {
  clinician: Clinician;
  date: string;
  patients: PatientSummary[];
  patient_app_patient_id: string;
  synthetic: true;
}

export interface LabResult {
  code: string;
  name: string;
  panel: string;
  value: number;
  unit: string;
  low: number | null;
  high: number | null;
  flag: 'H' | 'L' | 'normal';
  drawn_at: string;
  history: { at: string; value: number }[];
  note?: string;
}

export interface Variant {
  gene: string;
  variant: string;
  genotype: string;
  phenotype: string;
  implication: string;
  actionability: 'actionable' | 'informational';
  guideline?: string;
}

export interface Medication {
  id: string;
  agent: string;
  name: string;
  dose: string;
  frequency: string;
  route: string;
  indication: string;
  started: string;
  prescriber: string;
  adherence_pct: number | null;
}

export interface Supplement {
  id: string;
  agent: string;
  name: string;
  dose: string;
  frequency: string;
  reason: string;
  since?: string;
}

export interface ReportedEntry {
  id: string;
  at: string;
  category: ReportCategory;
  title: string;
  detail: string;
  values: Record<string, number | string | boolean>;
  source: string;
  submitted?: boolean;
}

export interface SleepNight {
  date: string;
  hours: number;
  quality: number;
}
export interface FitnessDay {
  date: string;
  steps: number;
  active_min: number;
  hrv_ms?: number;
}
export interface WellnessDay {
  date: string;
  mood: number;
  stress: number;
  energy: number;
}

export interface Screening {
  tool: string;
  score: number;
  interpretation: string;
}

export interface Reference {
  id: string;
  authors: string;
  title: string;
  journal: string;
  year: number;
  type: string;
  finding: string;
}

export interface RouteDimension {
  dimension: string;
  weight: number;
  score: number;
  note: string;
}

export interface PrecisionRoute {
  id: string;
  rank: number;
  name: string;
  category: RouteCategory;
  status: RouteStatus;
  urgent?: boolean;
  score: number;
  evidence_level: 'A' | 'B' | 'C';
  confidence: 'high' | 'moderate' | 'low';
  summary: string;
  description: string;
  action: string;
  dimensions: RouteDimension[];
  why_patient: { finding: string; source: string }[];
  cautions: string[];
  monitoring: string[];
  refs: string[];
  references?: Reference[];
}

export interface DataSource {
  id: string;
  kind: string;
  label: string;
  source: string;
  updated: string;
  completeness: number;
  items: number;
  signals: string[];
  feeds_routes: { id: string; rank: number; name: string }[];
}

export interface PatientRecord {
  id: string;
  mrn: string;
  display_name: string;
  given_name: string;
  initials: string;
  age: number;
  sex: 'male' | 'female';
  birth_date: string;
  city: string;
  country: string;
  timezone: string;
  languages: string[];
  occupation: string;
  headline: string;
  tags: string[];
  risk: PatientSummary['risk'];
  care_team: { name: string; role: string }[];
  conditions: { name: string; code: string; since: string; status: string }[];
  allergies: { substance: string; reaction: string; severity: string }[];
  vitals: {
    measured_at: string;
    bp_systolic: number;
    bp_diastolic: number;
    heart_rate: number;
    rhythm: string;
    weight_kg: number;
    height_cm: number;
    bmi: number;
    spo2: number;
    temperature_c: number;
    waist_cm?: number;
    neck_cm?: number;
    body_fat_pct?: number;
  };
  vitals_trend: {
    date: string;
    bp_systolic: number;
    bp_diastolic: number;
    weight_kg: number;
  }[];
  labs: LabResult[];
  genomics: {
    test: string;
    lab: string;
    reported_at: string;
    variants: Variant[];
  };
  medications: Medication[];
  supplements: Supplement[];
  nutrition: {
    pattern: string;
    kcal_avg: number;
    carbs_pct: number;
    protein_pct: number;
    fat_pct: number;
    sodium_mg: number;
    fiber_g: number;
    added_sugar_g: number;
    caffeine_mg: number;
    alcohol_units_week: number;
    water_l: number;
    highlights: string[];
    concerns: string[];
  };
  lifestyle: {
    smoking: string;
    alcohol: string;
    caffeine: string;
    screen_time_h: number;
    stressors: string[];
    social: string;
  };
  work: {
    role: string;
    schedule: string;
    hours_week: number;
    sedentary_hours_day: number;
    stress: number;
    exposures: string;
    travel: string;
  };
  sleep: {
    avg_hours: number;
    efficiency_pct: number;
    latency_min: number;
    quality_avg: number;
    bedtime: string;
    wake: string;
    notes: string;
    screening: Screening;
    series: SleepNight[];
  };
  fitness: {
    steps_avg: number;
    active_minutes_week: number;
    resting_hr: number;
    vo2max_est: number;
    hrv_ms?: number;
    notes: string;
    series: FitnessDay[];
  };
  wellness: {
    mood_avg: number;
    stress_avg: number;
    energy_avg: number;
    screening: Screening[];
    series: WellnessDay[];
  };
  reported: ReportedEntry[];
  appointments: Appointment[];
  timeline: { at: string; type: string; label: string }[];
  care_plan: {
    goal: string;
    target: string;
    current: string;
    status: string;
  }[];
  precision: {
    headline: string;
    summary: string;
    signature: {
      title: string;
      summary: string;
      markers: { gene: string; variant: string; effect: string }[];
    };
    next_best_test: { name: string; rationale: string };
    routes: PrecisionRoute[];
  };
  data_sources: DataSource[];
}

export interface PatientRecordResponse {
  patient: PatientRecord;
  clinician: Clinician;
  synthetic: true;
}

export interface ReportedSummary {
  window_days: number;
  days_logged: number;
  total_entries: number;
  live_entries: number;
  by_category: Record<ReportCategory, number>;
  sleep: {
    avg_hours: number | null;
    quality_avg: number;
    series: SleepNight[];
  };
  fitness: {
    steps_avg: number;
    active_minutes_week: number;
    series: FitnessDay[];
  };
  wellness: {
    mood_avg: number;
    stress_avg: number;
    energy_avg: number;
    series: WellnessDay[];
  };
  nutrition: {
    kcal_avg: number;
    caffeine_mg: number;
    added_sugar_g: number;
    sodium_mg: number;
  };
  sources: string[];
}

export interface ReportedResponse {
  patient_id: string;
  entries: ReportedEntry[];
  summary: ReportedSummary;
  synthetic: true;
}

export interface InteractionAgent {
  id: string;
  name: string;
  kind: 'drug' | 'nutraceutical' | 'food';
  group: string;
}

export interface InteractionPair {
  id: string;
  a: { id: string; name: string; kind: InteractionAgent['kind'] };
  b: { id: string; name: string; kind: InteractionAgent['kind'] };
  severity: Severity;
  type: 'drug-drug' | 'drug-nutraceutical' | 'drug-food';
  involves_candidate: boolean;
  effect: string;
  mechanism: string;
  management: string;
  references: Reference[];
}

export interface InteractionAlert {
  agent: string;
  agent_name: string;
  severity: Severity;
  title: string;
  detail: string;
  references: Reference[];
}

export interface InteractionResult {
  patient_id: string;
  checked_agents: (InteractionAgent & { candidate: boolean })[];
  pairs: InteractionPair[];
  alerts: InteractionAlert[];
  counts: Record<Severity, number>;
  disclaimer: string;
}

export interface PrecisionResponse {
  patient: PatientSummary;
  precision: Omit<PatientRecord['precision'], 'routes'> & {
    routes: (PrecisionRoute & { references: Reference[] })[];
  };
  synthesis: { coverage: number; sources: DataSource[]; generated_at: string };
  interactions: InteractionResult;
  disclaimer: string;
}

export interface CindySource {
  label: string;
  section: string;
}

export interface CindyReply {
  text: string;
  sources: CindySource[];
  suggestions: string[];
  patient_id: string | null;
  patient_name?: string;
  intents: string[];
  disclaimer: string;
  data?: { route_id?: string };
}

export interface ReportSubmission {
  category: ReportCategory;
  title: string;
  detail?: string;
  values?: Record<string, number | string | boolean>;
}
