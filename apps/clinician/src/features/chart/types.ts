export interface RoleDeniedResponse {
  error: string;
  role: string;
  allowed_roles: string[];
}

export interface CarePlanRecord {
  care_plan_id: string;
  condition_label: string;
  status: string;
}

export interface CarePlanListResponse {
  patient_id: string;
  care_plans: CarePlanRecord[];
  synthetic?: boolean;
}

export interface PatientDemographics {
  display_name: string;
  gender?: string;
  birth_date?: string;
}

export interface LabResult {
  code?: string;
  display?: string;
  value?: number;
  unit?: string;
  effective?: string;
}

export interface TimelineItem {
  occurred_at?: string;
  type?: string;
  label?: string;
  reference?: string;
}

export interface AiInsights {
  human_review_required?: boolean;
  review_status?: string;
  insights?: string[];
  unanswered_questions?: string[];
  citations?: { type?: string; reference?: string; guideline_version?: string }[];
  safety?: Record<string, unknown>;
  model_provenance?: Record<string, unknown>;
}

export interface Patient360View {
  synthetic_label: string;
  seed: number;
  patient_id: string;
  demographics: PatientDemographics;
  medical_history: { conditions?: { display?: string }[]; encounters?: { period?: { start?: string } }[] };
  patient_timeline: TimelineItem[];
  laboratory_results: LabResult[];
  allergies: { display?: string }[];
  ai_insights: AiInsights;
  provenance: Record<string, unknown>;
  clinical_evidence: Record<string, unknown>;
}

export function isRoleDenied(data: unknown): data is RoleDeniedResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    'error' in data &&
    (data as RoleDeniedResponse).error === 'role_denied'
  );
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

export function parsePatient360(data: unknown): Patient360View {
  if (!isRecord(data)) throw new Error('invalid_patient360');
  const demo = data.demographics;
  if (!isRecord(demo) || typeof demo.display_name !== 'string') throw new Error('invalid_demographics');
  return {
    synthetic_label: String(data.synthetic_label ?? ''),
    seed: Number(data.seed ?? 0),
    patient_id: String(data.patient_id ?? ''),
    demographics: {
      display_name: demo.display_name,
      gender: typeof demo.gender === 'string' ? demo.gender : undefined,
      birth_date: typeof demo.birth_date === 'string' ? demo.birth_date : undefined,
    },
    medical_history: isRecord(data.medical_history)
      ? {
          conditions: Array.isArray(data.medical_history.conditions)
            ? (data.medical_history.conditions as { display?: string }[])
            : [],
          encounters: Array.isArray(data.medical_history.encounters)
            ? (data.medical_history.encounters as { period?: { start?: string } }[])
            : [],
        }
      : {},
    patient_timeline: Array.isArray(data.patient_timeline) ? (data.patient_timeline as TimelineItem[]) : [],
    laboratory_results: Array.isArray(data.laboratory_results) ? (data.laboratory_results as LabResult[]) : [],
    allergies: Array.isArray(data.allergies) ? (data.allergies as { display?: string }[]) : [],
    ai_insights: isRecord(data.ai_insights) ? (data.ai_insights as AiInsights) : {},
    provenance: isRecord(data.provenance) ? data.provenance : {},
    clinical_evidence: isRecord(data.clinical_evidence) ? data.clinical_evidence : {},
  };
}

export function parsePatientChanges(data: unknown): import('./changes').PatientChangesPayload {
  if (!isRecord(data)) return { patient_id: '', groups: [] };
  const groups = Array.isArray(data.groups) ? (data.groups as import('./changes').ChangeGroup[]) : [];
  return {
    patient_id: String(data.patient_id ?? ''),
    groups,
    read_checkpoint: isRecord(data.read_checkpoint) ? (data.read_checkpoint as { event_seq?: number }) : null,
    unread_event_count: typeof data.unread_event_count === 'number' ? data.unread_event_count : null,
  };
}

export interface BaselineChartPoint {
  effective_at: string;
  value: number;
}

export interface PersonalBaselineView {
  measurement_code: string;
  status: string;
  abstain_reason?: string | null;
  chart?: {
    display?: string;
    unit?: string;
    points?: BaselineChartPoint[];
    baseline_median?: number | null;
    accessible_summary?: string;
  };
  change_explanation?: { drift_flag?: boolean; summary?: string } | null;
  synthetic_label?: string;
}

export function parsePersonalBaseline(data: unknown): PersonalBaselineView {
  if (!isRecord(data)) throw new Error('invalid_baseline');
  const chart = isRecord(data.chart) ? data.chart : {};
  return {
    measurement_code: String(data.measurement_code ?? ''),
    status: String(data.status ?? ''),
    abstain_reason: typeof data.abstain_reason === 'string' ? data.abstain_reason : null,
    chart: {
      display: typeof chart.display === 'string' ? chart.display : undefined,
      unit: typeof chart.unit === 'string' ? chart.unit : undefined,
      points: Array.isArray(chart.points)
        ? (chart.points as BaselineChartPoint[]).filter((p) => typeof p.value === 'number')
        : [],
      baseline_median: typeof chart.baseline_median === 'number' ? chart.baseline_median : null,
      accessible_summary: typeof chart.accessible_summary === 'string' ? chart.accessible_summary : undefined,
    },
    change_explanation: isRecord(data.change_explanation)
      ? {
          drift_flag: Boolean(data.change_explanation.drift_flag),
          summary: typeof data.change_explanation.summary === 'string' ? data.change_explanation.summary : undefined,
        }
      : null,
    synthetic_label: typeof data.synthetic_label === 'string' ? data.synthetic_label : undefined,
  };
}