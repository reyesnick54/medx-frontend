/** Join opens ten minutes before start and stays open until the scheduled end. */
export function canJoinAt(now: Date, startIso: string, endIso: string): boolean {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
  const opens = start.getTime() - 10 * 60 * 1000;
  const t = now.getTime();
  return t >= opens && t <= end.getTime();
}

export type AppointmentSortable = { start: string };

export function sortAppointments<T extends AppointmentSortable>(items: T[], direction: 'asc' | 'desc'): T[] {
  const mul = direction === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => mul * (new Date(a.start).getTime() - new Date(b.start).getTime()));
}