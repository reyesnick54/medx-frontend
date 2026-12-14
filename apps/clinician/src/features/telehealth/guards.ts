import { ApiError } from '@medx/app-kit';
import type { Basis, EvidenceRef } from '@medx/clinical';
import type { JoinToken } from '@medx/video';
import type { Worklist, WorklistItem } from '../worklist/worklistSource';
import visitIdMap from './__fixtures__/visit-id-map.json';

export type TelehealthQueueStatus = 'waiting' | 'in_progress' | 'done';

export type VisitStatus =
  | 'requested'
  | 'scheduled'
  | 'checked_in'
  | 'in_progress'
  | 'completed'
  | 'no_show'
  | 'cancelled';

export interface VisitConsents {
  recording_treatment: boolean;
}

export interface VisitDetail {
  visit_id: string;
  tenant_id: string;
  patient_id: string;
  clinician_id: string;
  visit_type: 'video' | 'audio_only' | 'async_evisit' | 'econsult' | 'multi_party';
  status: VisitStatus;
  scheduled_at: string | null;
  pet_fact_refs: string[];
  recording_enabled: boolean;
  consents: VisitConsents;
  room_name: string | null;
}

export interface VisitBrief {
  visit_id: string;
  label: string;
  summary: string;
  citations: string[];
  inference_used: boolean;
}

export type ComplianceOutcome = 'ok' | 'warn' | 'block';

export interface ComplianceRuleResult {
  rule_id: string;
  outcome: ComplianceOutcome;
  message: string;
  citations: string[];
  legal_review_required: boolean;
}

export interface ComplianceEvaluation {
  results: ComplianceRuleResult[];
}

export interface CitedStatement {
  text: string;
  transcript_span_ids: string[];
  evidence_fact_refs: string[];
}

export interface SoapSection {
  section: 'subjective' | 'objective' | 'assessment' | 'plan';
  statements: CitedStatement[];
}

export interface VisitNote {
  visit_id: string;
  label: string;
  sections: SoapSection[];
  inference_used: boolean;
  clinician_edits: Partial<Record<SoapSection['section'], string>>;
  clinician_signed_off: boolean;
  signed_off_by: string | null;
  signed_off_at: string | null;
}

export interface AfterVisitSummary {
  visit_id: string;
  locale: string;
  label: string;
  summary: string;
  clinician_signed_off: boolean;
  signed_off_by: string | null;
  signed_off_at: string | null;
  released_at: string | null;
}

export interface TelehealthWorklistItem extends WorklistItem {
  visit_id: string | null;
}

export interface TelehealthJoinToken extends JoinToken {
  participant_identity: string;
  provider: 'fake' | 'livekit';
  media_url: string | null;
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const VISIT_STATUSES: VisitStatus[] = [
  'requested',
  'scheduled',
  'checked_in',
  'in_progress',
  'completed',
  'no_show',
  'cancelled',
];

const SOAP_SECTIONS: SoapSection['section'][] = ['subjective', 'objective', 'assessment', 'plan'];

function parseConsents(raw: unknown): VisitConsents {
  if (!isRecord(raw)) return { recording_treatment: false };
  const recording = raw.recording_treatment;
  if (typeof recording === 'boolean') return { recording_treatment: recording };
  return { recording_treatment: false };
}

export function parseVisitDetail(raw: unknown): VisitDetail {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid visit payload' });
  const visit_id = raw.visit_id;
  const tenant_id = raw.tenant_id;
  const patient_id = raw.patient_id;
  const clinician_id = raw.clinician_id;
  const visit_type = raw.visit_type;
  const status = raw.status;
  if (
    typeof visit_id !== 'string' ||
    typeof tenant_id !== 'string' ||
    typeof patient_id !== 'string' ||
    typeof clinician_id !== 'string' ||
    typeof visit_type !== 'string' ||
    typeof status !== 'string'
  ) {
    throw new ApiError(502, { detail: 'Invalid visit payload' });
  }
  if (!VISIT_STATUSES.includes(status as VisitStatus)) throw new ApiError(502, { detail: 'Invalid visit status' });
  const pet_fact_refs = Array.isArray(raw.pet_fact_refs) ? raw.pet_fact_refs.filter((x): x is string => typeof x === 'string') : [];
  return {
    visit_id,
    tenant_id,
    patient_id,
    clinician_id,
    visit_type: visit_type as VisitDetail['visit_type'],
    status: status as VisitStatus,
    scheduled_at: typeof raw.scheduled_at === 'string' ? raw.scheduled_at : null,
    pet_fact_refs,
    recording_enabled: raw.recording_enabled === true,
    consents: parseConsents(raw.consents),
    room_name: typeof raw.room_name === 'string' ? raw.room_name : null,
  };
}

export function parseVisitBrief(raw: unknown): VisitBrief {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid brief payload' });
  if (typeof raw.visit_id !== 'string' || typeof raw.summary !== 'string') {
    throw new ApiError(502, { detail: 'Invalid brief payload' });
  }
  return {
    visit_id: raw.visit_id,
    label: typeof raw.label === 'string' ? raw.label : 'DRAFT — clinician review required',
    summary: raw.summary,
    citations: Array.isArray(raw.citations) ? raw.citations.filter((c): c is string => typeof c === 'string') : [],
    inference_used: raw.inference_used === true,
  };
}

export function parseCompliance(raw: unknown): ComplianceEvaluation {
  if (!isRecord(raw) || !Array.isArray(raw.results)) throw new ApiError(502, { detail: 'Invalid compliance payload' });
  const results: ComplianceRuleResult[] = [];
  for (const item of raw.results) {
    if (!isRecord(item)) continue;
    const outcome = item.outcome;
    if (outcome !== 'ok' && outcome !== 'warn' && outcome !== 'block') continue;
    if (typeof item.rule_id !== 'string' || typeof item.message !== 'string') continue;
    results.push({
      rule_id: item.rule_id,
      outcome,
      message: item.message,
      citations: Array.isArray(item.citations) ? item.citations.filter((c): c is string => typeof c === 'string') : [],
      legal_review_required: item.legal_review_required === true,
    });
  }
  return { results };
}

function parseSoapSection(raw: unknown): SoapSection | null {
  if (!isRecord(raw)) return null;
  const section = raw.section;
  if (typeof section !== 'string' || !SOAP_SECTIONS.includes(section as SoapSection['section'])) return null;
  const statementsRaw = raw.statements;
  const statements: CitedStatement[] = [];
  if (Array.isArray(statementsRaw)) {
    for (const s of statementsRaw) {
      if (!isRecord(s) || typeof s.text !== 'string') continue;
      statements.push({
        text: s.text,
        transcript_span_ids: Array.isArray(s.transcript_span_ids)
          ? s.transcript_span_ids.filter((x): x is string => typeof x === 'string')
          : [],
        evidence_fact_refs: Array.isArray(s.evidence_fact_refs)
          ? s.evidence_fact_refs.filter((x): x is string => typeof x === 'string')
          : [],
      });
    }
  }
  return { section: section as SoapSection['section'], statements };
}

export function parseVisitNote(raw: unknown): VisitNote {
  if (!isRecord(raw) || typeof raw.visit_id !== 'string') throw new ApiError(502, { detail: 'Invalid visit note' });
  const sections = Array.isArray(raw.sections)
    ? raw.sections.map(parseSoapSection).filter((s): s is SoapSection => s !== null)
    : [];
  const editsRaw = isRecord(raw.clinician_edits) ? raw.clinician_edits : {};
  const clinician_edits: VisitNote['clinician_edits'] = {};
  for (const key of SOAP_SECTIONS) {
    const val = editsRaw[key];
    if (typeof val === 'string') clinician_edits[key] = val;
  }
  return {
    visit_id: raw.visit_id,
    label: typeof raw.label === 'string' ? raw.label : 'DRAFT — clinician review required',
    sections,
    inference_used: raw.inference_used === true,
    clinician_edits,
    clinician_signed_off: raw.clinician_signed_off === true,
    signed_off_by: typeof raw.signed_off_by === 'string' ? raw.signed_off_by : null,
    signed_off_at: typeof raw.signed_off_at === 'string' ? raw.signed_off_at : null,
  };
}

export function parseAfterVisitSummary(raw: unknown): AfterVisitSummary {
  if (!isRecord(raw) || typeof raw.visit_id !== 'string' || typeof raw.locale !== 'string') {
    throw new ApiError(502, { detail: 'Invalid after-visit summary' });
  }
  return {
    visit_id: raw.visit_id,
    locale: raw.locale,
    label: typeof raw.label === 'string' ? raw.label : 'DRAFT — clinician review required',
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    clinician_signed_off: raw.clinician_signed_off === true,
    signed_off_by: typeof raw.signed_off_by === 'string' ? raw.signed_off_by : null,
    signed_off_at: typeof raw.signed_off_at === 'string' ? raw.signed_off_at : null,
    released_at: typeof raw.released_at === 'string' ? raw.released_at : null,
  };
}

export function parseJoinTokenMx54(raw: unknown): TelehealthJoinToken {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid join token' });
  const token = raw.token;
  const room_name = raw.room_name;
  const expires_at = raw.expires_at;
  const ttl_seconds = raw.ttl_seconds;
  if (typeof token !== 'string' || typeof room_name !== 'string' || typeof expires_at !== 'number' || typeof ttl_seconds !== 'number') {
    throw new ApiError(502, { detail: 'Invalid join token' });
  }
  const provider = raw.provider === 'livekit' ? 'livekit' : 'fake';
  const media_url = raw.media_url === null || typeof raw.media_url === 'string' ? (raw.media_url as string | null) : null;
  const participant_identity = typeof raw.participant_identity === 'string' ? raw.participant_identity : 'clinician';
  return { token, room_name, expires_at, ttl_seconds, provider, media_url, participant_identity };
}

const visitMap = visitIdMap as Record<string, string>;

export function resolveVisitIdForAppointment(item: WorklistItem): string | null {
  const fromItem = (item as { visit_id?: unknown }).visit_id;
  if (typeof fromItem === 'string' && fromItem) return fromItem;
  return visitMap[item.appointment_id] ?? null;
}

export function attachVisitIds(worklist: Worklist): { worklist: Worklist; items: TelehealthWorklistItem[]; demoVisitIds: boolean } {
  let demoVisitIds = false;
  const items: TelehealthWorklistItem[] = worklist.items.map((item) => {
    const fromApi = (item as { visit_id?: unknown }).visit_id;
    if (typeof fromApi === 'string' && fromApi) {
      return { ...item, visit_id: fromApi };
    }
    const mapped = visitMap[item.appointment_id] ?? null;
    if (mapped) demoVisitIds = true;
    return { ...item, visit_id: mapped };
  });
  return { worklist, items, demoVisitIds };
}

export function telehealthQueueStatus(item: TelehealthWorklistItem): TelehealthQueueStatus {
  if (item.status === 'completed' || item.status === 'cancelled') return 'done';
  if (item.status === 'telehealth_waiting' || item.status === 'scheduled') return 'waiting';
  return 'in_progress';
}

function evidenceFromRefs(ids: string[], prefix: string): EvidenceRef[] {
  return ids.map((id, i) => ({
    id: `${prefix}-${id}`,
    tier: 3 as const,
    title: id,
  }));
}

export function briefBasis(brief: VisitBrief, visit: VisitDetail): Basis {
  return {
    inputs: `Visit ${visit.visit_id} · PET facts: ${visit.pet_fact_refs.join(', ') || 'none'}`,
    logic: brief.inference_used ? 'Model-assisted brief from pre-visit questionnaire and PET context' : 'Deterministic brief from structured inputs',
    regulatory: 'Non-device CDS draft — clinician sign-off required before clinical use',
    modelPath: brief.inference_used ? 'MEDX model gateway (synthetic profile)' : 'Rules-only path',
    evidence: evidenceFromRefs([...brief.citations, ...visit.pet_fact_refs], 'brief'),
  };
}

export function noteBasis(note: VisitNote, visit: VisitDetail): Basis {
  const spanIds = note.sections.flatMap((s) => s.statements.flatMap((st) => st.transcript_span_ids));
  const facts = note.sections.flatMap((s) => s.statements.flatMap((st) => st.evidence_fact_refs));
  return {
    inputs: `Transcript spans: ${spanIds.length} · PET facts: ${facts.length || visit.pet_fact_refs.length}`,
    logic: note.inference_used ? 'Ambient SOAP draft with mandatory span or PET citations' : 'Deterministic SOAP from transcript spans',
    regulatory: 'Draft documentation — not part of the legal record until signed',
    modelPath: note.inference_used ? 'Ambient documentation task (synthetic)' : 'Citation filter only',
    evidence: evidenceFromRefs([...new Set([...facts, ...visit.pet_fact_refs])], 'note'),
  };
}