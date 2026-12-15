// The synthetic MEDX demo cohort: four fictional patients and one fictional clinician.
import { makeClock } from './build.mjs';
import { buildEleni } from './eleni.mjs';
import { buildNoura } from './noura.mjs';
import { buildRobert } from './robert.mjs';
import { buildTariq } from './tariq.mjs';

export const CLINICIAN = Object.freeze({
  id: 'clin-adel-mansour',
  display_name: 'Dr. Adel Mansour',
  short_name: 'Dr. Mansour',
  initials: 'AM',
  specialty: 'Internal Medicine · Precision Health',
  clinic: 'MEDX Precision Clinic, Riyadh (synthetic)',
  timezone: 'Asia/Riyadh',
});

/** The patient the patient app signs in as in the demo. */
export const PATIENT_APP_PATIENT_ID = 'p-tariq';

const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 };

/** Weighted route score from its dimensions (0–100). */
export function scoreRoute(route) {
  const total = route.dimensions.reduce((s, d) => s + d.weight, 0) || 1;
  return Math.round(route.dimensions.reduce((s, d) => s + d.weight * d.score, 0) / total);
}

const STATUS_ORDER = { recommended: 0, consider: 1, hold: 2, avoid: 3 };

export function buildCohort(now = new Date()) {
  const patients = [buildTariq(now), buildEleni(now), buildRobert(now), buildNoura(now)];
  const nowMs = now.getTime();
  for (const p of patients) {
    // Nothing is logged in the future: drop today's entries that have not happened yet.
    p.reported = p.reported.filter((e) => Date.parse(e.at) <= nowMs);
    p.timeline = p.timeline.filter((e) => Date.parse(e.at) <= nowMs);
    for (const r of p.precision.routes) r.score = scoreRoute(r);
    // Rank: actionable routes first; within them, urgent safety actions before routine ones, then score.
    p.precision.routes.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || Number(Boolean(b.urgent)) - Number(Boolean(a.urgent)) || b.score - a.score);
    p.precision.routes.forEach((r, i) => {
      r.rank = i + 1;
    });
    // Which routes each data source feeds.
    for (const src of p.data_sources) {
      src.feeds_routes = p.precision.routes.filter((r) => r.why_patient.some((w) => w.source === src.id)).map((r) => ({ id: r.id, rank: r.rank, name: r.name }));
    }
    p.worklist.flags.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  }
  const clinicClock = makeClock(180, now);
  return { patients, byId: new Map(patients.map((p) => [p.id, p])), clinicClock, builtAt: now.toISOString() };
}

/** Short row for lists and switchers. */
export function patientSummary(p) {
  return {
    id: p.id,
    mrn: p.mrn,
    display_name: p.display_name,
    given_name: p.given_name,
    initials: p.initials,
    age: p.age,
    sex: p.sex,
    city: p.city,
    occupation: p.occupation,
    headline: p.headline,
    tags: p.tags,
    risk: p.risk,
    conditions: p.conditions.filter((c) => c.status !== 'resolved').map((c) => c.name),
    next_appointment: p.appointments.find((a) => a.status !== 'completed') ?? null,
    flags: p.worklist.flags,
    top_route: p.precision.routes[0] ? { id: p.precision.routes[0].id, name: p.precision.routes[0].name, score: p.precision.routes[0].score, status: p.precision.routes[0].status } : null,
    data_coverage: Math.round(p.data_sources.reduce((s, d) => s + d.completeness, 0) / p.data_sources.length),
  };
}
