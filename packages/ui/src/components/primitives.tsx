import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type Variant = 'default' | 'primary' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'md' | 'sm';
  icon?: IconName;
}

const btnClass = (variant: Variant, size: 'md' | 'sm', extra?: string) =>
  ['mx-btn', variant !== 'default' ? `mx-btn--${variant}` : '', size === 'sm' ? 'mx-btn--sm' : '', extra ?? ''].filter(Boolean).join(' ');

/** Primary at most once per view. Verb first, sentence case. */
export function Button({ variant = 'default', size = 'md', icon, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={btnClass(variant, size, className)} {...rest}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}

export function LinkButton({ variant = 'default', size = 'md', icon, className, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: 'md' | 'sm'; icon?: IconName }) {
  return (
    <a className={btnClass(variant, size, className)} style={{ textDecoration: 'none' }} {...rest}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </a>
  );
}

export function IconButton({ icon, label, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button type="button" className="mx-icon-btn" aria-label={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

export type Tone = 'critical' | 'warning' | 'normal' | 'info' | 'brand' | 'neutral';

/** Clinical status: colour always comes with a word; critical always with the alert icon. */
export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: IconName; children: ReactNode }) {
  const ic = icon ?? (tone === 'critical' ? 'alert' : undefined);
  return (
    <span className={`mx-badge mx-badge--${tone}`}>
      {ic ? <Icon name={ic} /> : null}
      {children}
    </span>
  );
}

export function Chip({ icon, children }: { icon?: IconName; children: ReactNode }) {
  return (
    <span className="mx-chip">
      {icon ? <Icon name={icon} /> : null}
      {children}
    </span>
  );
}

export interface QuickActionItem {
  id: string;
  label: string;
  icon: IconName;
  href?: string;
  onSelect?: () => void;
}

export function QuickActions({ items, label = 'Quick actions' }: { items: QuickActionItem[]; label?: string }) {
  return (
    <div className="mx-qa-row" role="group" aria-label={label}>
      {items.map((it) =>
        it.href ? (
          <a key={it.id} className="mx-qa" href={it.href}>
            <span>
              <Icon name={it.icon} />
            </span>
            <span>{it.label}</span>
          </a>
        ) : (
          <button key={it.id} type="button" className="mx-qa" onClick={it.onSelect}>
            <span>
              <Icon name={it.icon} />
            </span>
            <span>{it.label}</span>
          </button>
        ),
      )}
    </div>
  );
}

export function TileGrid({ items, label }: { items: QuickActionItem[]; label: string }) {
  return (
    <div className="mx-tile-grid" role="group" aria-label={label}>
      {items.map((it) => (
        <a key={it.id} className="mx-tile" href={it.href ?? '#'}>
          <Icon name={it.icon} />
          <span>{it.label}</span>
        </a>
      ))}
    </div>
  );
}

export function SearchField({ placeholder, label, value, onChange }: { placeholder: string; label: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <label className="mx-input">
      <Icon name="search" />
      <span className="mx-visually-hidden">{label}</span>
      <input type="search" placeholder={placeholder} value={value} onChange={onChange ? (e) => onChange(e.target.value) : undefined} />
    </label>
  );
}

export interface Stat {
  label: string;
  value: ReactNode;
  badge?: ReactNode;
}

export function StatTiles({ items, large }: { items: Stat[]; large?: boolean }) {
  return (
    <div className="mx-stats" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((s) => (
        <div key={s.label} className={large ? 'mx-stat mx-stat--lg' : 'mx-stat'}>
          <span className="mx-caption mx-muted">{s.label}</span>
          <b>{s.value}</b>
          {s.badge}
        </div>
      ))}
    </div>
  );
}

export interface TimelineEntry {
  id: string;
  tone?: 'critical' | 'warning' | 'normal' | 'info';
  category: string;
  title: ReactNode;
  date: string;
}

export function Timeline({ items }: { items: TimelineEntry[] }) {
  return (
    <ul className="mx-list">
      {items.map((e) => (
        <li key={e.id}>
          <i className={e.tone ? `mx-dot mx-dot--${e.tone}` : 'mx-dot'} aria-hidden="true" />
          <span>
            <span className="mx-sm mx-muted">{e.category}</span>
            <br />
            {e.title}
          </span>
          <span className="mx-sm mx-muted mx-num">{e.date}</span>
        </li>
      ))}
    </ul>
  );
}

export function KeyValue({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-kv">
      <span className="mx-muted">{label}</span>
      <b className="mx-num">{children}</b>
    </div>
  );
}

export interface TabItem {
  id: string;
  label: string;
}

export function Tabs({ items, selected, onSelect, label }: { items: TabItem[]; selected: string; onSelect: (id: string) => void; label: string }) {
  return (
    <div className="mx-tabs" role="tablist" aria-label={label}>
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          className="mx-tab"
          aria-selected={t.id === selected}
          tabIndex={t.id === selected ? 0 : -1}
          onClick={() => onSelect(t.id)}
          onKeyDown={(e) => {
            const i = items.findIndex((x) => x.id === t.id);
            const rtl = document.documentElement.dir === 'rtl';
            const next = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? 1 : e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0;
            if (next) {
              const target = items[(i + next + items.length) % items.length];
              if (target) onSelect(target.id);
            }
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export interface HeroCardProps {
  overline: string;
  title: string;
  subtitle?: ReactNode;
  initials: string;
  actions?: ReactNode;
  strip: { icon: IconName; text: ReactNode }[];
  label: string;
}

/** The one large card at the top of a home view. Initials avatar, never a photo. */
export function HeroCard({ overline, title, subtitle, initials, actions, strip, label }: HeroCardProps) {
  return (
    <section className="mx-hero" aria-label={label}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="mx-overline">{overline}</span>
        <h2 className="mx-h1" style={{ fontSize: 26 }}>
          {title}
        </h2>
        {subtitle ? <span className="mx-muted">{subtitle}</span> : null}
        {actions ? (
          <span className="mx-row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            {actions}
          </span>
        ) : null}
      </div>
      <div className="mx-hero__art" aria-hidden="true" />
      <div className="mx-hero__avatar" aria-hidden="true">
        {initials}
      </div>
      <div className="mx-hero__strip">
        {strip.map((s, i) => (
          <span key={i}>
            <Icon name={s.icon} />
            {s.text}
          </span>
        ))}
      </div>
    </section>
  );
}
