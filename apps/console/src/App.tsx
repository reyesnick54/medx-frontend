import { createBrowserRouter, NavLink, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { logoSrc, NotFound, useSession } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { AppShell, type NavEntry } from '@medx/ui';


import { features } from './features/registry';
import type { NavId } from './features/types';

function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const session = useSession();
  const nav: (NavEntry & { id: NavId })[] = [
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
  const active: NavId = nav.find((n) => n.href !== '/' && pathname.startsWith(n.href))?.id ?? 'overview';
  const rail = features.map((f) => f.rails?.[active]).find(Boolean);
  const signedIn = session.data?.user;
  const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <AppShell
      product={t('product.console')}
      logoSrc={logoSrc}
      nav={nav}
      activeId={active}
      user={signedIn ? { name: signedIn.display_name, initials: initials(signedIn.display_name), role: signedIn.roles[0] ?? t('product.console') } : { name: 'Admin (demo)', initials: 'AD', role: 'Compliance officer' }}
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
