import { StrictMode, createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { appFromBase, createMedxClient, type MedxClient } from '@medx/api-client';
import { dirFor, initI18n, initialLocale, rememberLocale, useTranslation, type Locale } from '@medx/i18n';
import { applyDocumentPrefs, Icon, loadDisplayPrefs, saveDisplayPrefs, type DisplayPrefs } from '@medx/ui';
import '@medx/tokens/fonts.css';
import '@medx/tokens/tokens.css';
import '@medx/ui/styles.css';

export { default as logoSrc } from '@medx/ui/assets/medx-logo.png';
export { ApiError, QueryState, unwrap } from './data';
export { useCurrentPatient, useHasCapability, useRegulatoryClass, useRegulatoryFunctions, useSession, type CurrentPatient, type RegulatoryFunction, type SessionInfo, type SessionUser } from './session';

interface AppContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  display: DisplayPrefs;
  setDisplay: (p: DisplayPrefs) => void;
  api: MedxClient;
  /** True in the synthetic demo deployment (medx.abraxas-eu.com). Screens use fixtures. */
  demo: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <MedxApp>');
  return ctx;
}

const DEMO = (import.meta.env.VITE_MEDX_DEMO ?? 'true') !== 'false';

function Providers({ children, initial }: { children: ReactNode; initial: Locale }) {
  const { i18n } = useTranslation();
  const [locale, setLocaleState] = useState<Locale>(initial);
  const [display, setDisplayState] = useState<DisplayPrefs>(() => loadDisplayPrefs());
  const queryClient = useMemo(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false } } }),
    [],
  );
  const api = useMemo(
    () =>
      createMedxClient({
        app: appFromBase(import.meta.env.BASE_URL ?? '/'),
        onUnauthorized: () => {
          if (!DEMO) window.location.assign('/api/medical/identity/oidc/login');
        },
      }),
    [],
  );

  useEffect(() => {
    applyDocumentPrefs({ ...display, lang: locale, dir: dirFor(locale) });
  }, [display, locale]);

  const setLocale = useCallback(
    (l: Locale) => {
      setLocaleState(l);
      rememberLocale(l);
      void i18n.changeLanguage(l);
    },
    [i18n],
  );
  const setDisplay = useCallback((p: DisplayPrefs) => {
    setDisplayState(p);
    saveDisplayPrefs(p);
  }, []);

  const value = useMemo(() => ({ locale, setLocale, display, setDisplay, api, demo: DEMO }), [locale, setLocale, display, setDisplay, api]);
  return (
    <AppContext.Provider value={value}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </AppContext.Provider>
  );
}

/** Mounts an app: loads translations, applies theme and direction, then renders. */
export async function mount(app: ReactNode, el: HTMLElement | null = document.getElementById('root')): Promise<void> {
  if (!el) throw new Error('missing #root');
  const locale = initialLocale();
  await initI18n(locale);
  createRoot(el).render(
    <StrictMode>
      <Providers initial={locale}>{app}</Providers>
    </StrictMode>,
  );
}

/** Language and display controls for the page header. */
export function HeaderControls({ extra }: { extra?: ReactNode }) {
  const { t } = useTranslation();
  const { locale, setLocale, display, setDisplay } = useApp();
  const other: Locale = locale === 'ar' ? 'en' : 'ar';
  return (
    <>
      <button type="button" className="mx-chip" onClick={() => setLocale(other)} title={t('lang.switchLabel')} style={{ cursor: 'pointer' }}>
        <Icon name="globe" />
        <span lang={other}>{t('lang.switch')}</span>
      </button>
      <button
        type="button"
        className="mx-icon-btn"
        aria-pressed={display.theme === 'dark'}
        aria-label={t('display.dark')}
        title={t('display.dark')}
        onClick={() => setDisplay({ ...display, theme: display.theme === 'dark' ? 'light' : 'dark' })}
      >
        <Icon name="eye" />
      </button>
      <button
        type="button"
        className="mx-icon-btn"
        aria-pressed={display.solid}
        aria-label={t('display.solid')}
        title={t('display.solid')}
        onClick={() => setDisplay({ ...display, solid: !display.solid })}
      >
        <Icon name="grid" />
      </button>
      {extra}
    </>
  );
}

export function DemoBanner() {
  const { t } = useTranslation();
  const { demo } = useApp();
  if (!demo) return null;
  return (
    <div className="mx-badge mx-badge--info" role="note" style={{ alignSelf: 'flex-start' }}>
      <Icon name="shield" />
      {t('demo.banner')}
    </div>
  );
}

export function NotFound() {
  const { t } = useTranslation();
  return (
    <section className="mx-card" aria-live="polite">
      <p style={{ margin: 0 }}>{t('notFound')}</p>
    </section>
  );
}
