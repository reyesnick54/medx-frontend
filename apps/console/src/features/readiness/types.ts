export interface ReadinessBucketCounts {
  overdue_screenings: number | null;
  profile_limited: number | null;
  immunization_overdue: number | null;
  dental_overdue: number | null;
}

export interface UnitReadinessAggregate {
  unit_id: string;
  headcount: number;
  k_anonymity_min: number;
  k_anonymity_met: boolean;
  counts: ReadinessBucketCounts;
  suppressed_reason?: string | null;
  draft_notice?: string;
}

export interface CommanderBoardSummary {
  packet_id: string;
  patient_ref: string;
  timeline: { entry_id: string; kind: string; occurred_at: string; summary: string }[];
  exposure_count: number;
  functional_limit_count: number;
  draft_notice?: string;
}

export function parseUnitReadiness(raw: Record<string, unknown>): UnitReadinessAggregate | null {
  if (typeof raw.unit_id !== 'string') return null;
  const countsRaw = (raw.counts as Record<string, unknown>) ?? {};
  const num = (v: unknown): number | null => (typeof v === 'number' ? v : v === null ? null : null);
  return {
    unit_id: raw.unit_id,
    headcount: typeof raw.headcount === 'number' ? raw.headcount : 0,
    k_anonymity_min: typeof raw.k_anonymity_min === 'number' ? raw.k_anonymity_min : 11,
    k_anonymity_met: Boolean(raw.k_anonymity_met),
    counts: {
      overdue_screenings: num(countsRaw.overdue_screenings),
      profile_limited: num(countsRaw.profile_limited),
      immunization_overdue: num(countsRaw.immunization_overdue),
      dental_overdue: num(countsRaw.dental_overdue),
    },
    suppressed_reason: typeof raw.suppressed_reason === 'string' ? raw.suppressed_reason : null,
    draft_notice: typeof raw.draft_notice === 'string' ? raw.draft_notice : undefined,
  };
}

export function parseCommanderSummary(raw: Record<string, unknown>): CommanderBoardSummary | null {
  if (typeof raw.packet_id !== 'string') return null;
  const timeline = Array.isArray(raw.timeline)
    ? raw.timeline
        .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
        .map((e) => ({
          entry_id: String(e.entry_id ?? ''),
          kind: String(e.kind ?? ''),
          occurred_at: String(e.occurred_at ?? ''),
          summary: String(e.summary ?? ''),
        }))
    : [];
  return {
    packet_id: raw.packet_id,
    patient_ref: typeof raw.patient_ref === 'string' ? raw.patient_ref : '—',
    timeline,
    exposure_count: typeof raw.exposure_count === 'number' ? raw.exposure_count : 0,
    functional_limit_count: typeof raw.functional_limit_count === 'number' ? raw.functional_limit_count : 0,
    draft_notice: typeof raw.draft_notice === 'string' ? raw.draft_notice : undefined,
  };
}

export const DEMO_UNIT_IDS = ['unit-bravo', 'unit-charlie'] as const;
export const DEMO_PACKET_ID = 'board-syn-alpha';