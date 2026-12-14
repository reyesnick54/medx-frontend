export type DeliveryStatus = 'pending_delivery' | 'delivered' | 'stale_needs_review' | 'cancelled';

export interface CareMessageCard {
  message_id: string;
  episode_id: string;
  episode_phase: string;
  episode_phase_label: string;
  delivery_status: DeliveryStatus;
  template_status: string;
  language_shown: string;
  text_shown: string;
  used_fallback: boolean;
  delivered_at: string | null;
  layout_direction: 'ltr' | 'rtl';
}

export interface MessageInbox {
  patient_id: string;
  language_preference: string;
  layout_direction: 'ltr' | 'rtl';
  care_messages: CareMessageCard[];
  information_requests: InformationRequestBundle[];
  episode_phase: string;
}

export interface InformationRequestRow {
  request_id: string;
  obligation_id: string;
  patient_visible_wording: string;
  preferred_locale: string;
  permitted_response_type: string;
  due_at: string;
  status: string;
  patient_phase: string;
  can_respond: boolean;
}

export interface PatientResponseRow {
  response_id: string;
  request_id: string;
  response_revision: number;
  body: string;
  language: string;
  status: string;
  submitted_at: string;
}

export interface InformationRequestBundle {
  request: InformationRequestRow;
  responses: PatientResponseRow[];
}

export interface DeliveryHistory {
  message_id: string;
  deliveries: {
    delivery_id: string;
    delivered_at: string;
    language_shown: string;
    text_shown: string;
    used_fallback: boolean;
  }[];
}

export interface ContributionRow {
  contribution_id: string;
  contribution_type: string;
  occurred_at: string;
  status?: string;
  symptom_diary?: { symptom_label: string; severity: number; notes: string };
}

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object';
}

function parseCareMessage(v: unknown): CareMessageCard | null {
  if (!isObj(v) || typeof v.message_id !== 'string') return null;
  const status = String(v.delivery_status ?? '');
  if (!['pending_delivery', 'delivered', 'stale_needs_review', 'cancelled'].includes(status)) return null;
  if (status !== 'delivered') return null;
  return {
    message_id: v.message_id,
    episode_id: String(v.episode_id ?? ''),
    episode_phase: String(v.episode_phase ?? ''),
    episode_phase_label: String(v.episode_phase_label ?? v.episode_phase ?? ''),
    delivery_status: status as DeliveryStatus,
    template_status: String(v.template_status ?? 'approved'),
    language_shown: String(v.language_shown ?? 'en'),
    text_shown: String(v.text_shown ?? ''),
    used_fallback: Boolean(v.used_fallback),
    delivered_at: typeof v.delivered_at === 'string' ? v.delivered_at : null,
    layout_direction: v.layout_direction === 'rtl' ? 'rtl' : 'ltr',
  };
}

function parseRequest(v: unknown): InformationRequestRow | null {
  if (!isObj(v) || typeof v.request_id !== 'string') return null;
  return {
    request_id: v.request_id,
    obligation_id: String(v.obligation_id ?? ''),
    patient_visible_wording: String(v.patient_visible_wording ?? ''),
    preferred_locale: String(v.preferred_locale ?? 'en'),
    permitted_response_type: String(v.permitted_response_type ?? 'text'),
    due_at: String(v.due_at ?? ''),
    status: String(v.status ?? ''),
    patient_phase: String(v.patient_phase ?? ''),
    can_respond: Boolean(v.can_respond),
  };
}

function parseResponse(v: unknown): PatientResponseRow | null {
  if (!isObj(v) || typeof v.response_id !== 'string') return null;
  return {
    response_id: v.response_id,
    request_id: String(v.request_id ?? ''),
    response_revision: Number(v.response_revision ?? 1),
    body: String(v.body ?? ''),
    language: String(v.language ?? 'en'),
    status: String(v.status ?? ''),
    submitted_at: String(v.submitted_at ?? ''),
  };
}

export function parseMessageInbox(raw: unknown): MessageInbox {
  if (!isObj(raw)) throw new Error('Invalid inbox');
  const care = Array.isArray(raw.care_messages)
    ? raw.care_messages.map(parseCareMessage).filter((m): m is CareMessageCard => m !== null)
    : [];
  const information_requests = Array.isArray(raw.information_requests)
    ? raw.information_requests
        .map((item) => {
          if (!isObj(item)) return null;
          const req = parseRequest(item.request);
          if (!req) return null;
          const responses = Array.isArray(item.responses)
            ? item.responses.map(parseResponse).filter((r): r is PatientResponseRow => r !== null)
            : [];
          return { request: req, responses };
        })
        .filter((b): b is InformationRequestBundle => b !== null)
    : [];
  return {
    patient_id: String(raw.patient_id ?? ''),
    language_preference: String(raw.language_preference ?? 'en'),
    layout_direction: raw.layout_direction === 'rtl' ? 'rtl' : 'ltr',
    care_messages: care,
    information_requests,
    episode_phase: String(raw.episode_phase ?? ''),
  };
}

export function parseFollowUpHome(raw: unknown): { information_requests: InformationRequestBundle[] } {
  if (!isObj(raw)) throw new Error('Invalid follow-up home');
  const information_requests = Array.isArray(raw.information_requests)
    ? raw.information_requests
        .map((item) => {
          if (!isObj(item)) return null;
          const req = parseRequest(item.request);
          if (!req) return null;
          const responses = Array.isArray(item.responses)
            ? item.responses.map(parseResponse).filter((r): r is PatientResponseRow => r !== null)
            : [];
          return { request: req, responses };
        })
        .filter((b): b is InformationRequestBundle => b !== null)
    : [];
  return { information_requests };
}

export function parseDeliveryHistory(raw: unknown): DeliveryHistory {
  if (!isObj(raw) || typeof raw.message_id !== 'string') throw new Error('Invalid delivery history');
  const deliveries = Array.isArray(raw.deliveries)
    ? raw.deliveries
        .map((d) => {
          if (!isObj(d)) return null;
          return {
            delivery_id: String(d.delivery_id ?? ''),
            delivered_at: String(d.delivered_at ?? ''),
            language_shown: String(d.language_shown ?? ''),
            text_shown: String(d.text_shown ?? ''),
            used_fallback: Boolean(d.used_fallback),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    : [];
  return { message_id: raw.message_id, deliveries };
}

export function parseContributions(raw: unknown): ContributionRow[] {
  if (!Array.isArray(raw)) return [];
  const out: ContributionRow[] = [];
  for (const row of raw) {
    if (!isObj(row) || typeof row.contribution_id !== 'string') continue;
    const diary = isObj(row.symptom_diary)
      ? {
          symptom_label: String(row.symptom_diary.symptom_label ?? ''),
          severity: Number(row.symptom_diary.severity ?? 0),
          notes: String(row.symptom_diary.notes ?? ''),
        }
      : undefined;
    out.push({
      contribution_id: row.contribution_id,
      contribution_type: String(row.contribution_type ?? ''),
      occurred_at: String(row.occurred_at ?? ''),
      status: typeof row.status === 'string' ? row.status : undefined,
      symptom_diary: diary,
    });
  }
  return out;
}