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
export function createMedxClient({ baseUrl = '', onUnauthorized, csrfCookie = 'medx_csrf' }: MedxClientOptions = {}) {
  const client = createClient<paths>({ baseUrl, credentials: 'include' });
  const security: Middleware = {
    onRequest({ request }) {
      request.headers.set('Accept', 'application/json');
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

export type MedxClient = ReturnType<typeof createMedxClient>;
