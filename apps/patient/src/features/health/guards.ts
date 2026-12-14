import { normaliseReleasedRaw } from '../visits/guards';
import type {
  MedicationItem,
  MyMedicationsResponse,
  MyReleasedResponse,
  PatientTimelineEvent,
  PatientTimelineResponse,
  ReleasedItem,
  ReleasedResult,
} from './types';

/** MX-54 ships {display_name, dose_text}; the contract named them {name, dose, route, frequency, instructions}. */
function normaliseMed(v: unknown): unknown {
  if (!v || typeof v !== 'object') return v;
  const o = v as Record<string, unknown>;
  if (typeof o.name === 'string') return v;
  if (typeof o.display_name !== 'string') return v;
  return {
    name: o.display_name,
    dose: typeof o.dose_text === 'string' ? o.dose_text : typeof o.dose === 'string' ? o.dose : '',
    route: typeof o.route === 'string' ? o.route : '',
    frequency: typeof o.frequency === 'string' ? o.frequency : '',
    instructions: typeof o.instructions === 'string' ? o.instructions : '',
    since: typeof o.since === 'string' ? o.since : null,
    codes: Array.isArray(o.codes) ? o.codes : [],
  };
}

function isMedItem(v: unknown): v is MedicationItem {
  if (!v || typeof v !== 'object') return false;
  const o = v as MedicationItem;
  return typeof o.name === 'string' && typeof o.dose === 'string' && typeof o.route === 'string' && typeof o.frequency === 'string' && typeof o.instructions === 'string';
}

export function parseMedications(raw: unknown): MyMedicationsResponse {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_medications');
  const o = raw as MyMedicationsResponse;
  const items = Array.isArray(o.items) ? (o.items as unknown[]).map(normaliseMed).filter(isMedItem) : [];
  return {
    synthetic: o.synthetic !== false,
    last_reconciled_at: typeof o.last_reconciled_at === 'string' ? o.last_reconciled_at : o.last_reconciled_at === null ? null : null,
    items,
  };
}

function isReleasedResult(v: unknown): v is ReleasedResult {
  if (!v || typeof v !== 'object') return false;
  const r = v as ReleasedResult;
  return typeof r.display === 'string' && typeof r.value === 'string';
}

function isReleasedItem(v: unknown): v is ReleasedItem {
  if (!v || typeof v !== 'object') return false;
  const i = v as ReleasedItem;
  return typeof i.id === 'string' && typeof i.kind === 'string' && typeof i.title === 'string' && typeof i.released_at === 'string';
}

export function parseReleased(raw: unknown): MyReleasedResponse {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_released');
  const o = raw as MyReleasedResponse;
  const items = Array.isArray(o.items)
    ? (o.items as unknown[]).map(normaliseReleasedRaw).filter(isReleasedItem).map((item) => ({
        ...item,
        sections: Array.isArray(item.sections)
          ? item.sections.filter((s) => s && typeof s.heading === 'string' && typeof s.body === 'string')
          : [],
        evidence: Array.isArray(item.evidence) ? item.evidence.filter((e) => e && typeof e.id === 'string' && typeof e.tier === 'number') : [],
        result: item.result && isReleasedResult(item.result) ? item.result : null,
        released_by:
          item.released_by && typeof item.released_by.display_name === 'string'
            ? item.released_by
            : { id: 'unknown', display_name: 'Care team' },
      }))
    : [];
  return { synthetic: o.synthetic !== false, items };
}

function isTimelineEvent(v: unknown): v is PatientTimelineEvent {
  if (!v || typeof v !== 'object') return false;
  const e = v as PatientTimelineEvent;
  return typeof e.occurred_at === 'string' && typeof e.label === 'string';
}

export function parseTimeline(raw: unknown): PatientTimelineResponse {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_timeline');
  const o = raw as PatientTimelineResponse;
  const events = Array.isArray(o.events) ? o.events.filter(isTimelineEvent) : [];
  return {
    patient_id: typeof o.patient_id === 'string' ? o.patient_id : '',
    events,
    synthetic: o.synthetic !== false,
  };
}