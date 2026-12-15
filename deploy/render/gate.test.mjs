// Tests for the MEDX Render access gate. Run: node --test deploy/render/
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COOKIE, codeMatches, createGate, issueToken, loadConfig, loadDemoApi, personaFor, safeNext, verifyToken } from './gate.mjs';

const CODE = 'test-code-not-real';
let api;
let gate;
let base;
let seen = [];

function makeDist() {
  const dir = mkdtempSync(join(tmpdir(), 'medx-gate-'));
  for (const app of ['', 'patient/', 'console/']) {
    mkdirSync(join(dir, app, 'assets'), { recursive: true });
    writeFileSync(join(dir, app, 'index.html'), `<!doctype html><title>${app || 'clinician'}</title>`);
    writeFileSync(join(dir, app, 'assets', 'app.js'), 'console.log(1)');
  }
  return dir;
}

before(async () => {
  api = createServer((req, res) => {
    seen.push({ url: req.url, headers: req.headers });
    if (req.url === '/health') return res.end('{"status":"operational"}');
    res.setHeader('content-type', 'application/json');
    res.setHeader('x-powered-by', 'leak');
    res.end(JSON.stringify({ ok: true, path: req.url }));
  });
  await new Promise((r) => api.listen(0, '127.0.0.1', r));
  const cfg = loadConfig({
    MEDX_ACCESS_CODE: CODE,
    MEDX_GATE_SECRET: 'unit-test-secret',
    MEDX_API_UPSTREAM: `http://127.0.0.1:${api.address().port}`,
    MEDX_STATIC_DIR: makeDist(),
    MEDX_GATE_MAX_FAILURES: '3',
    MEDX_GATE_FAILURE_DELAY_MS: '0',
  });
  gate = createGate(cfg, { demoApi: await loadDemoApi(cfg) });
  await new Promise((r) => gate.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${gate.address().port}`;
});

after(() => {
  gate.close();
  api.close();
});

async function login(code = CODE, ip = '203.0.113.9') {
  return fetch(`${base}/__gate`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-forwarded-for': ip },
    body: new URLSearchParams({ code, next: '/patient/visits' }),
  });
}

async function sessionCookie() {
  const res = await login();
  return res.headers.get('set-cookie').split(';')[0];
}

test('unauthenticated pages redirect to the gate, API returns 401', async () => {
  const page = await fetch(`${base}/patient/visits`, { redirect: 'manual' });
  assert.equal(page.status, 303);
  assert.equal(page.headers.get('location'), '/__gate?next=%2Fpatient%2Fvisits');
  const apiRes = await fetch(`${base}/api/medx/me`);
  assert.equal(apiRes.status, 401);
  assert.deepEqual(await apiRes.json(), { detail: 'access_code_required' });
  assert.equal(seen.filter((s) => s.url === '/api/medx/me').length, 0, 'API must not be reached without a session');
});

test('login page is served with security headers and no-store', async () => {
  const res = await fetch(`${base}/__gate`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /MEDX secure portal/);
  assert.ok(!html.includes(CODE));
  assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
});

test('wrong code is refused; correct code sets a hardened cookie and redirects', async () => {
  const bad = await login('nope', '198.51.100.1');
  assert.equal(bad.status, 401);
  assert.equal(bad.headers.get('set-cookie'), null);
  const ok = await login(CODE, '198.51.100.1');
  assert.equal(ok.status, 303);
  assert.equal(ok.headers.get('location'), '/patient/visits');
  const cookie = ok.headers.get('set-cookie');
  assert.match(cookie, new RegExp(`^${COOKIE}=v1\\.`));
  for (const attr of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(cookie.includes(attr), attr);
  assert.ok(!cookie.includes(CODE));
});

test('repeated failures are rate limited per client', async () => {
  const ip = '192.0.2.77';
  for (let i = 0; i < 3; i++) assert.equal((await login('wrong', ip)).status, 401);
  assert.equal((await login(CODE, ip)).status, 429, 'blocked even with the right code during lockout');
  assert.equal((await login(CODE, '192.0.2.78')).status, 303, 'other clients unaffected');
});

test('authenticated static serving, SPA fallback and asset 404', async () => {
  const cookie = await sessionCookie();
  const shell = await fetch(`${base}/patient/visits/123`, { headers: { cookie } });
  assert.equal(shell.status, 200);
  assert.match(await shell.text(), /<title>patient\/<\/title>/);
  const asset = await fetch(`${base}/console/assets/app.js`, { headers: { cookie } });
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get('cache-control'), /immutable/);
  const missing = await fetch(`${base}/assets/nope.js`, { headers: { cookie } });
  assert.equal(missing.status, 404);
  const portal = await fetch(`${base}/__gate/portal`, { headers: { cookie } });
  assert.match(await portal.text(), /Choose a workspace/);
  const traversal = await fetch(`${base}/..%2f..%2fetc%2fpasswd`, { headers: { cookie } });
  assert.match(await traversal.text(), /<title>clinician<\/title>/, 'traversal falls back to the app shell');
});

test('API proxy injects persona by app, strips client fixture headers and the gate cookie', async () => {
  const cookie = await sessionCookie();
  seen = [];
  const cases = [
    [{ 'x-medx-app': 'patient' }, 'synthetic-patient-demo'],
    [{ 'x-medx-app': 'console' }, 'site-policy-operator'],
    [{ referer: `${base}/patient/` }, 'synthetic-patient-demo'],
    [{}, 'demo-clinician'],
  ];
  for (const [extra, persona] of cases) {
    const res = await fetch(`${base}/api/medx/patients?x=1`, {
      headers: {
        cookie: `${cookie}; medx_session=abc`,
        ...extra,
        'x-medx-fixture-actor': 'compliance-officer',
        'x-medx-fixture-token': 'forged',
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    const hit = seen.at(-1);
    assert.equal(hit.url, '/api/medx/patients?x=1');
    assert.equal(hit.headers['x-medx-fixture-actor'], persona);
    assert.equal(hit.headers['x-medx-fixture-token'], 'medx-synthetic-fixture-v1');
    assert.equal(hit.headers.cookie, 'medx_session=abc');
  }
});

test('healthz reports upstream health without a session', async () => {
  const res = await fetch(`${base}/healthz`);
  assert.equal(res.status, 200);
});

test('logout clears the cookie', async () => {
  const res = await fetch(`${base}/__gate/logout`, { redirect: 'manual' });
  assert.equal(res.status, 303);
  assert.match(res.headers.get('set-cookie'), /Max-Age=0/);
});

test('token, code and redirect helpers', () => {
  const cfg = loadConfig({ MEDX_ACCESS_CODE: CODE, MEDX_GATE_SECRET: 's' });
  const t = issueToken(cfg, 1_000_000);
  assert.ok(verifyToken(cfg, t, 1_000_000));
  assert.ok(!verifyToken(cfg, t, 1_000_000 + (cfg.ttlSeconds + 1) * 1000), 'expires');
  assert.ok(!verifyToken(cfg, t.slice(0, -2) + 'xx', 1_000_000), 'tamper');
  assert.ok(!verifyToken({ ...cfg, accessCode: 'rotated' }, t, 1_000_000), 'code rotation revokes sessions');
  assert.ok(codeMatches(cfg, CODE));
  assert.ok(!codeMatches(cfg, `${CODE} `));
  assert.ok(!codeMatches({ ...cfg, accessCode: '' }, ''), 'empty code never matches');
  assert.equal(safeNext('//evil.example'), '/__gate/portal');
  assert.equal(safeNext('https://evil.example'), '/__gate/portal');
  assert.equal(safeNext('/__gate/logout'), '/__gate/portal');
  assert.equal(safeNext('/console/audit?x=1'), '/console/audit?x=1');
  assert.equal(personaFor(cfg, undefined), 'demo-clinician');
  assert.equal(personaFor(cfg, 'https://medx.abraxas-eu.com/patient'), 'synthetic-patient-demo');
  assert.equal(personaFor(cfg, undefined, 'console'), 'site-policy-operator');
  assert.equal(personaFor(cfg, 'https://x/patient/', 'clinician'), 'demo-clinician', 'header wins over referer');
  assert.equal(personaFor(cfg, undefined, 'root'), 'demo-clinician', 'unknown app falls back');
});

test('gate fails closed when the access code is not configured', async () => {
  const cfg = loadConfig({ MEDX_GATE_SECRET: 's', MEDX_STATIC_DIR: makeDist(), MEDX_GATE_FAILURE_DELAY_MS: '0' });
  const g = createGate(cfg);
  await new Promise((r) => g.listen(0, '127.0.0.1', r));
  const b = `http://127.0.0.1:${g.address().port}`;
  const res = await fetch(`${b}/__gate`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'code=',
  });
  assert.equal(res.status, 401);
  assert.equal((await fetch(`${b}/api/x`)).status, 401);
  g.close();
});

test('synthetic cohort paths are served by the demo service behind the gate', async () => {
  assert.equal((await fetch(`${base}/api/demo/v1/cohort`)).status, 401, 'needs the access code');
  const cookie = await sessionCookie();
  seen = [];
  const res = await fetch(`${base}/api/demo/v1/cohort`, { headers: { cookie } });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.patients.length, 4);
  const wl = await fetch(`${base}/api/medx/scheduling/worklist`, { headers: { cookie } });
  assert.equal((await wl.json()).clinician.display_name, 'Dr. Adel Mansour');
  assert.equal(seen.length, 0, 'demo paths never reach the S3M-Core upstream');
  const other = await fetch(`${base}/api/medical/system/status`, { headers: { cookie } });
  assert.equal(other.status, 200);
  assert.equal(seen.at(-1).url, '/api/medical/system/status', 'other API paths still proxy');
});
