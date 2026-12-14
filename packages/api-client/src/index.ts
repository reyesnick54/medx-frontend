import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from './schema';

export type { paths, components, operations } from './schema';

export interface MedxClientOptions {
  /** Same-origin by default: the web apps and /api are served from one address. */
  baseUrl?: string;
  /** Called on 401 so the app can send the user to sign-in. */
  onUnauthorized?: () => void;
  /** Name of the readable CSRF cookie the server sets alongside the httpOnly session cookie. */
  csrfCookie?: string;
  /**
   * Which MEDX app is calling (clinician, patient or console), sent as X-Medx-App.
   * Not a credential: the demo gate uses it to pick a synthetic persona, since the
   * apps send no Referer by design.
   */
  app?: string;
}

const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function readCookie(name: string, source: string = typeof document === 'undefined' ? '' : document.cookie): string | undefined {
  for (const part of source.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

/**
 * Typed client for the MEDX API. Sessions are server-side httpOnly cookies (MX-41):
 * no tokens are ever held in JavaScript. Unsafe methods carry the CSRF header.
 */
export function createMedxClient({ baseUrl = '', onUnauthorized, csrfCookie = 'medx_csrf', app }: MedxClientOptions = {}) {
  const client = createClient<paths>({ baseUrl, credentials: 'include' });
  const security: Middleware = {
    onRequest({ request }) {
      request.headers.set('Accept', 'application/json');
      if (app) request.headers.set('X-Medx-App', app);
      if (UNSAFE.has(request.method)) {
        const token = readCookie(csrfCookie);
        if (token) request.headers.set('X-CSRF-Token', token);
      }
      return request;
    },
    onResponse({ response }) {
      if (response.status === 401) onUnauthorized?.();
      return response;
    },
  };
  client.use(security);
  return client;
}

/** Maps a Vite base path ('/', '/patient/', '/console/') to the MEDX app name. */
export function appFromBase(base: string): 'clinician' | 'patient' | 'console' {
  if (base.startsWith('/patient')) return 'patient';
  if (base.startsWith('/console')) return 'console';
  return 'clinician';
}

export type MedxClient = ReturnType<typeof createMedxClient>;
