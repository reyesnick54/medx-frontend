const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Calendar date as written in the ISO string (the patient's local date), e.g. "12 Dec". */
export function shortDate(iso: string, withYear = false): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return iso;
  return withYear ? `${d} ${MONTHS_EN[m - 1]} ${y}` : `${d} ${MONTHS_EN[m - 1]}`;
}

/** Local clock time from an ISO string with offset ("2026-12-15T09:30:00+03:00" → "09:30"). Falls back to UTC for Z strings. */
export function clockTime(iso: string): string {
  const m = /T(\d{2}:\d{2})/.exec(iso);
  if (!m) return '';
  if (iso.endsWith('Z')) {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return m[1] ?? '';
}

/** "2 h ago" style label relative to now. */
export function ago(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - Date.parse(iso));
  const min = Math.round(diff / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

export function refLabel(r: { authors: string; journal: string; year: number }): string {
  const first = r.authors.split(',')[0]?.trim() ?? r.authors;
  return `${first}. ${r.journal}, ${r.year}`;
}
