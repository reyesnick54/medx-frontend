import type { AuditEvent } from './guards';

/** RFC-style CSV escaping for audit export rows shown on screen. */
export function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function auditEventsToCsv(events: AuditEvent[]): string {
  const headers = ['seq', 'recorded_at', 'domain', 'event', 'actor_id', 'patient_ref', 'summary', 'entry_hash', 'prev_hash'];
  const lines = [headers.join(',')];
  for (const e of events) {
    lines.push(
      [
        String(e.seq),
        e.recorded_at,
        e.domain,
        e.event,
        e.actor_id,
        e.patient_ref ?? '',
        e.summary,
        e.entry_hash,
        e.prev_hash,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return lines.join('\n');
}