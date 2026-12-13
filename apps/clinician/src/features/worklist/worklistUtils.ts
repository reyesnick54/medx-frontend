import type { Tone } from '@medx/ui';
import type { Worklist, WorklistFlag, WorklistItem, WorklistItemStatus } from './worklistSource';

export type WorklistFilter = 'all' | 'clinic' | 'telehealth' | 'flagged';

export function flagSeverityToTone(flag: WorklistFlag): Tone {
  if (flag.kind === 'precision') return 'brand';
  if (flag.severity === 'critical') return 'critical';
  if (flag.severity === 'warning') return 'warning';
  return 'info';
}

export function isFlaggedItem(item: WorklistItem): boolean {
  return item.flags.some((f) => f.severity === 'critical' || f.severity === 'warning');
}

export function filterWorklistItems(items: WorklistItem[], filter: WorklistFilter): WorklistItem[] {
  if (filter === 'all') return items;
  if (filter === 'flagged') return items.filter(isFlaggedItem);
  if (filter === 'clinic') return items.filter((i) => i.channel === 'clinic');
  return items.filter((i) => i.channel === 'telehealth');
}

export function filterTabCount(items: WorklistItem[], filter: WorklistFilter): number {
  if (filter === 'all') return items.length;
  return filterWorklistItems(items, filter).length;
}

export function statusToTone(status: WorklistItemStatus): Tone {
  switch (status) {
    case 'checked_in':
      return 'normal';
    case 'in_room':
    case 'telehealth_waiting':
      return 'info';
    case 'completed':
      return 'normal';
    case 'cancelled':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export function patientInitials(displayName: string): string {
  const parts = displayName.replace(/^Dr\.\s*/i, '').trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1]![0] : parts[0]?.[1] ?? '';
  return (first + last).toUpperCase();
}

export function clinicianGreetingName(displayName: string): string {
  const stripped = displayName.replace(/^Dr\.\s*/i, '').trim();
  const last = stripped.split(/\s+/).pop() ?? stripped;
  return `Dr. ${last}`;
}

export function formatWorklistTime(isoStart: string, locale: string): string {
  const d = new Date(isoStart);
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(d);
}

export function formatOverlineDate(date: string, locale: string): string {
  const d = new Date(`${date}T12:00:00`);
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

export function nextTelehealthItem(worklist: Worklist): WorklistItem | undefined {
  const now = Date.now();
  const tele = worklist.items
    .filter((i) => i.channel === 'telehealth' && i.status !== 'completed' && i.status !== 'cancelled')
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  return tele.find((i) => new Date(i.start).getTime() >= now) ?? tele[0];
}

export function criticalResultRows(worklist: Worklist): { patientName: string; label: string; patientId: string }[] {
  const rows: { patientName: string; label: string; patientId: string }[] = [];
  for (const item of worklist.items) {
    for (const flag of item.flags) {
      if (flag.kind === 'critical_result') {
        rows.push({ patientName: item.patient.display_name, label: flag.label, patientId: item.patient.id });
      }
    }
  }
  return rows;
}