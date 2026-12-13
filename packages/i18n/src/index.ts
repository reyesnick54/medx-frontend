import i18next, { type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ar from './locales/ar.json';

export type Locale = 'en' | 'ar';
export const LOCALES: Locale[] = ['en', 'ar'];
export const dirFor = (l: Locale) => (l === 'ar' ? 'rtl' : 'ltr');

const KEY = 'medx.locale';

export function initialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ar') return saved;
  } catch {
    /* ignore */
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

export function rememberLocale(l: Locale): void {
  try {
    window.localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
}

/** Shell strings ship with the app; clinical domain catalogs come from the backend. */
export async function initI18n(locale: Locale = initialLocale()): Promise<i18n> {
  if (!i18next.isInitialized) {
    await i18next.use(initReactI18next).init({
      lng: locale,
      fallbackLng: 'en',
      resources: { en: { shell: en }, ar: { shell: ar } },
      defaultNS: 'shell',
      ns: ['shell'],
      interpolation: { escapeValue: false },
      returnNull: false,
    });
  }
  return i18next;
}

/**
 * Loads a per-domain catalog from S3M-Core (configs/medical/i18n/<domain>.<locale>.json),
 * served at GET /api/medical/i18n/catalog/{domain}?locale=… . Keys stay flat.
 */
export async function loadDomain(domain: string, locale: Locale, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  if (!/^[a-z][a-z0-9_]*$/.test(domain)) throw new Error(`invalid i18n domain: ${domain}`);
  if (!i18next.isInitialized) await initI18n(locale);
  if (i18next.hasResourceBundle(locale, domain)) return true;
  try {
    const res = await fetchImpl(`/api/medical/i18n/catalog/${domain}?locale=${locale}`, { credentials: 'include' });
    if (!res.ok) return false;
    const data = (await res.json()) as Record<string, string>;
    i18next.addResourceBundle(locale, domain, data, true, false);
    return true;
  } catch {
    return false;
  }
}

/** Clinical date formatting; Arabic shows the Umm al-Qura Hijri date alongside Gregorian. */
export function formatDate(d: Date, locale: Locale, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string {
  const greg = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', opts).format(d);
  if (locale !== 'ar') return greg;
  const hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  return `${hijri} · ${greg}`;
}

export function formatNumber(n: number, locale: Locale, opts?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-GB', opts).format(n);
}

export { useTranslation, Trans } from 'react-i18next';
