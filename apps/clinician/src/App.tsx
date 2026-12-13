import { createBrowserRouter, NavLink, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { logoSrc, NotFound } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { AppShell, type NavEntry } from '@medx/ui';
import { demoClinician } from './features/worklist/demo';
import { features } from './features/registry';
import type { NavId } from './features/types';

function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const nav: (NavEntry & { id: NavId })[] = [
    { id: 'worklist', label: t('cnav.worklist'), icon: 'grid', href: '/' },
    { id: 'patients', label: t('cnav.patients'), icon: 'users', href: '/patients' },
    { id: 'approvals', label: t('cnav.approvals'), icon: 'inbox', href: '/approvals', count: 5 },
    { id: 'precision', label: t('cnav.precision'), icon: 'dna', href: '/precision' },
    { id: 'orders', label: t('cnav.orders'), icon: 'file', href: '/orders' },
    { id: 'telehealth', label: t('cnav.telehealth'), icon: 'video', href: '/telehealth' },
    { id: 'messages', label: t('cnav.messages'), icon: 'message', href: '/messages', count: 3 },
    { id: 'followups', label: t('cnav.followups'), icon: 'clock', href: '/follow-ups', count: 4 },
    { id: 'settings', label: t('cnav.settings'), icon: 'settings', href: '/settings' },
  ];
  const active: NavId = nav.find((n) => n.href !== '/' && pathname.startsWith(n.href))?.id ?? 'worklist';
  const rail = features.map((f) => f.rails?.[active]).find(Boolean);
  return (
    <AppShell
      product={t('product.clinician')}
      logoSrc={logoSrc}
      nav={nav}
      activeId={active}
      user={{ name: demoClinician.name, initials: demoClinician.initials, role: demoClinician.role }}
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
  [
    {
      path: '/',
      element: <Layout />,
      children: [
        ...features.flatMap((f) => f.routes),
        { path: '*', element: <NotFound /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);

export function App() {
  return <RouterProvider router={router} />;
}
