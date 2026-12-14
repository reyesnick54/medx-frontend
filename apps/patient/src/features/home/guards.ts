import { ApiError } from '@medx/app-kit';

export type InAppDelivery = {
  delivery_id: string;
  title: string;
  detail: string;
  status: 'completed' | 'due' | string;
  when_label: string;
};

export type TimelineEvent = {
  occurred_at: string;
  type: string;
  label: string;
};

export function parseInAppReminders(raw: unknown, patientId: string): InAppDelivery[] {
  if (!raw || typeof raw !== 'object') throw new ApiError(502, { detail: 'Invalid reminders' });
  const deliveries = (raw as { deliveries?: unknown }).deliveries;
  if (!Array.isArray(deliveries)) return [];
  void patientId;
  return deliveries
    .map((d) => {
      if (!d || typeof d !== 'object') return null;
      const row = d as Record<string, unknown>;
      if (typeof row.delivery_id !== 'string' || typeof row.title !== 'string') return null;
      return {
        delivery_id: row.delivery_id,
        title: row.title,
        detail: typeof row.detail === 'string' ? row.detail : '',
        status: typeof row.status === 'string' ? row.status : 'due',
        when_label: typeof row.when_label === 'string' ? row.when_label : '',
      };
    })
    .filter((x): x is InAppDelivery => x !== null);
}

export function parseTimelineEvents(raw: unknown): TimelineEvent[] {
  if (!raw || typeof raw !== 'object') return [];
  const events = (raw as { events?: unknown }).events;
  if (!Array.isArray(events)) return [];
  return events
    .map((e) => {
      if (!e || typeof e !== 'object') return null;
      const row = e as Record<string, unknown>;
      if (typeof row.occurred_at !== 'string' || typeof row.label !== 'string') return null;
      return {
        occurred_at: row.occurred_at,
        type: typeof row.type === 'string' ? row.type : '',
        label: row.label,
      };
    })
    .filter((x): x is TimelineEvent => x !== null);
}

export type PatientGreeting = {
  givenName: string | null;
};

export function parsePatientSessionName(raw: unknown): PatientGreeting {
  if (raw && typeof raw === 'object') {
    const given = (raw as { given_name?: unknown }).given_name;
    if (typeof given === 'string' && given.trim()) return { givenName: given.trim() };
    const display = (raw as { display_name?: unknown }).display_name;
    if (typeof display === 'string' && display.trim()) {
      // Synthetic records are labelled "SYNTHETIC …"; the label is not a name.
      const words = display.trim().split(/\s+/).filter((w) => w.toUpperCase() !== 'SYNTHETIC');
      return { givenName: words[0] ?? null };
    }
  }
  return { givenName: null };
}

export type HomeReading = { id: string; labelKey: 'bp' | 'glucose' | 'weight'; value: string };

export function pickLatestReadings(events: TimelineEvent[]): HomeReading[] {
  const out: HomeReading[] = [];
  const lower = events.map((e) => ({ ...e, text: e.label.toLowerCase() }));
  const bp = lower.find((e) => e.text.includes('blood_pressure') || e.text.includes('pressure'));
  if (bp) out.push({ id: 'bp', labelKey: 'bp', value: bp.label.split(':').pop()?.trim() ?? bp.label });
  const glu = lower.find((e) => e.text.includes('glucose'));
  if (glu) out.push({ id: 'glu', labelKey: 'glucose', value: glu.label.split(':').pop()?.trim() ?? glu.label });
  const wt = lower.find((e) => e.text.includes('weight'));
  if (wt) out.push({ id: 'wt', labelKey: 'weight', value: wt.label.split(':').pop()?.trim() ?? wt.label });
  return out;
}