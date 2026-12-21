// Tests for the MEDX synthetic demo data service. Run: node --test services/demo-api/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createDemoApi, validateSubmission } from './index.mjs';
import { buildCohort, scoreRoute } from './cohort/index.mjs';
import { agents, checkInteractions } from './interactions.mjs';
import { references } from './references.mjs';
import { askCindy } from './cindy.mjs';

const NOW = new Date('2026-12-15T12:00:00Z');
const cohort = buildCohort(NOW);

function call(api, method, path, body) {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  req.method = method;
  return new Promise((resolve) => {
    api.handle(req, new URL(path, 'http://x'), (status, payload) => resolve({ status, payload })).then((handled) => {
      if (!handled) resolve({ status: 0, payload: null });
    });
  });
}

test('cohort: four fictional patients with complete records', () => {
  assert.deepEqual(cohort.patients.map((p) => p.display_name), ['Tariq Al-Hamdan', 'Eleni Papadaki', 'Robert Hale', 'Noura Al-Harbi']);
  for (const p of cohort.patients) {
    for (const key of ['labs', 'medications', 'conditions', 'reported', 'data_sources', 'appointments']) assert.ok(p[key].length > 0, `${p.id}.${key}`);
    for (const key of ['nutrition', 'lifestyle', 'work', 'sleep', 'fitness', 'wellness', 'genomics', 'precision']) assert.ok(p[key], `${p.id}.${key}`);
    assert.equal(p.sleep.series.length, 14);
    assert.ok(p.reported.every((e) => Date.parse(e.at) <= NOW.getTime()), 'no future-dated entries');
    assert.ok(p.reported.every((e) => ['food', 'sleep', 'fitness', 'wellness', 'lifestyle', 'work', 'symptom', 'vitals'].includes(e.category)));
    for (const m of [...p.medications, ...p.supplements]) assert.ok(agents[m.agent], `${p.id}: unknown agent ${m.agent}`);
  }
});

test('precision: scores come from weighted dimensions; ranking puts actionable and urgent first', () => {
  for (const p of cohort.patients) {
    const routes = p.precision.routes;
    assert.ok(routes.length >= 7);
    routes.forEach((r, i) => {
      assert.equal(r.rank, i + 1);
      assert.equal(r.score, scoreRoute(r));
      assert.ok(Math.abs(r.dimensions.reduce((s, d) => s + d.weight, 0) - 1) < 0.001, `${r.id} weights sum to 1`);
      assert.ok(r.why_patient.length >= 1 && r.refs.length >= 1, `${r.id} explains itself`);
      for (const id of r.refs) assert.ok(references[id], `${r.id}: missing reference ${id}`);
      for (const w of r.why_patient) assert.ok(p.data_sources.some((d) => d.id === w.source), `${r.id}: unknown source ${w.source}`);
    });
    const firstHold = routes.findIndex((r) => r.status === 'hold' || r.status === 'avoid');
    assert.ok(firstHold === -1 || routes.slice(firstHold).every((r) => r.status === 'hold' || r.status === 'avoid'), 'holds and avoids rank last');
  }
  assert.equal(cohort.byId.get('p-tariq').precision.routes[0].id, 'tq-k', 'urgent potassium hazard ranks first');
  assert.equal(cohort.byId.get('p-noura').precision.routes[0].id, 'nh-contraception');
});

test('interactions: key pairs and patient-specific alerts', () => {
  const tariq = checkInteractions(cohort.byId.get('p-tariq'));
  assert.ok(tariq.pairs.some((x) => x.id === 'lisinopril|potassium_salt' && x.severity === 'major'));
  assert.ok(tariq.alerts.some((a) => a.agent === 'atorvastatin' && /SLCO1B1/.test(a.title)));

  const eleni = checkInteractions(cohort.byId.get('p-eleni'), { add: ['st_johns_wort'] });
  const sjw = eleni.pairs.find((x) => x.id === 'sertraline|st_johns_wort');
  assert.equal(sjw.severity, 'major');
  assert.equal(sjw.involves_candidate, true);
  assert.equal(sjw.type, 'drug-nutraceutical');
  assert.ok(eleni.pairs.some((x) => x.id === 'coffee|levothyroxine' && x.type === 'drug-food'));

  const robert = checkInteractions(cohort.byId.get('p-robert'));
  assert.ok(robert.pairs.some((x) => x.id === 'ibuprofen|warfarin' && x.severity === 'major'));
  assert.ok(robert.alerts.some((a) => a.agent === 'clopidogrel'));
  const robertOnApixaban = checkInteractions(cohort.byId.get('p-robert'), { exclude: ['warfarin'], add: ['apixaban'] });
  assert.ok(robertOnApixaban.pairs.some((x) => x.id === 'apixaban|ibuprofen'));
  assert.ok(!robertOnApixaban.pairs.some((x) => x.a.id === 'warfarin' || x.b.id === 'warfarin'));

  const noura = checkInteractions(cohort.byId.get('p-noura'));
  assert.ok(noura.alerts.some((a) => a.agent === 'coc_ee_drsp' && a.severity === 'major'));
  assert.ok(noura.pairs.every((x, i, all) => i === 0 || ['major', 'moderate', 'minor'].indexOf(all[i - 1].severity) <= ['major', 'moderate', 'minor'].indexOf(x.severity)), 'sorted by severity');
});

test('Cindy: grounded answers with sources and patient resolution', () => {
  const ask = (message, patient_id = null) => askCindy(cohort, { message, patient_id });
  const r1 = ask('Can Eleni take St John’s wort?');
  assert.equal(r1.patient_id, 'p-eleni');
  assert.match(r1.text, /MAJOR/);
  assert.ok(r1.sources.length > 0);
  assert.match(ask('What are his A1c and potassium?', 'p-tariq').text, /HbA1c \*\*8\.1 %\*\*/);
  assert.equal(ask('How is she sleeping?', 'p-noura').intents[0], 'sleep');
  assert.match(ask('Who needs attention first today?').text, /Robert Hale/);
  assert.equal(ask('Summarise Robert').patient_id, 'p-robert');
  assert.equal(ask('any inhaler use?', null).patient_id, null, '“inhaler” must not match Hale');
  assert.match(ask('Why is apixaban ranked?', 'p-robert').text, /apixaban/i);
  assert.ok(ask('help').text.includes('Try'));
});

test('service: routes, overrides, submissions and validation', async () => {
  const api = createDemoApi({ now: () => NOW });
  const coh = await call(api, 'GET', '/api/demo/v1/cohort');
  assert.equal(coh.status, 200);
  assert.equal(coh.payload.clinician.display_name, 'Dr. Adel Mansour');
  assert.equal(coh.payload.patients.length, 4);

  const prec = await call(api, 'GET', '/api/demo/v1/patients/p-robert/precision');
  assert.equal(prec.status, 200);
  assert.ok(prec.payload.precision.routes[0].references.length > 0);
  assert.ok(prec.payload.synthesis.sources.length >= 10);
  assert.equal((await call(api, 'GET', '/api/demo/v1/patients/nobody')).status, 404);

  const before = (await call(api, 'GET', '/api/demo/v1/patients/p-tariq/reported')).payload.summary.live_entries;
  const post = await call(api, 'POST', '/api/demo/v1/me/reported', { category: 'sleep', title: '7.5 h sleep', detail: 'Slept well', values: { hours: 7.5, quality: 4 } });
  assert.equal(post.status, 200);
  assert.equal(post.payload.shared_with, 'Dr. Adel Mansour');
  const after = await call(api, 'GET', '/api/demo/v1/patients/p-tariq/reported?category=sleep');
  assert.equal(after.payload.summary.live_entries, before + 1);
  assert.equal(after.payload.entries[0].title, '7.5 h sleep');
  assert.ok(after.payload.entries.every((e) => e.category === 'sleep'));
  assert.equal((await call(api, 'POST', '/api/demo/v1/me/reported', { category: 'hacking', title: 'x' })).status, 422);
  assert.equal((await call(api, 'GET', '/api/demo/v1/me/reported/extra')).status, 0, 'unknown path not handled');
  assert.equal((await call(api, 'DELETE', '/api/demo/v1/cohort')).status, 405);

  const me = await call(api, 'GET', '/api/medx/me');
  assert.equal(me.payload.patient.display_name, 'Tariq Al-Hamdan');
  const appts = await call(api, 'GET', '/api/medx/me/appointments?when=upcoming');
  assert.ok(appts.payload.items.every((a) => typeof a.end === 'string' && typeof a.can_join === 'boolean'));
  const wl = await call(api, 'GET', '/api/medx/scheduling/worklist');
  assert.equal(wl.payload.items.length, 4);
  assert.equal(typeof wl.payload.counts.critical_results, 'number');

  const bp = await call(api, 'POST', '/api/medx/patient-inputs/lifestyle', { patient_id: 'p-tariq', payload: { kind: 'blood_pressure', systolic: 132, diastolic: 84 } });
  assert.equal(bp.payload.status, 'accepted');
  const tl = await call(api, 'GET', '/api/medx/patient-inputs/timeline/p-tariq');
  assert.ok(tl.payload.events.some((e) => e.label === 'vital_signs: blood_pressure 132/84 mmHg'));

  const cindy = await call(api, 'POST', '/api/demo/v1/cindy/ask', { message: 'Show the user-reported data', patient_id: 'p-tariq' });
  assert.match(cindy.payload.reply.text, /7\.5 h sleep/, 'Cindy sees live patient-app entries');
});

test('validateSubmission strips unknown and oversized values', () => {
  const clean = validateSubmission({ category: 'food', title: ' Lunch ', detail: 'x'.repeat(900), values: { kcal: 600, 'bad key': 1, nested: { a: 1 }, note: 'y'.repeat(200) } });
  assert.equal(clean.title, 'Lunch');
  assert.equal(clean.detail.length, 500);
  assert.deepEqual(Object.keys(clean.values).sort(), ['kcal', 'note']);
  assert.equal(clean.values.note.length, 80);
});
