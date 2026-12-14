import type { ChangeRequestView } from './types';

export type ChangeStep = 'evaluate' | 'approve' | 'apply';

export function canRunChangeStep(status: string, step: ChangeStep): boolean {
  switch (step) {
    case 'evaluate':
      return status === 'proposed';
    case 'approve':
      return status === 'eval_passed';
    case 'apply':
      return status === 'approved';
    default:
      return false;
  }
}

export function nextChangeStep(status: string): ChangeStep | null {
  if (status === 'proposed') return 'evaluate';
  if (status === 'eval_passed') return 'approve';
  if (status === 'approved') return 'apply';
  return null;
}

export function changeStatusLabel(status: string): string {
  const map: Record<string, string> = {
    proposed: 'Proposed',
    eval_passed: 'Evaluation passed',
    eval_failed: 'Evaluation failed',
    approved: 'Approved',
    applied: 'Applied',
  };
  return map[status] ?? status;
}

export function summarizeChange(view: ChangeRequestView | null): {
  evaluation_ref: string;
  approval_record: Record<string, unknown>;
  status: string;
} {
  if (!view) {
    return { evaluation_ref: '', approval_record: {}, status: '—' };
  }
  return {
    evaluation_ref: view.evaluation_ref ?? '',
    approval_record: (view.approval_record as Record<string, unknown> | undefined) ?? {},
    status: view.status,
  };
}