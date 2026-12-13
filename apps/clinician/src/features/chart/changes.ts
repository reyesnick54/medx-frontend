export interface ChangeImpact {
  impact_id?: string;
  finding_summary?: string | null;
  reason_code?: string;
  comparison_kind?: string;
  before_passage?: string | null;
  after_passage?: string | null;
  restricted?: boolean;
}

export interface ChangeGroup {
  event_seq: number;
  event_id?: string;
  committed_at?: string;
  source_id?: string;
  impacts?: ChangeImpact[];
  impact_count_visible?: number;
}

export interface PatientChangesPayload {
  patient_id: string;
  groups?: ChangeGroup[];
  read_checkpoint?: { event_seq?: number } | null;
  unread_event_count?: number | null;
}

/** Newest event_seq first; drop restricted-only groups with no visible impacts. */
export function sortChangeGroups(groups: ChangeGroup[]): ChangeGroup[] {
  const copy = [...groups];
  copy.sort((a, b) => b.event_seq - a.event_seq);
  return copy.map((g) => ({
    ...g,
    impacts: (g.impacts ?? []).filter((imp) => !imp.restricted),
  }));
}

export function latestEventSeq(groups: ChangeGroup[]): number {
  if (!groups.length) return 0;
  return Math.max(...groups.map((g) => g.event_seq));
}