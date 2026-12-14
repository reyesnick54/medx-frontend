import { ApiError } from '@medx/app-kit';

export type AppointmentChannel = 'clinic' | 'telehealth';
export type AppointmentStatus = 'booked' | 'checked_in' | 'completed' | 'cancelled' | 'no_show';

export type MeAppointment = {
  appointment_id: string;
  start: string;
  end: string;
  clinician: { id: string; display_name: string; specialty: string };
  channel: AppointmentChannel;
  status: AppointmentStatus;
  visit_id: string | null;
  location: string | null;
  can_cancel: boolean;
  can_join: boolean;
};

export type MeAppointmentsList = {
  synthetic: boolean;
  items: MeAppointment[];
};

export type ReleasedKind = 'care_plan' | 'precision_plan' | 'after_visit_summary' | 'result' | 'education';

export type ReleasedItem = {
  id: string;
  kind: ReleasedKind;
  title: string;
  released_at: string;
  released_by: { id: string; display_name: string };
  locale: 'en' | 'ar';
  sections: { heading: string; body: string }[];
  result: {
    code: string;
    system: string;
    display: string;
    value: string;
    unit: string;
    reference_range: string;
    flag: 'high' | 'low' | 'normal' | null;
  } | null;
  evidence: { id: string; tier: number; title: string; url: string | null }[];
};

export type MeReleasedList = {
  synthetic: boolean;
  items: ReleasedItem[];
};

export type SchedulingAppointment = {
  appointment_id: string;
  tenant_id: string;
  patient_id: string;
  practitioner_id: string;
  schedule_id: string;
  slot_id: string;
  status: string;
  start: string;
  end: string;
  timezone: string;
  visit_type: string;
  modality: string;
  language: string;
  telehealth_visit_id: string | null;
};

export type SlotRecord = {
  slot_id: string;
  start: string;
  end: string;
  timezone: string;
};

export type JoinTokenResponse = {
  token: string;
  room_name: string;
  expires_at: number;
  ttl_seconds: number;
  participant_identity?: string;
  provider?: string | null;
  media_url?: string | null;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object';
}

function parseClinician(v: unknown): MeAppointment['clinician'] | null {
  if (!isRecord(v)) return null;
  if (typeof v.id !== 'string' || typeof v.display_name !== 'string') return null;
  return { id: v.id, display_name: v.display_name, specialty: typeof v.specialty === 'string' ? v.specialty : '' };
}

/**
 * S3M-Core MX-54 reports workflow states the contract did not list (for example
 * "telehealth_waiting"). Map them onto the states the screens know.
 */
export function normaliseAppointmentStatus(v: unknown): AppointmentStatus | null {
  switch (v) {
    case 'booked':
    case 'checked_in':
    case 'completed':
    case 'cancelled':
    case 'no_show':
      return v;
    case 'scheduled':
    case 'confirmed':
    case 'pending':
      return 'booked';
    case 'telehealth_waiting':
    case 'waiting':
    case 'arrived':
    case 'in_progress':
      return 'checked_in';
    case 'canceled':
      return 'cancelled';
    default:
      return null;
  }
}

function parseMeAppointment(v: unknown): MeAppointment | null {
  if (!isRecord(v)) return null;
  // MX-54 ships the clinician as `practitioner`; the contract called it `clinician`.
  const clinician = parseClinician(v.clinician ?? v.practitioner);
  const channel = v.channel === 'clinic' || v.channel === 'telehealth' ? v.channel : null;
  const status = normaliseAppointmentStatus(v.status);
  if (
    typeof v.appointment_id !== 'string' ||
    typeof v.start !== 'string' ||
    typeof v.end !== 'string' ||
    !clinician ||
    !channel ||
    !status ||
    typeof v.can_join !== 'boolean'
  ) {
    return null;
  }
  return {
    appointment_id: v.appointment_id,
    start: v.start,
    end: v.end,
    clinician,
    channel,
    status,
    visit_id: typeof v.visit_id === 'string' ? v.visit_id : v.visit_id === null ? null : null,
    location: typeof v.location === 'string' ? v.location : v.location === null ? null : null,
    can_cancel: v.can_cancel === true,
    can_join: v.can_join,
  };
}

export function parseMeAppointments(raw: unknown): MeAppointmentsList {
  if (!isRecord(raw) || !Array.isArray(raw.items)) throw new ApiError(502, { detail: 'Invalid appointments list' });
  const items = raw.items.map(parseMeAppointment).filter((x): x is MeAppointment => x !== null);
  return { synthetic: raw.synthetic !== false, items };
}

/** API release kinds (S3M-Core ME_RELEASE_KINDS) mapped to the kinds the screens use. */
const API_TO_SCREEN_KIND: Record<string, ReleasedKind> = {
  health_report: 'result',
  precision_summary: 'precision_plan',
  after_visit_summary: 'after_visit_summary',
  care_plan: 'care_plan',
};
const SCREEN_TO_API_KIND: Partial<Record<ReleasedKind, string>> = {
  result: 'health_report',
  precision_plan: 'precision_summary',
  after_visit_summary: 'after_visit_summary',
  care_plan: 'care_plan',
};

/** The `kind` query value the API accepts for a screen kind, or undefined when the API has no such kind. */
export function apiReleasedKind(kind: ReleasedKind | undefined): string | undefined {
  return kind ? SCREEN_TO_API_KIND[kind] : undefined;
}

/**
 * Bring an MX-54 released item ({item_id, kind: health_report, label, summary}) into the
 * contract shape the screens read. Items already in contract shape pass through unchanged.
 */
export function normaliseReleasedRaw(v: unknown): unknown {
  if (!isRecord(v)) return v;
  const out: Record<string, unknown> = { ...v };
  if (typeof out.id !== 'string' && typeof v.item_id === 'string') out.id = v.item_id;
  if (typeof v.kind === 'string' && API_TO_SCREEN_KIND[v.kind]) out.kind = API_TO_SCREEN_KIND[v.kind];
  if (!isRecord(out.released_by)) out.released_by = { id: 'care-team', display_name: 'Care team' };
  if (out.locale !== 'en' && out.locale !== 'ar') out.locale = 'en';
  if (!Array.isArray(out.sections) && typeof v.summary === 'string' && v.summary) {
    out.sections = [{ heading: '', body: v.summary }];
  }
  return out;
}

function parseReleasedItem(input: unknown): ReleasedItem | null {
  const v = normaliseReleasedRaw(input);
  if (!isRecord(v)) return null;
  const kind = v.kind;
  if (
    kind !== 'care_plan' &&
    kind !== 'precision_plan' &&
    kind !== 'after_visit_summary' &&
    kind !== 'result' &&
    kind !== 'education'
  ) {
    return null;
  }
  if (typeof v.id !== 'string' || typeof v.title !== 'string' || typeof v.released_at !== 'string') return null;
  const releasedBy = v.released_by;
  if (!isRecord(releasedBy) || typeof releasedBy.id !== 'string' || typeof releasedBy.display_name !== 'string') return null;
  const locale = v.locale === 'ar' ? 'ar' : v.locale === 'en' ? 'en' : null;
  if (!locale) return null;
  const sections = Array.isArray(v.sections)
    ? v.sections
        .map((s) => {
          if (!isRecord(s) || typeof s.heading !== 'string' || typeof s.body !== 'string') return null;
          return { heading: s.heading, body: s.body };
        })
        .filter((x): x is { heading: string; body: string } => x !== null)
    : [];
  let result: ReleasedItem['result'] = null;
  if (v.result !== null && v.result !== undefined) {
    if (!isRecord(v.result)) return null;
    const flag = v.result.flag;
    const flagOk = flag === 'high' || flag === 'low' || flag === 'normal' || flag === null;
    if (
      typeof v.result.code !== 'string' ||
      typeof v.result.system !== 'string' ||
      typeof v.result.display !== 'string' ||
      typeof v.result.value !== 'string' ||
      typeof v.result.unit !== 'string' ||
      typeof v.result.reference_range !== 'string' ||
      !flagOk
    ) {
      return null;
    }
    result = {
      code: v.result.code,
      system: v.result.system,
      display: v.result.display,
      value: v.result.value,
      unit: v.result.unit,
      reference_range: v.result.reference_range,
      flag: flag as 'high' | 'low' | 'normal' | null,
    };
  }
  const evidence = Array.isArray(v.evidence)
    ? v.evidence
        .map((e) => {
          if (!isRecord(e) || typeof e.id !== 'string' || typeof e.title !== 'string' || typeof e.tier !== 'number') return null;
          return { id: e.id, tier: e.tier, title: e.title, url: typeof e.url === 'string' ? e.url : e.url === null ? null : null };
        })
        .filter((x): x is ReleasedItem['evidence'][number] => x !== null)
    : [];
  return {
    id: v.id,
    kind,
    title: v.title,
    released_at: v.released_at,
    released_by: { id: releasedBy.id, display_name: releasedBy.display_name },
    locale,
    sections,
    result,
    evidence,
  };
}

export function parseMeReleased(raw: unknown, kindFilter?: ReleasedKind): MeReleasedList {
  if (!isRecord(raw) || !Array.isArray(raw.items)) throw new ApiError(502, { detail: 'Invalid released list' });
  let items = raw.items.map(parseReleasedItem).filter((x): x is ReleasedItem => x !== null);
  if (kindFilter) items = items.filter((i) => i.kind === kindFilter);
  return { synthetic: raw.synthetic !== false, items };
}

export function parseSchedulingAppointment(raw: unknown): SchedulingAppointment {
  if (!isRecord(raw) || typeof raw.appointment_id !== 'string') throw new ApiError(502, { detail: 'Invalid appointment' });
  return {
    appointment_id: raw.appointment_id,
    tenant_id: typeof raw.tenant_id === 'string' ? raw.tenant_id : '',
    patient_id: typeof raw.patient_id === 'string' ? raw.patient_id : '',
    practitioner_id: typeof raw.practitioner_id === 'string' ? raw.practitioner_id : '',
    schedule_id: typeof raw.schedule_id === 'string' ? raw.schedule_id : '',
    slot_id: typeof raw.slot_id === 'string' ? raw.slot_id : '',
    status: typeof raw.status === 'string' ? raw.status : '',
    start: typeof raw.start === 'string' ? raw.start : '',
    end: typeof raw.end === 'string' ? raw.end : '',
    timezone: typeof raw.timezone === 'string' ? raw.timezone : 'UTC',
    visit_type: typeof raw.visit_type === 'string' ? raw.visit_type : '',
    modality: typeof raw.modality === 'string' ? raw.modality : '',
    language: typeof raw.language === 'string' ? raw.language : 'en',
    telehealth_visit_id: typeof raw.telehealth_visit_id === 'string' ? raw.telehealth_visit_id : null,
  };
}

export function parseSlotsResponse(raw: unknown): SlotRecord[] {
  if (!isRecord(raw) || !Array.isArray(raw.slots)) return [];
  return raw.slots
    .map((s) => {
      if (!isRecord(s) || typeof s.slot_id !== 'string' || typeof s.start !== 'string' || typeof s.end !== 'string') return null;
      return {
        slot_id: s.slot_id,
        start: s.start,
        end: s.end,
        timezone: typeof s.timezone === 'string' ? s.timezone : 'UTC',
      };
    })
    .filter((x): x is SlotRecord => x !== null);
}

export function parseJoinToken(raw: unknown): JoinTokenResponse {
  if (!isRecord(raw) || typeof raw.token !== 'string' || typeof raw.room_name !== 'string') {
    throw new ApiError(502, { detail: 'Invalid join token' });
  }
  return {
    token: raw.token,
    room_name: raw.room_name,
    expires_at: typeof raw.expires_at === 'number' ? raw.expires_at : 0,
    ttl_seconds: typeof raw.ttl_seconds === 'number' ? raw.ttl_seconds : 600,
    participant_identity: typeof raw.participant_identity === 'string' ? raw.participant_identity : undefined,
    provider: typeof raw.provider === 'string' ? raw.provider : raw.provider === null ? null : undefined,
    media_url: typeof raw.media_url === 'string' ? raw.media_url : raw.media_url === null ? null : undefined,
  };
}