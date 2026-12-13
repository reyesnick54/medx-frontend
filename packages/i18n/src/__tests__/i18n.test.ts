import { describe, expect, it } from 'vitest';
import en from '../locales/en.json';
import ar from '../locales/ar.json';
import { dirFor, formatDate, loadDomain } from '../index';

describe('catalogs', () => {
  it('Arabic has every English key, and no empty strings', () => {
    const missing = Object.keys(en).filter((k) => !(k in ar));
    expect(missing).toEqual([]);
    expect(Object.entries(ar).filter(([, v]) => !String(v).trim())).toEqual([]);
  });
  it('keeps interpolation variables identical across languages', () => {
    const vars = (s: string) => [...s.matchAll(/{{(\w+)}}/g)].map((m) => m[1]).sort().join(',');
    for (const [k, v] of Object.entries(en)) expect(vars((ar as Record<string, string>)[k] ?? ''), k).toBe(vars(v));
  });
});

describe('direction and dates', () => {
  it('Arabic is right-to-left', () => {
    expect(dirFor('ar')).toBe('rtl');
    expect(dirFor('en')).toBe('ltr');
  });
  it('Arabic dates include the Umm al-Qura Hijri date', () => {
    const s = formatDate(new Date('2026-12-13T08:00:00+03:00'), 'ar');
    expect(s).toContain('رجب');
    expect(s).toContain('·');
  });
});

describe('loadDomain', () => {
  it('rejects unsafe domain names before any request', async () => {
    await expect(loadDomain('../etc', 'en')).rejects.toThrow(/invalid/);
  });
  it('returns false when the backend is unreachable', async () => {
    const failing = (() => Promise.reject(new Error('offline'))) as unknown as typeof fetch;
    await expect(loadDomain('telehealth', 'ar', failing)).resolves.toBe(false);
  });
});
