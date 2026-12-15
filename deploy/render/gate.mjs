// Abraxas MEDX demo gate for Render.
//
// One process in front of everything on the public origin:
//   - asks for a shared access code before anything else is served
//   - serves the three built apps (clinician /, patient /patient/, console /console/)
//   - proxies /api/ to the S3M-Core API, which listens on localhost only
//   - in synthetic demo mode, attaches a synthetic fixture persona to each API call,
//     chosen from the X-Medx-App header the web apps send (falls back to Referer)
//   - serves the synthetic demo cohort (services/demo-api) for the paths it owns
//
// No dependencies beyond Node 22. The access code is read from the environment
// (MEDX_ACCESS_CODE) and is never stored in this repository.

import { createServer, request as httpRequest } from 'node:http';
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

export function loadConfig(env = process.env) {
  const ttlHours = Number(env.MEDX_GATE_TTL_HOURS || 12);
  return {
    port: Number(env.PORT || 10000),
    host: env.MEDX_GATE_HOST || '0.0.0.0',
    accessCode: env.MEDX_ACCESS_CODE || '',
    secret: env.MEDX_GATE_SECRET || '',
    ttlSeconds: Math.max(300, Math.round((Number.isFinite(ttlHours) ? ttlHours : 12) * 3600)),
    upstream: new URL(env.MEDX_API_UPSTREAM || 'http://127.0.0.1:8000'),
    staticDir: resolve(env.MEDX_STATIC_DIR || join(here, '..', '..', 'dist')),
    publicDir: resolve(env.MEDX_GATE_PUBLIC_DIR || join(here, 'public')),
    mediaOrigin: env.MEDX_MEDIA_ORIGIN || '',
    demoPersonas: !['0', 'false', 'no'].includes(String(env.MEDX_DEMO_PERSONAS || '1').toLowerCase()),
    fixtureToken: env.MEDX_FIXTURE_TOKEN || 'medx-synthetic-fixture-v1',
    personas: {
      clinician: env.MEDX_PERSONA_CLINICIAN || 'demo-clinician',
      patient: env.MEDX_PERSONA_PATIENT || 'synthetic-patient-demo',
      console: env.MEDX_PERSONA_CONSOLE || 'site-policy-operator',
    },
    demoData: !['0', 'false', 'no'].includes(String(env.MEDX_DEMO_DATA || '1').toLowerCase()),
    demoApiModule: env.MEDX_DEMO_API_MODULE || new URL('../../services/demo-api/index.mjs', import.meta.url).href,
    maxFailures: Number(env.MEDX_GATE_MAX_FAILURES || 10),
    failureWindowMs: Number(env.MEDX_GATE_FAILURE_WINDOW_MIN || 15) * 60_000,
    failureDelayMs: Number(env.MEDX_GATE_FAILURE_DELAY_MS ?? 400),
  };
}

export const COOKIE = '__Host-medx_gate';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json',
};

// ---------- session token ----------

function sessionKey(cfg) {
  // Changing the access code invalidates every existing session.
  return createHash('sha256').update(`${cfg.secret}\u0000${cfg.accessCode}`).digest();
}

export function issueToken(cfg, now = Date.now()) {
  const exp = Math.floor(now / 1000) + cfg.ttlSeconds;
  const sig = createHmac('sha256', sessionKey(cfg)).update(`v1.${exp}`).digest('base64url');
  return `v1.${exp}.${sig}`;
}

export function verifyToken(cfg, token, now = Date.now()) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1' || !/^\d{1,12}$/.test(parts[1])) return false;
  const exp = Number(parts[1]);
  if (exp * 1000 <= now) return false;
  const expected = createHmac('sha256', sessionKey(cfg)).update(`v1.${exp}`).digest();
  let given;
  try {
    given = Buffer.from(parts[2], 'base64url');
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function codeMatches(cfg, candidate) {
  if (!cfg.accessCode || typeof candidate !== 'string') return false;
  const a = createHash('sha256').update(candidate, 'utf8').digest();
  const b = createHash('sha256').update(cfg.accessCode, 'utf8').digest();
  return timingSafeEqual(a, b);
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (k) out[k] = part.slice(i + 1).trim();
  }
  return out;
}

function stripGateCookie(header = '') {
  return header
    .split(';')
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith(`${COOKIE}=`))
    .join('; ');
}

export function safeNext(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return '/__gate/portal';
  }
  if (raw.startsWith('/__gate') && raw !== '/__gate/portal') return '/__gate/portal';
  if (/[\r\n]/.test(raw) || raw.length > 512) return '/__gate/portal';
  return raw;
}

// ---------- persona selection ----------

export function personaFor(cfg, referer, appHeader) {
  const app = String(appHeader || '').toLowerCase();
  if (app === 'patient' || app === 'console' || app === 'clinician') return cfg.personas[app];
  let path = '/';
  try {
    if (referer) path = new URL(referer).pathname;
  } catch {}
  if (path === '/patient' || path.startsWith('/patient/')) return cfg.personas.patient;
  if (path === '/console' || path.startsWith('/console/')) return cfg.personas.console;
  return cfg.personas.clinician;
}

// ---------- rate limiting for failed codes ----------

export function createLimiter(cfg) {
  const fails = new Map();
  return {
    blocked(ip, now = Date.now()) {
      const f = fails.get(ip);
      if (!f) return false;
      if (now > f.resetAt) {
        fails.delete(ip);
        return false;
      }
      return f.count >= cfg.maxFailures;
    },
    fail(ip, now = Date.now()) {
      const f = fails.get(ip);
      if (!f || now > f.resetAt) fails.set(ip, { count: 1, resetAt: now + cfg.failureWindowMs });
      else f.count += 1;
      if (fails.size > 10_000) {
        for (const [k, v] of fails) if (now > v.resetAt) fails.delete(k);
      }
    },
    clear(ip) {
      fails.delete(ip);
    },
  };
}

// ---------- responses ----------

function securityHeaders(cfg) {
  const connect = ["'self'", cfg.mediaOrigin].filter(Boolean).join(' ');
  return {
    'Content-Security-Policy':
      `default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; ` +
      `font-src 'self'; connect-src ${connect}; media-src 'self' blob:; worker-src 'self'; frame-ancestors 'none'; ` +
      `base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests`,
    'Content-Security-Policy-Report-Only': "require-trusted-types-for 'script'",
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Robots-Tag': 'noindex, nofollow',
  };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function loadTemplates(cfg) {
  const read = (n) => readFileSync(join(cfg.publicDir, n), 'utf8');
  return { login: read('login.html'), portal: read('portal.html') };
}

function clientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff) return xff.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function readBody(req, limit = 4096) {
  return new Promise((resolveBody, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too_large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

// ---------- server ----------

/** Loads the synthetic demo data service when enabled (fails soft: the gate still serves without it). */
export async function loadDemoApi(cfg) {
  if (!cfg.demoData) return null;
  try {
    const mod = await import(cfg.demoApiModule);
    return mod.createDemoApi();
  } catch (err) {
    console.error('[gate] demo data service unavailable:', err && err.message);
    return null;
  }
}

export function createGate(cfg = loadConfig(), { demoApi = null } = {}) {
  const templates = loadTemplates(cfg);
  const limiter = createLimiter(cfg);
  const base = securityHeaders(cfg);
  const enabled = Boolean(cfg.accessCode && cfg.secret);
  if (!cfg.accessCode) console.error('[gate] MEDX_ACCESS_CODE is not set: every request will be refused (fail closed).');
  if (!cfg.secret) console.error('[gate] MEDX_GATE_SECRET is not set: every request will be refused (fail closed).');

  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, { ...base, 'Cache-Control': 'no-store', ...headers });
    res.end(body);
  };

  const loginPage = (res, status, { next = '/__gate/portal', error = '' } = {}) => {
    const html = templates.login
      .replaceAll('{{NEXT}}', escapeHtml(next))
      .replaceAll('{{ERROR}}', error ? `<p class="gate-error" role="alert">${escapeHtml(error)}</p>` : '')
      .replaceAll('{{DISABLED}}', enabled ? '' : 'disabled');
    send(res, status, html, { 'Content-Type': MIME['.html'] });
  };

  const cookieHeader = (value, maxAge) =>
    `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;

  const authed = (req) => enabled && verifyToken(cfg, parseCookies(req.headers.cookie)[COOKIE]);

  const serveFile = (req, res, file, { immutable = false } = {}) => {
    const type = MIME[extname(file).toLowerCase()] || 'application/octet-stream';
    let path = file;
    const headers = {
      'Content-Type': type,
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-store',
      Vary: 'Accept-Encoding',
    };
    const accepts = String(req.headers['accept-encoding'] || '');
    if (/\bgzip\b/.test(accepts) && existsSync(`${file}.gz`)) {
      path = `${file}.gz`;
      headers['Content-Encoding'] = 'gzip';
    }
    headers['Content-Length'] = statSync(path).size;
    res.writeHead(200, { ...base, ...headers });
    if (req.method === 'HEAD') return res.end();
    createReadStream(path).pipe(res);
  };

  const resolveStatic = (pathname) => {
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      return null;
    }
    if (decoded.includes('\0')) return null;
    const full = normalize(join(cfg.staticDir, decoded));
    if (full !== cfg.staticDir && !full.startsWith(cfg.staticDir + sep)) return null;
    try {
      if (statSync(full).isFile()) return full;
    } catch {}
    return null;
  };

  const proxyApi = (req, res, url) => {
    const headers = { ...req.headers };
    delete headers['x-medx-fixture-actor'];
    delete headers['x-medx-fixture-token'];
    delete headers.connection;
    delete headers.upgrade;
    const cookie = stripGateCookie(req.headers.cookie);
    if (cookie) headers.cookie = cookie;
    else delete headers.cookie;
    headers.host = req.headers.host || 'medx';
    headers['x-forwarded-proto'] = 'https';
    headers['x-forwarded-for'] = clientIp(req);
    if (cfg.demoPersonas) {
      headers['x-medx-fixture-actor'] = personaFor(cfg, req.headers.referer, req.headers['x-medx-app']);
      headers['x-medx-fixture-token'] = cfg.fixtureToken;
    }
    const upstream = httpRequest(
      {
        protocol: cfg.upstream.protocol,
        hostname: cfg.upstream.hostname,
        port: cfg.upstream.port,
        method: req.method,
        path: url.pathname + url.search,
        headers,
        timeout: 120_000,
      },
      (up) => {
        const out = { ...up.headers };
        delete out['x-powered-by'];
        delete out.server;
        delete out.connection;
        res.writeHead(up.statusCode || 502, { ...base, 'Cache-Control': 'no-store', ...out });
        up.pipe(res);
      },
    );
    upstream.on('timeout', () => upstream.destroy(new Error('upstream_timeout')));
    upstream.on('error', () => {
      if (!res.headersSent) send(res, 502, JSON.stringify({ detail: 'medx_api_unavailable' }), { 'Content-Type': MIME['.json'] });
      else res.destroy();
    });
    req.pipe(upstream);
  };

  const checkUpstream = () =>
    new Promise((ok) => {
      const r = httpRequest(
        { hostname: cfg.upstream.hostname, port: cfg.upstream.port, path: '/health', method: 'GET', timeout: 3000 },
        (up) => {
          up.resume();
          ok(up.statusCode === 200);
        },
      );
      r.on('timeout', () => r.destroy());
      r.on('error', () => ok(false));
      r.end();
    });

  return createServer(async (req, res) => {
    let url;
    try {
      url = new URL(req.url || '/', 'http://gate.local');
    } catch {
      return send(res, 400, 'bad request', { 'Content-Type': MIME['.txt'] });
    }
    const p = url.pathname;

    try {
      // Open endpoints.
      if (p === '/healthz') {
        const up = await checkUpstream();
        return send(res, up ? 200 : 503, up ? 'ok\n' : 'api starting\n', { 'Content-Type': MIME['.txt'] });
      }
      if (p === '/robots.txt') return send(res, 200, 'User-agent: *\nDisallow: /\n', { 'Content-Type': MIME['.txt'] });
      if (p === '/__gate/gate.css' || p === '/__gate/medx-logo.png') {
        if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, '');
        return serveFile(req, res, join(cfg.publicDir, p.slice('/__gate/'.length)));
      }

      if (p === '/__gate' || p === '/__gate/') {
        if (req.method === 'POST') {
          const ip = clientIp(req);
          if (limiter.blocked(ip)) {
            return loginPage(res, 429, { error: 'Too many attempts. Please wait 15 minutes and try again.' });
          }
          let form;
          try {
            form = new URLSearchParams(await readBody(req));
          } catch {
            return loginPage(res, 413, { error: 'Request too large.' });
          }
          const next = safeNext(form.get('next') || '');
          if (enabled && codeMatches(cfg, (form.get('code') || '').trim())) {
            limiter.clear(ip);
            res.writeHead(303, { ...base, 'Cache-Control': 'no-store', 'Set-Cookie': cookieHeader(issueToken(cfg), cfg.ttlSeconds), Location: next });
            return res.end();
          }
          limiter.fail(ip);
          if (cfg.failureDelayMs > 0) await new Promise((r) => setTimeout(r, cfg.failureDelayMs));
          return loginPage(res, 401, {
            next,
            error: enabled ? 'That access code is not valid.' : 'The portal is not configured yet.',
          });
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, '');
        if (authed(req)) {
          res.writeHead(303, { ...base, 'Cache-Control': 'no-store', Location: safeNext(url.searchParams.get('next') || '') });
          return res.end();
        }
        return loginPage(res, 200, { next: safeNext(url.searchParams.get('next') || '') });
      }

      if (p === '/__gate/logout') {
        res.writeHead(303, { ...base, 'Cache-Control': 'no-store', 'Set-Cookie': cookieHeader('', 0), Location: '/__gate' });
        return res.end();
      }

      // Everything below needs a valid session.
      if (!authed(req)) {
        if (p.startsWith('/api/') || p === '/api') {
          return send(res, 401, JSON.stringify({ detail: 'access_code_required' }), { 'Content-Type': MIME['.json'] });
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 401, '');
        res.writeHead(303, {
          ...base,
          'Cache-Control': 'no-store',
          Location: `/__gate?next=${encodeURIComponent(safeNext(p + url.search))}`,
        });
        return res.end();
      }

      if (p === '/__gate/portal') {
        return send(res, 200, templates.portal, { 'Content-Type': MIME['.html'] });
      }

      if (demoApi && demoApi.owns(p)) {
        await demoApi.handle(req, url, (status, body) => send(res, status, JSON.stringify(body), { 'Content-Type': MIME['.json'] }));
        return;
      }
      if (p.startsWith('/api/') || p === '/api') return proxyApi(req, res, url);

      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, '');

      const file = resolveStatic(p);
      if (file) {
        const immutable = /^\/(patient\/|console\/)?assets\//.test(p);
        return serveFile(req, res, file, { immutable });
      }
      // Missing build assets are a real 404, not the app shell.
      if (/^\/(patient\/|console\/)?assets\//.test(p)) return send(res, 404, 'not found', { 'Content-Type': MIME['.txt'] });

      // SPA fallback per app.
      const app = p === '/patient' || p.startsWith('/patient/') ? 'patient/' : p === '/console' || p.startsWith('/console/') ? 'console/' : '';
      if (p === '/patient' || p === '/console') {
        res.writeHead(308, { ...base, Location: `${p}/${url.search}` });
        return res.end();
      }
      const shell = join(cfg.staticDir, app, 'index.html');
      if (!existsSync(shell)) return send(res, 503, 'MEDX build not found', { 'Content-Type': MIME['.txt'] });
      return serveFile(req, res, shell);
    } catch (err) {
      console.error('[gate] error', err && err.message);
      if (!res.headersSent) send(res, 500, 'internal error', { 'Content-Type': MIME['.txt'] });
      else res.destroy();
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cfg = loadConfig();
  const demoApi = await loadDemoApi(cfg);
  if (demoApi) console.log('[gate] synthetic demo cohort enabled');
  const server = createGate(cfg, { demoApi });
  server.headersTimeout = 30_000;
  server.requestTimeout = 130_000;
  server.listen(cfg.port, cfg.host, () => {
    console.log(`[gate] MEDX listening on ${cfg.host}:${cfg.port} -> api ${cfg.upstream.origin}, static ${cfg.staticDir}`);
  });
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

