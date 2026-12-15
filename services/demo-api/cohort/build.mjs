// Helpers for building the synthetic cohort. Dates are anchored to "today" when the service starts,
// so the demo always looks current. Random series use a seeded generator, so a given day always
// produces the same data.

const DAY = 86_400_000;

/** Deterministic PRNG (mulberry32). */
export function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeClock(offsetMinutes, now = new Date()) {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const offset = `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
  // Local calendar date for the patient.
  const localNow = new Date(now.getTime() + offsetMinutes * 60_000);
  const y = localNow.getUTCFullYear();
  const m = localNow.getUTCMonth();
  const d = localNow.getUTCDate();
  const dateOf = (daysAgo) => {
    const dt = new Date(Date.UTC(y, m, d) - daysAgo * DAY);
    return dt.toISOString().slice(0, 10);
  };
  return {
    offset,
    /** ISO date (YYYY-MM-DD) n days ago in the patient's local calendar. */
    date: dateOf,
    /** ISO timestamp n days ago at local HH:MM. */
    at: (daysAgo, hhmm = '09:00') => `${dateOf(daysAgo)}T${hhmm}:00${offset}`,
    /** ISO timestamp n days in the future at local HH:MM. */
    ahead: (daysAhead, hhmm = '09:00') => `${dateOf(-daysAhead)}T${hhmm}:00${offset}`,
    monthsAgo: (n) => dateOf(Math.round(n * 30.4)),
  };
}

export const round = (v, dp = 0) => Number(v.toFixed(dp));

/** A series of n daily points ending today: fn(daysAgo, random) → object. Oldest first. */
export function daily(n, seed, fn) {
  const r = rng(seed);
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(fn(i, r));
  return out;
}

export const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Lab row with history; flag computed from the reference range. */
export function lab(clock, { code, name, panel, value, unit, low = null, high = null, drawnDaysAgo, history = [], note }) {
  let flag = 'normal';
  if (high !== null && value > high) flag = 'H';
  if (low !== null && value < low) flag = 'L';
  return {
    code,
    name,
    panel,
    value,
    unit,
    low,
    high,
    flag,
    drawn_at: clock.date(drawnDaysAgo),
    history: history.map(([monthsAgo, v]) => ({ at: clock.monthsAgo(monthsAgo), value: v })).concat([{ at: clock.date(drawnDaysAgo), value }]),
    ...(note ? { note } : {}),
  };
}

let seq = 0;
export function entryId(prefix) {
  seq += 1;
  return `${prefix}-${String(seq).padStart(4, '0')}`;
}
