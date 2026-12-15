import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useCohort, type PatientSummary, type ReportCategory } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Avatar, Icon, type IconName } from '@medx/ui';
import { NS } from './strings';
import './strings';
import './cohort.css';

export const CATEGORY_ICON: Record<ReportCategory, IconName> = {
  food: 'drop',
  sleep: 'bed',
  fitness: 'activity',
  wellness: 'heart',
  lifestyle: 'sparkle',
  work: 'clock',
  symptom: 'alert',
  vitals: 'stethoscope',
};

export const SOURCE_ICON: Record<string, IconName> = {
  bloodwork: 'flask',
  dna: 'dna',
  medications: 'pill',
  vitals: 'stethoscope',
  nutrition: 'drop',
  lifestyle: 'sparkle',
  work: 'clock',
  sleep: 'bed',
  fitness: 'activity',
  wellness: 'heart',
  notes: 'file',
};

export function RiskTag({ level }: { level: PatientSummary['risk']['level'] }) {
  const { t } = useTranslation(NS);
  const label = level === 'high' ? t('riskHigh') : level === 'moderate' ? t('riskModerate') : t('riskLow');
  return (
    <span className={`cx-risk cx-risk--${level}`}>
      <i aria-hidden="true" />
      {label}
    </span>
  );
}

export function SyntheticTag() {
  const { t } = useTranslation(NS);
  return (
    <span className="cx-synthetic">
      <Icon name="shield" size={14} />
      {t('synthetic')}
    </span>
  );
}

/**
 * Toggle row of the cohort's patients. Either links (hrefFor) or buttons (onSelect).
 */
export function PatientSwitcher({
  selected,
  hrefFor,
  onSelect,
  extra,
}: {
  selected: string | null;
  hrefFor?: (id: string) => string;
  onSelect?: (id: string) => void;
  extra?: ReactNode;
}) {
  const { t } = useTranslation(NS);
  const cohort = useCohort();
  const patients = cohort.data?.patients ?? [];
  return (
    <nav className="cx-switcher" aria-label={t('switcherLabel')}>
      {extra}
      {patients.map((p) => {
        const body = (
          <>
            <Avatar initials={p.initials} />
            <span>
              {p.display_name}
              <small>
                {p.age} · {p.tags.slice(0, 2).join(' · ')}
              </small>
            </span>
          </>
        );
        return hrefFor ? (
          <Link key={p.id} to={hrefFor(p.id)} className="cx-switch" aria-current={p.id === selected ? 'true' : undefined}>
            {body}
          </Link>
        ) : (
          <button key={p.id} type="button" className="cx-switch" aria-pressed={p.id === selected} onClick={() => onSelect?.(p.id)}>
            {body}
          </button>
        );
      })}
    </nav>
  );
}
