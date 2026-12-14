import type { PatientTimelineEvent, ReleasedEvidence, ReleasedItem, ReleasedResult } from './types';

export type ResultFlag = ReleasedResult['flag'];

/** Plain-language flag line keys — wording lives in strings.ts via flagMessageKey. */
export function flagMessageKey(flag: ResultFlag): 'flagHigh' | 'flagLow' | 'flagNormal' | 'flagUnknown' {
  if (flag === 'high') return 'flagHigh';
  if (flag === 'low') return 'flagLow';
  if (flag === 'normal') return 'flagNormal';
  return 'flagUnknown';
}

export function groupResultsByDate(items: ReleasedItem[]): { dateKey: string; items: ReleasedItem[] }[] {
  const resultItems = items.filter((i) => i.kind === 'result' && i.result);
  const byDate = new Map<string, ReleasedItem[]>();
  for (const item of resultItems) {
    const key = item.released_at.slice(0, 10);
    const list = byDate.get(key) ?? [];
    list.push(item);
    byDate.set(key, list);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dateKey, group]) => ({
      dateKey,
      items: group.sort((x, y) => y.released_at.localeCompare(x.released_at)),
    }));
}

/** T5 evidence is never shown to patients (clinical safety). */
export function filterPatientEvidence(evidence: ReleasedEvidence[]): ReleasedEvidence[] {
  return evidence.filter((e) => {
    if (e.tier === 5) {
      console.warn('[patient-health] Hiding tier-5 evidence from patient view:', e.id);
      return false;
    }
    return true;
  });
}

export function groupTimelineByDay(events: PatientTimelineEvent[]): { day: string; events: PatientTimelineEvent[] }[] {
  const map = new Map<string, PatientTimelineEvent[]>();
  for (const e of events) {
    const day = e.occurred_at.slice(0, 10);
    const list = map.get(day) ?? [];
    list.push(e);
    map.set(day, list);
  }
  return [...map.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, evs]) => ({
      day,
      events: evs.sort((x, y) => y.occurred_at.localeCompare(x.occurred_at)),
    }));
}

export function trendPoints(
  events: PatientTimelineEvent[],
  kind: NonNullable<PatientTimelineEvent['measure']>['kind'],
): { t: string; value: number }[] {
  return events
    .filter((e) => e.measure?.kind === kind)
    .map((e) => ({ t: e.occurred_at, value: e.measure!.value }))
    .sort((a, b) => a.t.localeCompare(b.t));
}

export function isBloodPressureUnsafe(systolic: number, diastolic: number): boolean {
  return systolic > 180 || systolic < 90 || diastolic > 120 || diastolic < 60;
}

export function isGlucoseUnsafe(mgDl: number): boolean {
  return mgDl > 300 || mgDl < 54;
}

export type FieldErrors = Record<string, string>;

/** Map FastAPI 422 bodies to field keys used in the readings form. */
export function validationErrorsFromApi(detail: unknown): FieldErrors {
  const out: FieldErrors = {};
  if (typeof detail === 'string') {
    if (detail.includes('schema_type_not_allowed')) out.schema_type = detail;
    else out.form = detail;
    return out;
  }
  if (Array.isArray(detail)) {
    for (const row of detail) {
      if (!row || typeof row !== 'object') continue;
      const loc = Array.isArray((row as { loc?: unknown }).loc) ? (row as { loc: unknown[] }).loc : [];
      const msg = typeof (row as { msg?: unknown }).msg === 'string' ? (row as { msg: string }).msg : 'Invalid value';
      const field = String(loc[loc.length - 1] ?? 'form');
      out[field] = msg;
    }
  } else if (detail && typeof detail === 'object' && 'detail' in detail) {
    return validationErrorsFromApi((detail as { detail: unknown }).detail);
  }
  return out;
}