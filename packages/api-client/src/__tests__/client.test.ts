import { describe, expect, it, vi } from 'vitest';
import { createMedxClient, readCookie } from '../index';

describe('readCookie', () => {
  it('reads a named cookie', () => {
    expect(readCookie('medx_csrf', 'a=1; medx_csrf=abc%3D; b=2')).toBe('abc=');
    expect(readCookie('missing', 'a=1')).toBeUndefined();
  });
});

describe('createMedxClient', () => {
  it('sends cookies, adds the CSRF header on unsafe methods, and reports 401', async () => {
    document.cookie = 'medx_csrf=tok123';
    const seen: Request[] = [];
    const fetchMock = vi.fn(async (req: Request) => {
      seen.push(req);
      return new Response('{}', { status: 401, headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetchMock);
    const onUnauthorized = vi.fn();
    const client = createMedxClient({ baseUrl: 'http://localhost', onUnauthorized });
    await client.POST('/api/medical/identity/logout' as never, {} as never);
    expect(seen[0]?.credentials).toBe('include');
    expect(seen[0]?.headers.get('X-CSRF-Token')).toBe('tok123');
    expect(onUnauthorized).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
