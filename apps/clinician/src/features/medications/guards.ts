/** Narrow API shapes for medications (mirrors openapi; kept local — clinician app does not depend on @medx/api-client). */

export interface CanonicalMedicationEntry {
  entry_id: string;
  patient_id: string;
  display_name: string;
  rxcui?: string | null;
  is_supplement?: boolean;
  dose_text?: string | null;
  sources?: string[];
  clinician_approved_at: string;
  clinician_display_name?: string;
  draft_notice?: string;
}

export interface ReconciliationView {
  patient_id: string;
  proposed_medications?: Record<string, unknown>[];
  discrepancies?: Record<string, unknown>[];
  merge_events?: Record<string, unknown>[];
  canonical_medications?: CanonicalMedicationEntry[];
  interaction_screen_items?: string[];
  draft_notice: string;
}

export interface CdsBasis {
  inputs_used?: string[];
  sources?: string[];
  logic_version: string;
  limitations?: string[];
  uncertainty: string;
}

export interface FindingResponse {
  severity: string;
  mechanism: string;
  items: string[];
  message: string;
  source_id: string;
  source_version: string;
  evidence_pointer: string;
}

export interface InteractionScreenResponse {
  findings: FindingResponse[];
  max_severity: string;
  draft_notice: string;
  basis?: CdsBasis;
}

export interface PgxReviewTask {
  task_id: string;
  patient_ref: string;
  gene: string;
  lab_phenotype: string;
  pharmcat_phenotype: string;
  status: string;
  draft_notice?: string;
}

export interface PgxProfileResponse {
  patient_ref: string;
  phenotypes: Record<string, unknown>[];
  review_tasks: PgxReviewTask[];
  draft_notice: string;
}

export interface PgxRecommendation {
  gene: string;
  phenotype: string;
  drug: string;
  recommendation_text: string;
  strength: string;
  guideline_version: string;
  citation: string;
  draft_notice: string;
  basis?: CdsBasis;
}

export interface SafetyScreenSummary {
  status: string;
  refs?: string[];
  notes?: string[];
}

export interface IntegrativeAssessment {
  intervention_id: string;
  domain: string;
  evidence_grade: string;
  quality_screen: string;
  safety_screen: SafetyScreenSummary;
  knowledge_tiers?: string[];
  source_refs?: string[];
  overall_recommendation: string;
  draft_notice: string;
}

export interface IntegrativeAssessmentsResponse {
  assessments?: IntegrativeAssessment[];
  draft_notice: string;
}

export type ReconcileActionKind = 'accept_proposal' | 'remove_canonical' | 'resolve_discrepancy' | 'refresh_sources';

export interface ReconcileActionRequest {
  patient_id: string;
  action: ReconcileActionKind;
  proposal_id?: string | null;
  canonical_entry_id?: string | null;
  discrepancy_id?: string | null;
  resolution_note: string;
  clinician_display_name: string;
}

export interface MedRecProposal {
  proposal_id: string;
  display_name: string;
  rxcui?: string | null;
  sources?: string[];
  dose_texts?: string[];
  contributing_lines?: MedRecSourceLine[];
}

export interface MedRecSourceLine {
  line_id?: string;
  source?: string;
  display_name?: string;
  dose_text?: string;
  route_text?: string;
  frequency_text?: string;
  effective_period_start?: string;
  status?: string;
}

export interface MedRecDiscrepancy {
  discrepancy_id: string;
  kind: string;
  proposal_id?: string | null;
  message: string;
  details?: Record<string, unknown>;
}

export interface PgxPhenotypeRow {
  gene: string;
  diplotype: string;
  phenotype: string;
}

export interface InteractionPhenotypesResponse {
  patient_ref: string;
  phenotypes: Record<string, string>;
  draft_notice: string;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function parseProposal(row: Record<string, unknown>): MedRecProposal | null {
  const proposal_id = row.proposal_id;
  if (typeof proposal_id !== 'string') return null;
  const contributing = Array.isArray(row.contributing_lines)
    ? row.contributing_lines.filter(isRecord).map((line) => line as MedRecSourceLine)
    : undefined;
  return {
    proposal_id,
    display_name: typeof row.display_name === 'string' ? row.display_name : proposal_id,
    rxcui: typeof row.rxcui === 'string' ? row.rxcui : null,
    sources: Array.isArray(row.sources) ? row.sources.filter((s): s is string => typeof s === 'string') : [],
    dose_texts: Array.isArray(row.dose_texts) ? row.dose_texts.filter((s): s is string => typeof s === 'string') : [],
    contributing_lines: contributing,
  };
}

export function parseDiscrepancy(row: Record<string, unknown>): MedRecDiscrepancy | null {
  const discrepancy_id = row.discrepancy_id;
  const kind = row.kind;
  const message = row.message;
  if (typeof discrepancy_id !== 'string' || typeof kind !== 'string' || typeof message !== 'string') return null;
  return {
    discrepancy_id,
    kind,
    message,
    proposal_id: typeof row.proposal_id === 'string' ? row.proposal_id : null,
    details: isRecord(row.details) ? row.details : undefined,
  };
}

export function parseProposals(raw: ReconciliationView['proposed_medications']): MedRecProposal[] {
  if (!raw?.length) return [];
  return raw.map((r: Record<string, unknown>) => parseProposal(r)).filter((p): p is MedRecProposal => p !== null);
}

export function parseDiscrepancies(raw: ReconciliationView['discrepancies']): MedRecDiscrepancy[] {
  if (!raw?.length) return [];
  return raw.map((r: Record<string, unknown>) => parseDiscrepancy(r)).filter((d): d is MedRecDiscrepancy => d !== null);
}

export function parsePgxPhenotype(row: Record<string, unknown>): PgxPhenotypeRow | null {
  const gene = row.gene;
  const phenotype = row.phenotype;
  if (typeof gene !== 'string' || typeof phenotype !== 'string') return null;
  return {
    gene,
    phenotype,
    diplotype: typeof row.diplotype === 'string' ? row.diplotype : '',
  };
}

export function parsePgxPhenotypes(raw: PgxProfileResponse['phenotypes']): PgxPhenotypeRow[] {
  if (!raw?.length) return [];
  return raw.map((r: Record<string, unknown>) => parsePgxPhenotype(r)).filter((p): p is PgxPhenotypeRow => p !== null);
}

export function parseInteractionPhenotypes(data: unknown): InteractionPhenotypesResponse | null {
  if (!isRecord(data)) return null;
  const phenotypes: Record<string, string> = {};
  if (isRecord(data.phenotypes)) {
    for (const [k, v] of Object.entries(data.phenotypes)) {
      if (typeof v === 'string') phenotypes[k] = v;
    }
  } else if (Array.isArray(data.phenotypes)) {
    for (const row of data.phenotypes) {
      if (isRecord(row) && typeof row.gene === 'string' && typeof row.phenotype === 'string') {
        phenotypes[row.gene] = row.phenotype;
      }
    }
  }
  return {
    patient_ref: typeof data.patient_ref === 'string' ? data.patient_ref : '',
    phenotypes,
    draft_notice: typeof data.draft_notice === 'string' ? data.draft_notice : '',
  };
}