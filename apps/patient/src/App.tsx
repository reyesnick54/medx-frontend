import { createBrowserRouter, NavLink, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { logoSrc, NotFound, useApp, useCurrentPatient, useSession } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { AppShell, type NavEntry } from '@medx/ui';
import { demoPatient } from './features/home/demo';
import { features } from './features/registry';
import type { NavId } from './features/types';

function Layout() {
  const { t } = useTranslation();
  const { locale } = useApp();
  const { pathname } = useLocation();
  const session = useSession();
  const nav: (NavEntry & { id: NavId })[] = [
    { id: 'home', label: t('pnav.home'), icon: 'grid', href: '/' },
    { id: 'visits', label: t('pnav.visits'), icon: 'calendar', href: '/visits' },
    { id: 'messages', label: t('pnav.messages'), icon: 'message', href: '/messages', count: 2 },
    { id: 'medications', label: t('pnav.medications'), icon: 'pill', href: '/medications' },
    { id: 'results', label: t('pnav.results'), icon: 'flask', href: '/results' },
    { id: 'care-plan', label: t('pnav.carePlan'), icon: 'file', href: '/care-plan' },
    { id: 'readings', label: t('pnav.readings'), icon: 'activity', href: '/readings' },
    { id: 'log', label: t('pnav.log'), icon: 'book', href: '/log' },
    { id: 'support', label: t('pnav.support'), icon: 'help', href: '/support' },
    { id: 'settings', label: t('pnav.settings'), icon: 'settings', href: '/settings' },
  ];
  const active: NavId = nav.find((n) => n.href !== '/' && pathname.startsWith(n.href))?.id ?? 'home';
  const rail = features.map((f) => f.rails?.[active]).find(Boolean);
  const signedIn = session.data?.user;
  // The patient record bound to this session (MX-54 /me) names the patient when there is no SSO user.
  const me = useCurrentPatient();
  const patientName = signedIn?.display_name ?? me.data?.display_name;
  const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <AppShell
      product={t('product.patient')}
      logoSrc={logoSrc}
      nav={nav}
      activeId={active}
      user={
        patientName
          ? { name: patientName, initials: initials(patientName.replace(/^SYNTHETIC\s+/i, '')), role: t('product.patient'), tone: 'accent' }
          : { name: demoPatient.fullName[locale], initials: demoPatient.initials[locale], role: demoPatient.role[locale], tone: 'accent' }
      }
      renderLink={(entry, children, props) => (
        <NavLink to={entry.href} end={entry.href === '/'} className={props.className}>
          {children}
        </NavLink>
      )}
      rail={rail}
      railLabel={t('rail')}
      skipLabel={t('skip')}
      navLabel={t('nav.main')}
    >
      <Outlet />
    </AppShell>
  );
}

const router = createBrowserRouter(
  [{ path: '/', element: <Layout />, children: [...features.flatMap((f) => f.routes), { path: '*', element: <NotFound /> }] }],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);

export function App() {
  return <RouterProvider router={router} />;
}
