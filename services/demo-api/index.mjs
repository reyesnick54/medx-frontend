// MEDX synthetic demo data service.
//
// Serves the fictional demo cohort to the web apps behind the access gate:
//   /api/demo/v1/*                     cohort, patient records, user-reported data, precision engine,
//                                      interaction checker, Cindy, and the patient app's own log
//   /api/medx/me, /me/*, reminders, timeline, scheduling worklist
//                                      answered from the cohort so every screen shows the same people
// Patient-app submissions are kept in memory and reset when the service restarts.
// Everything here is synthetic. Nothing is sent anywhere else.

import { CLINICIAN, PATIENT_APP_PATIENT_ID, buildCohort, patientSummary } from './cohort/index.mjs';
import { agentCatalog, checkInteractions } from './interactions.mjs';
import { references, resolveReferences } from './references.mjs';
import { askCindy, suggestionsFor } from './cindy.mjs';

export const REPORT_CATEGORIES = ['food', 'sleep', 'fitness', 'wellness', 'lifestyle', 'work', 'symptom', 'vitals'];
const MAX_SUBMISSIONS_PER_PATIENT = 300;
const MAX_BODY = 8 * 1024;

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const r1 = (v) => (v === null ? null : Math.round(v * 10) / 10);

class HttpError extends Error {
  constructor(status, detail) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new HttpError(413, 'request_too_large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new HttpError(400, 'invalid_json'));
      }
    });
    req.on('error', reject);
  });
}

/** Validate a patient-app log entry. Returns a clean entry or throws 422. */
export function validateSubmission(body) {
  if (!body || typeof body !== 'object') throw new HttpError(422, 'invalid_body');
  const category = String(body.category ?? '');
  if (!REPORT_CATEGORIES.includes(category)) throw new HttpError(422, 'invalid_category');
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title || title.length > 120) throw new HttpError(422, 'invalid_title');
  const detail = typeof body.detail === 'string' ? body.detail.trim().slice(0, 500) : '';
  const values = {};
  if (body.values && typeof body.values === 'object' && !Array.isArray(body.values)) {
    for (const [k, v] of Object.entries(body.values).slice(0, 12)) {
      if (!/^[a-z_]{1,32}$/.test(k)) continue;
      if (typeof v === 'number' && Number.isFinite(v)) values[k] = v;
      else if (typeof v === 'string') values[k] = v.slice(0, 80);
      else if (typeof v === 'boolean') values[k] = v;
    }
  }
  return { category, title, detail, values };
}

function reportedSummary(p, entries) {
  const byCat = (c) => entries.filter((e) => e.category === c);
  const foodDays = new Map();
  for (const e of byCat('food')) {
    const day = e.at.slice(0, 10);
    foodDays.set(day, (foodDays.get(day) ?? 0) + (Number(e.values?.kcal) || 0));
  }
  const days = new Set(entries.map((e) => e.at.slice(0, 10)));
  return {
    window_days: 14,
    days_logged: Math.min(days.size, 14),
    total_entries: entries.length,
    live_entries: entries.filter((e) => e.submitted).length,
    by_category: Object.fromEntries(REPORT_CATEGORIES.map((c) => [c, byCat(c).length])),
    sleep: { avg_hours: r1(avg(p.sleep.series.map((s) => s.hours))), quality_avg: p.sleep.quality_avg, series: p.sleep.series },
    fitness: { steps_avg: p.fitness.steps_avg, active_minutes_week: p.fitness.active_minutes_week, series: p.fitness.series },
    wellness: { mood_avg: p.wellness.mood_avg, stress_avg: p.wellness.stress_avg, energy_avg: p.wellness.energy_avg, series: p.wellness.series },
    nutrition: { kcal_avg: foodDays.size ? Math.round(avg([...foodDays.values()])) : p.nutrition.kcal_avg, caffeine_mg: p.nutrition.caffeine_mg, added_sugar_g: p.nutrition.added_sugar_g, sodium_mg: p.nutrition.sodium_mg },
    sources: [...new Set(entries.map((e) => e.source))],
  };
}

export function createDemoApi({ now = () => new Date() } = {}) {
  let cohort = buildCohort(now());
  const submissions = new Map(); // patientId -> entries (newest first)

  const current = () => {
    // Rebuild at the start of each clinic day so dates stay current.
    const today = now().toISOString().slice(0, 10);
    if (cohort.builtAt.slice(0, 10) !== today) cohort = buildCohort(now());
    return cohort;
  };
  const patient = (id) => {
    const p = current().byId.get(id);
    if (!p) throw new HttpError(404, 'unknown_patient');
    return p;
  };
  // Sort by instant, not string: live entries are UTC, generated ones carry the patient's offset.
  const entriesFor = (p) => [...(submissions.get(p.id) ?? []), ...p.reported].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const withLive = (p) => ({ ...p, reported: entriesFor(p) });

  const addSubmission = (p, clean, source = 'MEDX app (live)') => {
    const list = submissions.get(p.id) ?? [];
    const entry = { id: `live-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, at: now().toISOString(), ...clean, source, submitted: true };
    list.unshift(entry);
    submissions.set(p.id, list.slice(0, MAX_SUBMISSIONS_PER_PATIENT));
    return entry;
  };

  // ---------- route table ----------
  /** @type {[string, RegExp, (m: RegExpMatchArray, ctx: any) => any][]} */
  const routes = [
    ['GET', /^\/api\/demo\/v1\/cohort$/, () => {
      const c = current();
      return { clinician: CLINICIAN, date: c.clinicClock.date(0), patients: c.patients.map((p) => ({ ...patientSummary(p), reported_live: (submissions.get(p.id) ?? []).length })), patient_app_patient_id: PATIENT_APP_PATIENT_ID, synthetic: true };
    }],
    ['GET', /^\/api\/demo\/v1\/patients\/([\w-]+)$/, (m) => ({ patient: withLive(patient(m[1])), clinician: CLINICIAN, synthetic: true })],
    ['GET', /^\/api\/demo\/v1\/patients\/([\w-]+)\/reported$/, (m, { url }) => {
      const p = patient(m[1]);
      const all = entriesFor(p);
      const cat = url.searchParams.get('category');
      const entries = cat && REPORT_CATEGORIES.includes(cat) ? all.filter((e) => e.category === cat) : all;
      return { patient_id: p.id, entries, summary: reportedSummary(p, all), synthetic: true };
    }],
    ['GET', /^\/api\/demo\/v1\/patients\/([\w-]+)\/precision$/, (m) => {
      const p = patient(m[1]);
      const routesOut = p.precision.routes.map((r) => ({ ...r, references: resolveReferences(r.refs) }));
      const coverage = Math.round(p.data_sources.reduce((s, d) => s + d.completeness, 0) / p.data_sources.length);
      return {
        patient: patientSummary(p),
        precision: { ...p.precision, routes: routesOut },
        synthesis: { coverage, sources: p.data_sources, generated_at: now().toISOString() },
        interactions: checkInteractions(p),
        synthetic: true,
        disclaimer: 'Synthetic patients. Rankings and references illustrate the engine; verify before clinical use.',
      };
    }],
    ['GET', /^\/api\/demo\/v1\/interactions\/agents$/, () => ({ agents: agentCatalog, synthetic: true })],
    ['POST', /^\/api\/demo\/v1\/interactions\/check$/, async (_m, { req }) => {
      const body = await readJson(req);
      const p = patient(String(body.patient_id ?? ''));
      const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 20) : []);
      return checkInteractions(p, { add: list(body.add), exclude: list(body.exclude) });
    }],
    ['GET', /^\/api\/demo\/v1\/references$/, () => ({ references: Object.values(references) })],
    ['POST', /^\/api\/demo\/v1\/cindy\/ask$/, async (_m, { req }) => {
      const body = await readJson(req);
      const pid = typeof body.patient_id === 'string' && current().byId.has(body.patient_id) ? body.patient_id : null;
      const c = current();
      const view = { ...c, patients: c.patients.map(withLive), byId: new Map(c.patients.map((p) => [p.id, withLive(p)])) };
      return { reply: askCindy(view, { message: String(body.message ?? ''), patient_id: pid }), synthetic: true };
    }],
    ['GET', /^\/api\/demo\/v1\/cindy\/suggestions$/, (_m, { url }) => {
      const pid = url.searchParams.get('patient_id');
      return { suggestions: suggestionsFor(pid ? current().byId.get(pid) ?? null : null) };
    }],
    // Patient app (the signed-in demo patient)
    ['GET', /^\/api\/demo\/v1\/me$/, () => {
      const p = patient(PATIENT_APP_PATIENT_ID);
      return { patient: patientSummary(p), clinician: CLINICIAN, synthetic: true };
    }],
    ['GET', /^\/api\/demo\/v1\/me\/reported$/, () => {
      const p = patient(PATIENT_APP_PATIENT_ID);
      const all = entriesFor(p);
      return { patient_id: p.id, entries: all.slice(0, 40), summary: reportedSummary(p, all), synthetic: true };
    }],
    ['POST', /^\/api\/demo\/v1\/me\/reported$/, async (_m, { req }) => {
      const p = patient(PATIENT_APP_PATIENT_ID);
      const entry = addSubmission(p, validateSubmission(await readJson(req)));
      return { entry, shared_with: CLINICIAN.display_name, synthetic: true };
    }],
    // Overrides of S3M-Core endpoints for the demo cohort
    ['GET', /^\/api\/medx\/me$/, () => {
      const p = patient(PATIENT_APP_PATIENT_ID);
      return { patient: { id: p.id, display_name: p.display_name, given_name: p.given_name, birth_date: p.birth_date, sex: p.sex, mrn: p.mrn }, care_team: p.care_team, synthetic: true, profile: 'synthetic_demo' };
    }],
    ['GET', /^\/api\/medx\/me\/appointments$/, (_m, { url }) => {
      const p = patient(PATIENT_APP_PATIENT_ID);
      const when = url.searchParams.get('when') ?? 'upcoming';
      const startOfToday = `${current().clinicClock.date(0)}T00:00:00`;
      const items = p.appointments
        .filter((a) => (when === 'past' ? a.status === 'completed' || a.start < startOfToday : a.status !== 'completed' && a.start >= startOfToday))
        .map((a) => {
          const end = new Date(new Date(a.start).getTime() + 30 * 60_000).toISOString();
          const clin = { id: CLINICIAN.id, display_name: CLINICIAN.display_name, specialty: CLINICIAN.specialty };
          return { appointment_id: a.id, start: a.start, end, clinician: clin, practitioner: clin, channel: a.channel, status: a.status === 'scheduled' ? 'booked' : a.status, visit_id: null, location: a.channel === 'clinic' ? CLINICIAN.clinic : null, can_cancel: a.status === 'scheduled', can_join: false };
        });
      return { items, synthetic: true };
    }],
    ['GET', /^\/api\/medx\/me\/released$/, () => {
      const p = patient(PATIENT_APP_PATIENT_ID);
      return {
        items: p.released.map((r) => ({ id: r.item_id, item_id: r.item_id, kind: r.kind === 'health_report' ? 'result' : r.kind, title: r.label, label: r.label, summary: r.summary, released_at: r.released_at, released_by: { id: CLINICIAN.id, display_name: CLINICIAN.display_name }, locale: 'en', sections: [{ heading: '', body: r.summary }] })),
        synthetic: true,
      };
    }],
    ['GET', /^\/api\/medx\/me\/medications$/, () => {
      const p = patient(PATIENT_APP_PATIENT_ID);
      return {
        last_reconciled_at: p.data_sources.find((d) => d.id === 'medications')?.updated ?? null,
        items: [
          ...p.medications.map((m) => ({ name: m.name, dose: m.dose, route: m.route, frequency: m.frequency, instructions: m.indication, since: m.started, codes: [] })),
          ...p.supplements.map((s) => ({ name: s.name, dose: s.dose, route: 'Oral', frequency: s.frequency, instructions: `You reported: ${s.reason}`, since: s.since ?? null, codes: [] })),
        ],
        synthetic: true,
      };
    }],
    ['GET', /^\/api\/medx\/reminders\/in-app\/([\w-]+)$/, (m) => {
      const p = patient(m[1]);
      return { patient_id: p.id, deliveries: p.reminders };
    }],
    ['GET', /^\/api\/medx\/patient-inputs\/timeline\/([\w-]+)$/, (m) => {
      const p = patient(m[1]);
      const vitals = entriesFor(p).filter((e) => e.category === 'vitals');
      const label = (e) => {
        const v = e.values ?? {};
        if (v.systolic) return `vital_signs: blood_pressure ${v.systolic}/${v.diastolic} mmHg`;
        if (v.glucose) return `vital_signs: glucose ${v.glucose} mg/dL`;
        if (v.weight_kg) return `vital_signs: weight ${v.weight_kg} kg`;
        if (v.inr) return `vital_signs: INR ${v.inr}`;
        return e.title;
      };
      const events = vitals.map((e) => ({ occurred_at: e.at, type: 'patient_input_lifestyle', label: label(e) }));
      events.push({ occurred_at: p.vitals.measured_at, type: 'patient_input_lifestyle', label: `vital_signs: weight ${p.vitals.weight_kg} kg` });
      return { patient_id: p.id, events, synthetic: true };
    }],
    ['POST', /^\/api\/medx\/patient-inputs\/lifestyle$/, async (_m, { req }) => {
      const body = await readJson(req);
      const p = patient(typeof body.patient_id === 'string' && current().byId.has(body.patient_id) ? body.patient_id : PATIENT_APP_PATIENT_ID);
      const pl = body.payload ?? {};
      let clean;
      if (pl.kind === 'blood_pressure') clean = { category: 'vitals', title: `Home BP ${pl.systolic}/${pl.diastolic} mmHg`, detail: 'Logged in the MEDX app', values: { systolic: Number(pl.systolic), diastolic: Number(pl.diastolic) } };
      else if (pl.kind === 'blood_glucose') clean = { category: 'vitals', title: `Glucose ${pl.value} mg/dL`, detail: 'Logged in the MEDX app', values: { glucose: Number(pl.value) } };
      else if (pl.kind === 'body_weight') clean = { category: 'vitals', title: `Weight ${pl.value_kg} kg`, detail: 'Logged in the MEDX app', values: { weight_kg: Number(pl.value_kg) } };
      else throw new HttpError(422, 'unsupported_payload');
      const entry = addSubmission(p, validateSubmission(clean));
      return { status: 'accepted', input_id: entry.id, patient_id: p.id, synthetic: true };
    }],
    ['GET', /^\/api\/medx\/scheduling\/worklist$/, () => {
      const c = current();
      const items = [...c.patients]
        .sort((a, b) => a.worklist.time.localeCompare(b.worklist.time))
        .map((p) => ({
          appointment_id: `wl-${p.id}`,
          start: c.clinicClock.at(0, p.worklist.time),
          patient: { id: p.id, display_name: p.display_name, age: p.age, sex: p.sex === 'female' ? 'F' : 'M', mrn: p.mrn },
          reason: p.worklist.reason,
          channel: p.worklist.channel,
          status: p.worklist.status,
          flags: p.worklist.flags,
          visit_id: null,
        }));
      return {
        date: c.clinicClock.date(0),
        clinician: { id: CLINICIAN.id, display_name: CLINICIAN.display_name, specialty: CLINICIAN.specialty },
        synthetic: true,
        items,
        counts: { total: items.length, telehealth: items.filter((i) => i.channel === 'telehealth').length, drafts_pending: 2, critical_results: items.filter((i) => i.flags.some((f) => f.severity === 'critical')).length },
      };
    }],
  ];

  return {
    /** True when this service owns the path (any method). */
    owns(pathname) {
      return routes.some(([, re]) => re.test(pathname));
    },
    /**
     * Handle a request. Returns false when the path is not served here.
     * @param {import('node:http').IncomingMessage} req
     * @param {(status: number, body: unknown) => void} send
     */
    async handle(req, url, send) {
      const matches = routes.filter(([, re]) => re.test(url.pathname));
      if (!matches.length) return false;
      const route = matches.find(([method]) => method === req.method);
      if (!route) {
        send(405, { detail: 'method_not_allowed' });
        return true;
      }
      try {
        const body = await route[2](url.pathname.match(route[1]), { req, url });
        send(200, body);
      } catch (err) {
        if (err instanceof HttpError) send(err.status, { detail: err.detail });
        else {
          console.error('[demo-api]', err);
          send(500, { detail: 'demo_api_error' });
        }
      }
      return true;
    },
    /** For tests. */
    _cohort: () => current(),
  };
}
