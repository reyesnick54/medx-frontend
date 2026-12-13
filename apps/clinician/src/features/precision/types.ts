/** Narrow types for precision API payloads (mirrors S3M-Core / OpenAPI). */

export interface CitationRef {
  id: string;
  label: string;
}

export interface DimensionScore {
  dimension: string;
  weight: number;
  score: number;
  citations?: CitationRef[];
}

export interface ScoreSensitivity {
  factor: string;
  direction: 'increase' | 'decrease';
  magnitude: 'small' | 'moderate' | 'large';
}

export interface TreatmentRouteRow {
  route_id: string;
  name: string;
  role_label: string;
  score?: number | null;
  gate?: 'HOLD' | 'DO NOT USE' | null;
  dimension_breakdown?: DimensionScore[];
  score_sensitivity?: ScoreSensitivity[];
}

export interface DifferentialItemApi {
  hypothesis_id: string;
  label: string;
  probability: number;
}

export interface SignatureSummary {
  title: string;
  summary: string;
  markers?: { gene: string; variant: string; effect: string }[];
}

export interface NextBestTest {
  name: string;
  rationale: string;
}

export interface ClinicianPrecisionView {
  case_id: string;
  draft_notice: string;
  signature: SignatureSummary;
  differential: DifferentialItemApi[];
  remainder_probability: number;
  next_best_test: NextBestTest;
  ceiling_score: number;
  routes: TreatmentRouteRow[];
}

export interface PatientExplanationLocale {
  headline: string;
  proven: string[];
  unproven: string[];
  unsafe: string[];
  options_plain: { route_id: string; title: string; status: string }[];
  approval_required_notice: string;
}

export interface PatientPrecisionView {
  case_id: string;
  locale: string;
  clinician_approved: boolean;
  draft_notice: string;
  explanation: PatientExplanationLocale;
}

export interface PatientReleaseRecord {
  case_id: string;
  approved: boolean;
  approved_at?: string | null;
  approved_by?: string | null;
}

export interface DefaultPrecisionCase {
  case_id: string;
}

export function parseDefaultCase(payload: unknown): DefaultPrecisionCase {
  if (!payload || typeof payload !== 'object') throw new TypeError('default_case_invalid');
  const caseId = (payload as Record<string, unknown>).case_id;
  if (typeof caseId !== 'string' || !caseId.trim()) throw new TypeError('default_case_missing_id');
  return { case_id: caseId };
}