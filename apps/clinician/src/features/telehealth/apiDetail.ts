import { ApiError } from '@medx/app-kit';

function detailMessage(detail: unknown): string | null {
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (detail && typeof detail === 'object') {
    const o = detail as Record<string, unknown>;
    if (typeof o.detail === 'string') return o.detail;
    if (typeof o.message === 'string') return o.message;
    if (typeof o.error === 'string') return o.error;
    if (o.detail && typeof o.detail === 'object') {
      const inner = o.detail as Record<string, unknown>;
      if (typeof inner.error === 'string') return inner.error;
    }
  }
  return null;
}

/** Turn 409/422 API errors into user-visible copy without hiding the failure. */
export function messageFromApiError(err: unknown, fallback: string): string {
  if (!(err instanceof ApiError)) return err instanceof Error ? err.message : fallback;
  const fromBody = detailMessage(err.detail);
  if (fromBody) return fromBody.replace(/_/g, ' ');
  if (err.status === 409) return 'This visit changed — reload and try again';
  if (err.status === 403) return 'You are not allowed to perform this step';
  if (err.status === 422) return 'The server rejected this action — check required fields';
  return fallback;
}