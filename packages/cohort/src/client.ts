import { ApiError } from '@medx/app-kit';
import { appFromBase } from '@medx/api-client';

/** Fetches a demo-cohort endpoint on the same origin (behind the access gate). */
export async function cohortFetch<T>(path: string, init: { method?: 'GET' | 'POST'; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Medx-App': appFromBase(import.meta.env.BASE_URL ?? '/'),
  };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(path, {
    method: init.method ?? 'GET',
    credentials: 'same-origin',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) throw new ApiError(res.status, payload ?? { detail: `HTTP ${res.status}` });
  return payload as T;
}

export const COHORT_BASE = '/api/demo/v1';
