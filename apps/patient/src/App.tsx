import { createBrowserRouter, NavLink, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { logoSrc, NotFound, useApp } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { AppShell, type NavEntry } from '@medx/ui';
import { demoPatient } from './demo';
import { PatientHome, PatientRail } from './screens/Home';

function Layout() {
  const { t } = useTranslation();
  const { locale } = useApp();
  const { pathname } = useLocation();
  const nav: NavEntry[] = [
    { id: 'home', label: t('pnav.home'), icon: 'grid', href: '/' },
    { id: 'visits', label: t('pnav.visits'), icon: 'calendar', href: '/visits' },
    { id: 'messages', label: t('pnav.messages'), icon: 'message', href: '/messages', count: 2 },
    { id: 'medications', label: t('pnav.medications'), icon: 'pill', href: '/medications' },
    { id: 'results', label: t('pnav.results'), icon: 'flask', href: '/results' },
    { id: 'care-plan', label: t('pnav.carePlan'), icon: 'file', href: '/care-plan' },
    { id: 'readings', label: t('pnav.readings'), icon: 'activity', href: '/readings' },
    { id: 'support', label: t('pnav.support'), icon: 'help', href: '/support' },
    { id: 'settings', label: t('pnav.settings'), icon: 'settings', href: '/settings' },
  ];
  const active = nav.find((n) => n.href !== '/' && pathname.startsWith(n.href))?.id ?? 'home';
  return (
    <AppShell
      product={t('product.patient')}
      logoSrc={logoSrc}
      nav={nav}
      activeId={active}
      user={{ name: demoPatient.fullName[locale], initials: demoPatient.initials[locale], role: demoPatient.role[locale], tone: 'accent' }}
      renderLink={(entry, children, props) => (
        <NavLink to={entry.href} end={entry.href === '/'} className={props.className}>
          {children}
        </NavLink>
      )}
      rail={active === 'home' ? <PatientRail /> : undefined}
      railLabel={t('rail')}
      skipLabel={t('skip')}
      navLabel={t('nav.main')}
    >
      <Outlet />
    </AppShell>
  );
}

const router = createBrowserRouter(
  [{ path: '/', element: <Layout />, children: [{ index: true, element: <PatientHome /> }, { path: '*', element: <NotFound /> }] }],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);

export function App() {
  return <RouterProvider router={router} />;
}
