/** Maps a due timestamp to badge tone and whether the item reads as overdue. */
export function dueDateTone(
  dueAtIso: string,
  nowMs: number = Date.now(),
): 'normal' | 'warning' | 'critical' {
  const due = Date.parse(dueAtIso);
  if (Number.isNaN(due) || due >= nowMs) return 'normal';
  const daysLate = (nowMs - due) / 86_400_000;
  return daysLate > 7 ? 'critical' : 'warning';
}

export function isDueOverdue(dueAtIso: string, nowMs: number = Date.now()): boolean {
  const due = Date.parse(dueAtIso);
  return !Number.isNaN(due) && due < nowMs;
}