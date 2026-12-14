import { ApiError } from '@medx/app-kit';
import type { EvidenceRef } from '@medx/clinical';

export type ObligationStatus = 'open' | 'pending_transfer' | 'closed';

export type FollowUpInboxTotals = {
  count: number;
  open: number;
  pending_transfer: number;
  closed: number;
  overdue: number;
};

export type FollowUpInboxItem = {
  obligation_id: string;
  patient_id: string;
  finding_id: string;
  accountable_owner_id: string;
  status: ObligationStatus;
  revision: number;
  due_at: string;
  why_open: string;
  is_overdue?: boolean;
  pending_transfer?: { proposed_owner_id: string; proposed_by_id: string; proposed_at: string } | null;
  export_hints?: {
    case_id: string;
    case_checkpoint_id: string;
    destination_id: string;
  };
  closure_candidate?: {
    result_id: string;
    result_version: number;
    review_id: string;
  };
  imaging_episode_id?: string;
  acknowledged_at?: string | null;
};

export type FollowUpInbox = {
  items: FollowUpInboxItem[];
  totals: FollowUpInboxTotals;
  viewer_id: string;
  role: string;
};

export type TeamWorkItem = {
  obligation_id: string;
  patient_id: string;
  why_open: string;
  due_at: string;
  accountable_owner_id: string;
  covering_actor_id?: string;
  obligation_status: ObligationStatus;
  obligation_revision: number;
  pending_reasons?: string[];
  priority_explanation?: string;
};

export type TeamInbox = {
  department_name?: string;
  items: TeamWorkItem[];
  counts?: Record<string, number>;
  viewer_id?: string;
};

export type ObligationDetail = FollowUpInboxItem & {
  history?: { action: string; occurred_at: string; actor_id: string; detail?: Record<string, unknown> }[];
  evidence_required_to_close?: {
    eligible_result_kinds: string[];
    same_patient_result: boolean;
    review_of_exact_result_version: boolean;
  } | null;
  closure_requirements?: { eligible_result_kinds: string[] };
};

export type ImagingStudyRow = {
  uid: string;
  modality: string;
  started?: string;
  description: string;
  status: string;
  episode_id?: string;
};

export type ImagingSearchResult = {
  allowed: boolean;
  studies: ImagingStudyRow[];
  draft_notice?: string;
};

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const STATUSES: ObligationStatus[] = ['open', 'pending_transfer', 'closed'];

export function parseInboxItem(raw: unknown): FollowUpInboxItem | null {
  if (!isRecord(raw)) return null;
  const obligation_id = raw.obligation_id;
  const patient_id = raw.patient_id;
  const finding_id = raw.finding_id;
  const accountable_owner_id = raw.accountable_owner_id;
  const status = raw.status;
  const revision = raw.revision;
  const due_at = raw.due_at;
  const why_open = raw.why_open;
  if (
    typeof obligation_id !== 'string' ||
    typeof patient_id !== 'string' ||
    typeof finding_id !== 'string' ||
    typeof accountable_owner_id !== 'string' ||
    typeof revision !== 'number' ||
    typeof due_at !== 'string' ||
    typeof why_open !== 'string' ||
    !STATUSES.includes(status as ObligationStatus)
  ) {
    return null;
  }
  const export_hints = parseExportHints(raw.export_hints);
  const closure_candidate = parseClosureCandidate(raw.closure_candidate);
  return {
    obligation_id,
    patient_id,
    finding_id,
    accountable_owner_id,
    status: status as ObligationStatus,
    revision,
    due_at,
    why_open,
    is_overdue: typeof raw.is_overdue === 'boolean' ? raw.is_overdue : undefined,
    pending_transfer: parsePendingTransfer(raw.pending_transfer),
    export_hints,
    closure_candidate,
    imaging_episode_id: typeof raw.imaging_episode_id === 'string' ? raw.imaging_episode_id : undefined,
    acknowledged_at: typeof raw.acknowledged_at === 'string' ? raw.acknowledged_at : raw.acknowledged_at === null ? null : undefined,
  };
}

function parsePendingTransfer(raw: unknown) {
  if (raw === null) return null;
  if (!isRecord(raw)) return undefined;
  if (typeof raw.proposed_owner_id !== 'string') return undefined;
  return {
    proposed_owner_id: raw.proposed_owner_id,
    proposed_by_id: typeof raw.proposed_by_id === 'string' ? raw.proposed_by_id : '',
    proposed_at: typeof raw.proposed_at === 'string' ? raw.proposed_at : '',
  };
}

function parseExportHints(raw: unknown) {
  if (!isRecord(raw)) return undefined;
  if (typeof raw.case_id !== 'string' || typeof raw.case_checkpoint_id !== 'string') return undefined;
  return {
    case_id: raw.case_id,
    case_checkpoint_id: raw.case_checkpoint_id,
    destination_id: typeof raw.destination_id === 'string' ? raw.destination_id : 'site-synthetic-hospital-01',
  };
}

function parseClosureCandidate(raw: unknown) {
  if (!isRecord(raw)) return undefined;
  if (typeof raw.result_id !== 'string' || typeof raw.review_id !== 'string' || typeof raw.result_version !== 'number') {
    return undefined;
  }
  return {
    result_id: raw.result_id,
    result_version: raw.result_version,
    review_id: raw.review_id,
  };
}

export function parseFollowUpInbox(raw: unknown): FollowUpInbox {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid follow-up inbox payload' });
  const itemsRaw = raw.items;
  if (!Array.isArray(itemsRaw)) throw new ApiError(502, { detail: 'Invalid follow-up inbox payload' });
  const totalsRaw = raw.totals;
  if (!isRecord(totalsRaw)) throw new ApiError(502, { detail: 'Invalid follow-up inbox payload' });
  const items = itemsRaw.map(parseInboxItem).filter((i): i is FollowUpInboxItem => i !== null);
  const totals: FollowUpInboxTotals = {
    count: typeof totalsRaw.count === 'number' ? totalsRaw.count : items.length,
    open: typeof totalsRaw.open === 'number' ? totalsRaw.open : 0,
    pending_transfer: typeof totalsRaw.pending_transfer === 'number' ? totalsRaw.pending_transfer : 0,
    closed: typeof totalsRaw.closed === 'number' ? totalsRaw.closed : 0,
    overdue: typeof totalsRaw.overdue === 'number' ? totalsRaw.overdue : 0,
  };
  return {
    items,
    totals,
    viewer_id: typeof raw.viewer_id === 'string' ? raw.viewer_id : '',
    role: typeof raw.role === 'string' ? raw.role : 'clinician',
  };
}

export function parseTeamWorkItem(raw: unknown): TeamWorkItem | null {
  if (!isRecord(raw)) return null;
  const obligation_id = raw.obligation_id;
  const patient_id = raw.patient_id;
  const why_open = raw.why_open;
  const due_at = raw.due_at;
  const accountable_owner_id = raw.accountable_owner_id;
  const obligation_status = raw.obligation_status ?? raw.status;
  const obligation_revision = raw.obligation_revision ?? raw.revision;
  if (
    typeof obligation_id !== 'string' ||
    typeof patient_id !== 'string' ||
    typeof why_open !== 'string' ||
    typeof due_at !== 'string' ||
    typeof accountable_owner_id !== 'string' ||
    typeof obligation_revision !== 'number' ||
    !STATUSES.includes(obligation_status as ObligationStatus)
  ) {
    return null;
  }
  return {
    obligation_id,
    patient_id,
    why_open,
    due_at,
    accountable_owner_id,
    obligation_status: obligation_status as ObligationStatus,
    obligation_revision,
    covering_actor_id: typeof raw.covering_actor_id === 'string' ? raw.covering_actor_id : undefined,
    pending_reasons: Array.isArray(raw.pending_reasons) ? raw.pending_reasons.map(String) : undefined,
    priority_explanation: typeof raw.priority_explanation === 'string' ? raw.priority_explanation : undefined,
  };
}

export function parseTeamInbox(raw: unknown): TeamInbox {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid team inbox payload' });
  const itemsRaw = raw.items;
  if (!Array.isArray(itemsRaw)) throw new ApiError(502, { detail: 'Invalid team inbox payload' });
  return {
    department_name: typeof raw.department_name === 'string' ? raw.department_name : undefined,
    items: itemsRaw.map(parseTeamWorkItem).filter((i): i is TeamWorkItem => i !== null),
    counts: isRecord(raw.counts) ? (raw.counts as Record<string, number>) : undefined,
    viewer_id: typeof raw.viewer_id === 'string' ? raw.viewer_id : undefined,
  };
}

export function parseObligationEnvelope(raw: unknown): ObligationDetail {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid obligation payload' });
  const obligationRaw: Record<string, unknown> = isRecord(raw.obligation) ? raw.obligation : isRecord(raw) ? raw : {};
  const base = parseInboxItem(obligationRaw);
  if (!base) throw new ApiError(502, { detail: 'Invalid obligation payload' });
  const history = Array.isArray(obligationRaw.history)
    ? obligationRaw.history
        .filter(isRecord)
        .map((h) => ({
          action: typeof h.action === 'string' ? h.action : '',
          occurred_at: typeof h.occurred_at === 'string' ? h.occurred_at : '',
          actor_id: typeof h.actor_id === 'string' ? h.actor_id : '',
          detail: isRecord(h.detail) ? h.detail : undefined,
        }))
        .filter((h) => h.action && h.occurred_at)
    : undefined;
  const evidence_required_to_close = isRecord(obligationRaw.evidence_required_to_close)
    ? {
        eligible_result_kinds: Array.isArray(obligationRaw.evidence_required_to_close.eligible_result_kinds)
          ? obligationRaw.evidence_required_to_close.eligible_result_kinds.map(String)
          : [],
        same_patient_result: Boolean(obligationRaw.evidence_required_to_close.same_patient_result),
        review_of_exact_result_version: Boolean(obligationRaw.evidence_required_to_close.review_of_exact_result_version),
      }
    : obligationRaw.evidence_required_to_close === null
      ? null
      : undefined;
  return { ...base, history, evidence_required_to_close };
}

export function parseImagingStudy(raw: unknown): ImagingStudyRow | null {
  if (!isRecord(raw)) return null;
  const uid = typeof raw.uid === 'string' ? raw.uid : undefined;
  const status = typeof raw.status === 'string' ? raw.status : 'unknown';
  let modality = 'OT';
  let description = typeof raw.description === 'string' ? raw.description : '';
  let started: string | undefined = typeof raw.started === 'string' ? raw.started : undefined;
  if (uid) {
    const modalityRaw = raw.modality;
    if (Array.isArray(modalityRaw) && modalityRaw[0] && isRecord(modalityRaw[0]) && typeof modalityRaw[0].code === 'string') {
      modality = modalityRaw[0].code;
    }
    return {
      uid,
      modality,
      started,
      description: description || 'Imaging study',
      status,
      episode_id: typeof raw.episode_id === 'string' ? raw.episode_id : undefined,
    };
  }
  return null;
}

export function parseImagingSearch(raw: unknown): ImagingSearchResult {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid imaging search payload' });
  const studiesRaw = raw.studies;
  const studies = Array.isArray(studiesRaw)
    ? studiesRaw.map(parseImagingStudy).filter((s): s is ImagingStudyRow => s !== null)
    : [];
  return {
    allowed: Boolean(raw.allowed ?? true),
    studies,
    draft_notice: typeof raw.draft_notice === 'string' ? raw.draft_notice : undefined,
  };
}

export function closureCandidateFromHistory(detail: ObligationDetail): FollowUpInboxItem['closure_candidate'] | undefined {
  if (detail.closure_candidate) return detail.closure_candidate;
  const transitions = detail.history ?? [];
  const closeOrReview = [...transitions].reverse().find((t) => t.action === 'result_review' || t.action === 'close');
  const d = closeOrReview?.detail;
  if (!d) return undefined;
  const result_id = d.result_id;
  const result_version = d.result_version;
  const review_id = d.review_id;
  if (typeof result_id === 'string' && typeof review_id === 'string' && typeof result_version === 'number') {
    return { result_id, result_version, review_id };
  }
  return undefined;
}

export function basisEvidenceFromObligation(detail: ObligationDetail): EvidenceRef[] {
  return [
    {
      id: `obligation:${detail.obligation_id}`,
      tier: 3,
      title: detail.why_open,
    },
  ];
}