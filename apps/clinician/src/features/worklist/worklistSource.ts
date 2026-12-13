import { useQuery } from '@tanstack/react-query';
import { ApiError, unwrap, useApp } from '@medx/app-kit';
import worklistFixture from './__fixtures__/worklist.json';

/** MX-53 scheduling worklist contract (narrow). */
export type WorklistChannel = 'clinic' | 'telehealth';
export type WorklistItemStatus =
  | 'scheduled'
  | 'checked_in'
  | 'in_room'
  | 'telehealth_waiting'
  | 'completed'
  | 'cancelled';

export type WorklistFlagKind =
  | 'critical_result'
  | 'abnormal_result'
  | 'interaction'
  | 'draft_ready'
  | 'pregnancy'
  | 'precision';

export interface WorklistFlag {
  kind: WorklistFlagKind;
  label: string;
  severity: 'critical' | 'warning' | 'info';
}

export interface WorklistPatient {
  id: string;
  display_name: string;
  age: number;
  sex: string;
  mrn: string;
}

export interface WorklistItem {
  appointment_id: string;
  start: string;
  patient: WorklistPatient;
  reason: string;
  channel: WorklistChannel;
  status: WorklistItemStatus;
  flags: WorklistFlag[];
}

export interface Worklist {
  date: string;
  clinician: { id: string; display_name: string; specialty: string };
  synthetic: boolean;
  items: WorklistItem[];
  counts: { total: number; telehealth: number; drafts_pending: number; critical_results: number };
}

const FLAG_KINDS: WorklistFlagKind[] = [
  'critical_result',
  'abnormal_result',
  'interaction',
  'draft_ready',
  'pregnancy',
  'precision',
];
const STATUSES: WorklistItemStatus[] = [
  'scheduled',
  'checked_in',
  'in_room',
  'telehealth_waiting',
  'completed',
  'cancelled',
];
const CHANNELS: WorklistChannel[] = ['clinic', 'telehealth'];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseWorklistFlag(raw: unknown): WorklistFlag | null {
  if (!isRecord(raw)) return null;
  const kind = raw.kind;
  const label = raw.label;
  const severity = raw.severity;
  if (typeof label !== 'string' || typeof severity !== 'string') return null;
  if (!FLAG_KINDS.includes(kind as WorklistFlagKind)) return null;
  if (severity !== 'critical' && severity !== 'warning' && severity !== 'info') return null;
  return { kind: kind as WorklistFlagKind, label, severity };
}

function parseWorklistItem(raw: unknown): WorklistItem | null {
  if (!isRecord(raw)) return null;
  const appointment_id = raw.appointment_id;
  const start = raw.start;
  const reason = raw.reason;
  const channel = raw.channel;
  const status = raw.status;
  const patientRaw = raw.patient;
  const flagsRaw = raw.flags;
  if (typeof appointment_id !== 'string' || typeof start !== 'string' || typeof reason !== 'string') return null;
  if (!CHANNELS.includes(channel as WorklistChannel) || !STATUSES.includes(status as WorklistItemStatus)) return null;
  if (!isRecord(patientRaw)) return null;
  const p = patientRaw;
  if (
    typeof p.id !== 'string' ||
    typeof p.display_name !== 'string' ||
    typeof p.age !== 'number' ||
    typeof p.sex !== 'string' ||
    typeof p.mrn !== 'string'
  ) {
    return null;
  }
  if (!Array.isArray(flagsRaw)) return null;
  const flags = flagsRaw.map(parseWorklistFlag).filter((f): f is WorklistFlag => f !== null);
  return {
    appointment_id,
    start,
    patient: { id: p.id, display_name: p.display_name, age: p.age, sex: p.sex, mrn: p.mrn },
    reason,
    channel: channel as WorklistChannel,
    status: status as WorklistItemStatus,
    flags,
  };
}

export function parseWorklist(raw: unknown): Worklist {
  if (!isRecord(raw)) throw new ApiError(502, { detail: 'Invalid worklist payload' });
  const date = raw.date;
  const clinicianRaw = raw.clinician;
  const synthetic = raw.synthetic;
  const itemsRaw = raw.items;
  const countsRaw = raw.counts;
  if (typeof date !== 'string' || typeof synthetic !== 'boolean' || !Array.isArray(itemsRaw) || !isRecord(countsRaw)) {
    throw new ApiError(502, { detail: 'Invalid worklist payload' });
  }
  if (!isRecord(clinicianRaw)) throw new ApiError(502, { detail: 'Invalid worklist clinician' });
  const c = clinicianRaw;
  if (typeof c.id !== 'string' || typeof c.display_name !== 'string' || typeof c.specialty !== 'string') {
    throw new ApiError(502, { detail: 'Invalid worklist clinician' });
  }
  const counts = countsRaw;
  const countFields = ['total', 'telehealth', 'drafts_pending', 'critical_results'] as const;
  for (const key of countFields) {
    if (typeof counts[key] !== 'number') throw new ApiError(502, { detail: 'Invalid worklist counts' });
  }
  const items = itemsRaw.map(parseWorklistItem).filter((i): i is WorklistItem => i !== null);
  return {
    date,
    clinician: { id: c.id, display_name: c.display_name, specialty: c.specialty },
    synthetic,
    items,
    counts: {
      total: counts.total as number,
      telehealth: counts.telehealth as number,
      drafts_pending: counts.drafts_pending as number,
      critical_results: counts.critical_results as number,
    },
  };
}

/** Returns true once GET /api/medx/scheduling/worklist is in the committed OpenAPI spec. */
export function worklistEndpointInOpenApi(): boolean {
  return false;
}

// TODO(MX-53): switch useWorklist to call fetchWorklist(api, date) when worklistEndpointInOpenApi() is true.
export async function fetchWorklist(
  api: ReturnType<typeof useApp>['api'],
  date: string,
  clinicianId?: string,
): Promise<Worklist> {
  const query: Record<string, string> = { date };
  if (clinicianId) query.clinician_id = clinicianId;
  // @ts-expect-error — GET /api/medx/scheduling/worklist ships in MX-53; regenerate api types then remove.
  const raw = await unwrap(api.GET('/api/medx/scheduling/worklist', { params: { query } }));
  return parseWorklist(raw);
}

function todayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export interface WorklistQueryData {
  worklist: Worklist;
  /** True while the MX-53 fixture is used instead of the live endpoint. */
  demoSchedule: boolean;
}

export function useWorklist(date: string = todayIsoDate()) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['worklist', date],
    queryFn: async (): Promise<WorklistQueryData> => {
      if (worklistEndpointInOpenApi()) {
        const worklist = await fetchWorklist(api, date);
        return { worklist, demoSchedule: false };
      }
      const worklist = parseWorklist(worklistFixture);
      if (date && worklist.date !== date) {
        return { worklist: { ...worklist, date }, demoSchedule: true };
      }
      return { worklist, demoSchedule: true };
    },
  });
}