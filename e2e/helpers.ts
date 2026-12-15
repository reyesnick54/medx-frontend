import AxeBuilder from '@axe-core/playwright';
import { Readable } from 'node:stream';
import { expect, type Page } from '@playwright/test';
// The synthetic demo data service (plain JS) answers /api/demo/v1/* in tests, exactly as on Render.
import { createDemoApi } from '../services/demo-api/index.mjs';

const demoApi = createDemoApi();

export async function setLocale(page: Page, locale: 'en' | 'ar') {
  await page.addInitScript((l) => window.localStorage.setItem('medx.locale', l), locale);
}

/** WCAG 2.2 AA via axe. Fails on any violation. */
export async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.help}\n   ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n   ')}`);
  expect(summary, summary.join('\n')).toEqual([]);
}

type Handler = { status?: number; json: unknown } | ((url: URL, request: import('@playwright/test').Request) => { status?: number; json: unknown });

/**
 * Serves fixed API responses so screens are tested without a backend. Keys are "METHOD /path" with
 * optional ":param" segments, e.g. "GET /api/medical/precision/cases/:caseId/clinician".
 * /api/demo/v1/* falls through to the real synthetic demo service. Any other unmatched /api call
 * returns 501 and is recorded, so a test can assert none happened.
 */
export async function mockApi(page: Page, handlers: Record<string, Handler>): Promise<{ unmatched: string[] }> {
  const unmatched: string[] = [];
  // Platform calls every page makes. Defaults: not signed in (demo persona) and no regulatory list;
  // a spec overrides them by passing the same keys.
  const withDefaults: Record<string, Handler> = {
    'GET /api/medical/identity/session': { status: 401, json: { detail: 'no_session' } },
    'GET /api/medical/regulatory/functions': { json: { functions: [] } },
    ...handlers,
  };
  const compiled = Object.entries(withDefaults).map(([key, h]) => {
    const [method, path] = key.split(' ');
    const re = new RegExp('^' + path!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\:[A-Za-z_]+|:[A-Za-z_]+/g, '[^/]+') + '$');
    return { method: method!.toUpperCase(), re, h };
  });
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const hit = compiled.find((c) => c.method === req.method() && c.re.test(url.pathname));
    if (!hit && url.pathname.startsWith('/api/demo/v1/')) {
      const body = req.postData();
      const fake = Object.assign(Readable.from(body ? [Buffer.from(body)] : []), { method: req.method() });
      let status = 501;
      let payload: unknown = { detail: 'not mocked' };
      await demoApi.handle(fake, url, (s: number, b: unknown) => {
        status = s;
        payload = b;
      });
      return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(payload) });
    }
    if (!hit) {
      unmatched.push(`${req.method()} ${url.pathname}`);
      return route.fulfill({ status: 501, contentType: 'application/json', body: JSON.stringify({ detail: 'not mocked' }) });
    }
    const out = typeof hit.h === 'function' ? hit.h(url, req) : hit.h;
    return route.fulfill({ status: out.status ?? 200, contentType: 'application/json', body: JSON.stringify(out.json) });
  });
  return { unmatched };
}
