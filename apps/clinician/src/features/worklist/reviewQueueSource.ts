import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, unwrap, useApp } from '@medx/app-kit';
import type { EvidenceRef } from '@medx/clinical';

export type ReviewQueueItemKind = 'route_decision' | 'finding' | 'task' | 'other';

export interface ReviewQueuePatient {
  id: string;
  display_name: string;
}

export interface ReviewQueueBasis {
  inputs?: string;
  logic?: string;
  uncertainty?: string;
  regulatory?: string;
  model_path?: string;
  evidence?: EvidenceRef[];
}

export interface ReviewQueueItem {
  item_id: string;
  kind: ReviewQueueItemKind;
  title: string;
  summary?: string;
  patient: ReviewQueuePatient;
  queued_at: string;
  draft_meta?: string;
  basis?: ReviewQueueBasis | null;
  body?: string;
  route_decision_id?: string;
  finding_id?: string;
  task_id?: string;
  expected_evidence_revision_id?: string;
  expected_revision_id?: string;
  expected_candidate_id?: string;
  expected_candidate_revision?: number;
  task_revision_id?: string;
}

export interface ReviewQueue {
  tenant_id?: string;
  queue: ReviewQueueItem[];
  synthetic_only?: boolean;
  human_review_required?: boolean;
}

const KINDS: ReviewQueueItemKind[] = ['route_decision', 'finding', 'task', 'other'];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseEvidence(raw: unknown): EvidenceRef[] {
  if (!Array.isArray(raw)) return [];
  const out: EvidenceRef[] = [];
  for (const row of raw) {
    if (!isRecord(row)) continue;
    const id = row.id;
    const tier = row.tier;
    const title = row.title;
    if (typeof id !== 'string' || typeof title !== 'string' || typeof tier !== 'number') continue;
    if (tier < 1 || tier > 5) continue;
    out.push({ id, tier: tier as EvidenceRef['tier'], title, href: typeof row.href === 'string' ? row.href : undefined });
  }
  return out;
}

function parseBasis(raw: unknown): ReviewQueueBasis | null {
  if (!isRecord(raw)) return null;
  return {
    inputs: typeof raw.inputs === 'string' ? raw.inputs : undefined,
    logic: typeof raw.logic === 'string' ? raw.logic : undefined,
    uncertainty: typeof raw.uncertainty === 'string' ? raw.uncertainty : undefined,
    regulatory: typeof raw.regulatory === 'string' ? raw.regulatory : undefined,
    model_path: typeof raw.model_path === 'string' ? raw.model_path : undefined,
    evidence: parseEvidence(raw.evidence),
  };
}

export function parseReviewQueueItem(raw: unknown): ReviewQueueItem | null {
  if (!isRecord(raw)) return null;
  const item_id = raw.item_id;
  const kind = raw.kind;
  const title = raw.title;
  const patientRaw = raw.patient;
  const queued_at = raw.queued_at;
  if (typeof item_id !== 'string' || typeof title !== 'string' || typeof queued_at !== 'string') return null;
  if (!KINDS.includes(kind as ReviewQueueItemKind)) return null;
  if (!isRecord(patientRaw) || typeof patientRaw.id !== 'string' || typeof patientRaw.display_name !== 'string') return null;
  const basisRaw = raw.basis;
  return {
    item_id,
    kind: kind as ReviewQueueItemKind,
    title,
    summary: typeof raw.summary === 'string' ? raw.summary : undefined,
    patient: { id: patientRaw.id, display_name: patientRaw.display_name },
    queued_at,
    draft_meta: typeof raw.draft_meta === 'string' ? raw.draft_meta : undefined,
    basis: basisRaw === null ? null : basisRaw !== undefined ? parseBasis(basisRaw) : undefined,
    body: typeof raw.body === 'string' ? raw.body : undefined,
    route_decision_id: typeof raw.route_decision_id === 'string' ? raw.route_decision_id : undefined,
    finding_id: typeof raw.finding_id === 'string' ? raw.finding_id : undefined,
    task_id: typeof raw.task_id === 'string' ? raw.task_id : undefined,
    expected_evidence_revision_id:
      typeof raw.expected_evidence_revision_id === 'string' ? raw.expected_evidence_revision_id : undefined,
    expected_revision_id: typeof raw.expected_revision_id === 'string' ? raw.expected_revision_id : undefined,
    expected_candidate_id: typeof raw.expected_candidate_id === 'string' ? raw.expected_candidate_id : undefined,
    expected_candidate_revision:
      typeof raw.expected_candidate_revision === 'number' ? raw.expected_candidate_revision : undefined,
    task_revision_id: typeof raw.task_revision_id === 'string' ? raw.task_revision_id : undefined,
  };
}

/** Parses GET /api/medx/workflow/review/queue (handler: review_queue_stub → queue[]). */
export function parseReviewQueue(raw: unknown): ReviewQueue {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid review queue payload' });
  const queueRaw = raw.queue;
  if (!Array.isArray(queueRaw)) throw new ApiError(502, { detail: 'Invalid review queue payload' });
  const queue = queueRaw.map(parseReviewQueueItem).filter((i): i is ReviewQueueItem => i !== null);
  return {
    tenant_id: typeof raw.tenant_id === 'string' ? raw.tenant_id : undefined,
    queue,
    synthetic_only: typeof raw.synthetic_only === 'boolean' ? raw.synthetic_only : undefined,
    human_review_required: typeof raw.human_review_required === 'boolean' ? raw.human_review_required : undefined,
  };
}

export const reviewQueueKey = ['workflow', 'review-queue'] as const;

export function useReviewQueue() {
  const { api } = useApp();
  return useQuery({
    queryKey: reviewQueueKey,
    queryFn: async () => {
      const raw = await unwrap(api.GET('/api/medx/workflow/review/queue'));
      return parseReviewQueue(raw);
    },
  });
}

export function useReviewQueueItem(itemId: string) {
  const query = useReviewQueue();
  const item = query.data?.queue.find((q) => q.item_id === itemId);
  return { ...query, item };
}

export type ReviewSubmitResult = { ok: true } | { ok: false; conflict: true };

export function useSubmitReview() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (item: ReviewQueueItem): Promise<ReviewSubmitResult> => {
      try {
        if (item.kind === 'route_decision') {
          if (!item.route_decision_id || !item.expected_evidence_revision_id) {
            throw new ApiError(400, { detail: 'Missing route decision review fields' });
          }
          await unwrap(
            api.POST('/api/medx/workflow/route-decisions/{route_decision_id}/review', {
              params: { path: { route_decision_id: item.route_decision_id } },
              body: {
                action: 'accept',
                expected_evidence_revision_id: item.expected_evidence_revision_id,
                expected_candidate_id: item.expected_candidate_id ?? null,
                expected_candidate_revision: item.expected_candidate_revision ?? null,
                propose_follow_up: false,
              },
            }),
          );
        } else if (item.kind === 'finding') {
          if (!item.finding_id || !item.expected_revision_id) {
            throw new ApiError(400, { detail: 'Missing finding review fields' });
          }
          await unwrap(
            api.POST('/api/medx/workflow/findings/{finding_id}/reviews', {
              params: { path: { finding_id: item.finding_id } },
              body: { expected_revision_id: item.expected_revision_id, decision: 'accepted' },
            }),
          );
        } else if (item.kind === 'task') {
          if (!item.task_id) throw new ApiError(400, { detail: 'Missing task id' });
          await unwrap(
            api.POST('/api/medx/workflow/tasks/{task_id}/review', {
              params: { path: { task_id: item.task_id }, query: { verdict: 'acknowledged' } },
            }),
          );
        } else {
          throw new ApiError(501, { detail: 'Unsupported review item kind' });
        }
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) return { ok: false, conflict: true };
        throw err;
      }
    },
    onSuccess: async (result) => {
      if (result.ok) await qc.invalidateQueries({ queryKey: reviewQueueKey });
    },
  });
}

export function useRejectReview() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (item: ReviewQueueItem): Promise<ReviewSubmitResult> => {
      try {
        if (item.kind === 'route_decision') {
          if (!item.route_decision_id || !item.expected_evidence_revision_id) {
            throw new ApiError(400, { detail: 'Missing route decision review fields' });
          }
          await unwrap(
            api.POST('/api/medx/workflow/route-decisions/{route_decision_id}/review', {
              params: { path: { route_decision_id: item.route_decision_id } },
              body: {
                action: 'dismiss',
                expected_evidence_revision_id: item.expected_evidence_revision_id,
                dismiss_reason: 'Clinician rejected in approvals queue',
                propose_follow_up: false,
              },
            }),
          );
        } else if (item.kind === 'finding') {
          if (!item.finding_id || !item.expected_revision_id) {
            throw new ApiError(400, { detail: 'Missing finding review fields' });
          }
          await unwrap(
            api.POST('/api/medx/workflow/findings/{finding_id}/reviews', {
              params: { path: { finding_id: item.finding_id } },
              body: { expected_revision_id: item.expected_revision_id, decision: 'deferred', reason: 'Clinician rejected' },
            }),
          );
        } else if (item.kind === 'task') {
          if (!item.task_id) throw new ApiError(400, { detail: 'Missing task id' });
          await unwrap(
            api.POST('/api/medx/workflow/tasks/{task_id}/review', {
              params: { path: { task_id: item.task_id }, query: { verdict: 'rejected' } },
            }),
          );
        } else {
          throw new ApiError(501, { detail: 'Unsupported review item kind' });
        }
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) return { ok: false, conflict: true };
        throw err;
      }
    },
    onSuccess: async (result) => {
      if (result.ok) await qc.invalidateQueries({ queryKey: reviewQueueKey });
    },
  });
}

export function sortQueueItems(items: ReviewQueueItem[]): ReviewQueueItem[] {
  return [...items].sort((a, b) => new Date(b.queued_at).getTime() - new Date(a.queued_at).getTime());
}

export function groupQueueItems(items: ReviewQueueItem[]): { kind: ReviewQueueItemKind; items: ReviewQueueItem[] }[] {
  const sorted = sortQueueItems(items);
  const order: ReviewQueueItemKind[] = ['route_decision', 'finding', 'task', 'other'];
  return order
    .map((kind) => ({ kind, items: sorted.filter((i) => i.kind === kind) }))
    .filter((g) => g.items.length > 0);
}