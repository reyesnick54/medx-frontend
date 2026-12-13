import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export interface NavEntry {
  id: string;
  label: string;
  icon: IconName;
  href: string;
  count?: number;
}

export interface AppShellProps {
  /** Brand line under the logo, for example "Clinician". */
  product: string;
  logoSrc: string;
  nav: NavEntry[];
  activeId: string;
  user: { name: string; initials: string; role: string; tone?: 'brand' | 'accent' };
  /** Renders a navigation link. Lets the app plug in its router without this package depending on one. */
  renderLink?: (entry: NavEntry, children: ReactNode, props: { className: string; 'aria-current'?: 'page' }) => ReactNode;
  rail?: ReactNode;
  railLabel?: string;
  children: ReactNode;
  skipLabel?: string;
  navLabel?: string;
}

/** The MEDX three-column frame: nav rail, workspace, utility rail, inside one glass shell. */
export function AppShell({
  product,
  logoSrc,
  nav,
  activeId,
  user,
  renderLink,
  rail,
  railLabel = 'Utility rail',
  children,
  skipLabel = 'Skip to content',
  navLabel = 'Main',
}: AppShellProps) {
  return (
    <div className="mx-backdrop" style={{ minHeight: '100vh' }}>
      <a className="mx-btn mx-skip" href="#main">
        {skipLabel}
      </a>
      <div className="mx-shell" style={rail ? undefined : { gridTemplateColumns: 'var(--nav-width) minmax(0, 1fr)' }}>
        <nav className="mx-glass-shell" aria-label={navLabel} style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="mx-brand">
            <img src={logoSrc} alt="MEDX" style={{ height: 24, width: 'auto' }} />
            <small>{product}</small>
          </div>
          <div className="mx-nav">
            {nav.map((entry) => {
              const active = entry.id === activeId;
              const props = { className: 'mx-nav-item', ...(active ? { 'aria-current': 'page' as const } : {}) };
              const content = (
                <>
                  <Icon name={entry.icon} />
                  {entry.label}
                  {entry.count ? <span className="mx-count">{entry.count}</span> : null}
                </>
              );
              return renderLink ? (
                <span key={entry.id} style={{ display: 'contents' }}>
                  {renderLink(entry, content, props)}
                </span>
              ) : (
                <a key={entry.id} href={entry.href} {...props}>
                  {content}
                </a>
              );
            })}
          </div>
          <div
            style={{
              marginTop: 'auto',
              display: 'flex',
              gap: 10,
              alignItems: 'center',
              padding: 12,
              borderRadius: 16,
              background: 'var(--surface-card)',
              border: '1px solid var(--glass-edge)',
            }}
          >
            <Avatar initials={user.initials} tone={user.tone ?? 'brand'} />
            <span style={{ minWidth: 0 }}>
              <b style={{ display: 'block', fontSize: 13, lineHeight: '18px' }}>{user.name}</b>
              <span className="mx-caption mx-muted">{user.role}</span>
            </span>
          </div>
        </nav>
        <main id="main" className="mx-main" tabIndex={-1}>
          {children}
        </main>
        {rail ? (
          <aside className="mx-glass-panel mx-rail" aria-label={railLabel}>
            {rail}
          </aside>
        ) : null}
      </div>
    </div>
  );
}

export function Avatar({ initials, tone = 'brand', size }: { initials: string; tone?: 'brand' | 'accent'; size?: number }) {
  const style = size ? { width: size, height: size, fontSize: Math.round(size / 3) } : undefined;
  return (
    <span className={tone === 'accent' ? 'mx-avatar mx-avatar--accent' : 'mx-avatar'} style={style} aria-hidden="true">
      {initials}
    </span>
  );
}

export function PageHeader({ overline, title, display = true, actions }: { overline?: string; title: string; display?: boolean; actions?: ReactNode }) {
  return (
    <div className="mx-topbar">
      <div>
        {overline ? (
          <p className="mx-overline" style={{ margin: '0 0 6px' }}>
            {overline}
          </p>
        ) : null}
        <h1 className={display ? 'mx-display' : 'mx-h1'}>{title}</h1>
      </div>
      {actions ? <div className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>{actions}</div> : null}
    </div>
  );
}

export function Card({ title, actions, dense, children, label, className }: { title?: string; actions?: ReactNode; dense?: boolean; children: ReactNode; label?: string; className?: string }) {
  return (
    <section className={['mx-card', dense ? 'mx-card--dense' : '', className ?? ''].join(' ').trim()} aria-label={label ?? title}>
      {title || actions ? (
        <div className="mx-section-head">
          {title ? <h2 className="mx-h2">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function RailSection({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="mx-section-head">
        <h2 className="mx-h3">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
