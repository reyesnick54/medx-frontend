import { createBrowserRouter, NavLink, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { logoSrc, NotFound } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { AppShell, type NavEntry } from '@medx/ui';


import { Overview, OverviewRail } from './screens/Overview';

function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const nav: NavEntry[] = [
    { id: 'overview', label: t('conav.overview'), icon: 'grid', href: '/' },
    { id: 'identity', label: t('conav.identity'), icon: 'users', href: '/identity' },
    { id: 'break-glass', label: t('conav.breakGlass'), icon: 'lock', href: '/break-glass', count: 2 },
    { id: 'consent', label: t('conav.consent'), icon: 'shield', href: '/consent' },
    { id: 'models', label: t('conav.models'), icon: 'chart', href: '/models' },
    { id: 'audit', label: t('conav.audit'), icon: 'file', href: '/audit' },
    { id: 'evidence', label: t('conav.evidence'), icon: 'book', href: '/evidence' },
    { id: 'readiness', label: t('conav.readiness'), icon: 'radar', href: '/readiness' },
    { id: 'settings', label: t('conav.settings'), icon: 'settings', href: '/settings' },
  ];
  const active = nav.find((n) => n.href !== '/' && pathname.startsWith(n.href))?.id ?? 'overview';
  return (
    <AppShell
      product={t('product.console')}
      logoSrc={logoSrc}
      nav={nav}
      activeId={active}
      user={{ name: 'Admin (demo)', initials: 'AD', role: 'Compliance officer' }}
      renderLink={(entry, children, props) => (
        <NavLink to={entry.href} end={entry.href === '/'} className={props.className}>
          {children}
        </NavLink>
      )}
      rail={active === 'overview' ? <OverviewRail /> : undefined}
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
        { index: true, element: <Overview /> },
        { path: '*', element: <NotFound /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);

export function App() {
  return <RouterProvider router={router} />;
}
