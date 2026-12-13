import type { ReactNode } from 'react';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Chip, HeroCard, Icon, type IconName } from '@medx/ui';
import { useApp } from '@medx/app-kit';
import type { Patient360View } from './types';
import { NS } from './strings';

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

function ageFromBirthDate(birthDate: string | undefined): number | null {
  if (!birthDate) return null;
  const dob = new Date(birthDate);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age;
}

function sexLabel(gender: string | undefined): string {
  if (!gender) return '';
  if (gender === 'male') return 'M';
  if (gender === 'female') return 'F';
  return gender.slice(0, 1).toUpperCase();
}

function lastVisitDate(chart: Patient360View): string | undefined {
  const fromEnc = chart.medical_history.encounters?.[0]?.period?.start;
  if (fromEnc) return fromEnc;
  const tl = chart.patient_timeline.find((e) => e.occurred_at);
  return tl?.occurred_at;
}

export function PatientHero({ chart }: { chart: Patient360View }) {
  const { t } = useTranslation(NS);
  const { locale } = useApp();
  const name = chart.demographics.display_name;
  const age = ageFromBirthDate(chart.demographics.birth_date);
  const sex = sexLabel(chart.demographics.gender);
  const subtitle = [age !== null ? String(age) : null, sex || null].filter(Boolean).join(' · ');
  const synthetic = chart.synthetic_label.toLowerCase().includes('synthetic');
  const conditions = chart.medical_history.conditions ?? [];
  const allergies = chart.allergies ?? [];
  const lastVisit = lastVisitDate(chart);
  const consent = (chart.clinical_evidence as { consent_status?: string }).consent_status;

  const strip: { icon: IconName; text: ReactNode }[] = [
    {
      icon: 'calendar',
      text: chart.demographics.birth_date
        ? `${t('dob')}: ${formatDate(new Date(chart.demographics.birth_date), locale)}`
        : t('dob'),
    },
    {
      icon: 'clock',
      text: lastVisit ? `${t('lastVisit')}: ${formatDate(new Date(lastVisit), locale)}` : t('lastVisit'),
    },
    {
      icon: 'shield',
      text: consent ? `${t('consent')}: ${consent}` : `${t('consent')}: ${t('consentUnknown')}`,
    },
  ];

  return (
    <HeroCard
      label={t('heroLabel')}
      overline={t('overline')}
      title={name}
      subtitle={
        <span className="mx-row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {subtitle ? <span>{subtitle}</span> : null}
          <span className="mx-num mx-muted">
            {t('mrn')}: {chart.patient_id}
          </span>
          {synthetic ? <Badge tone="info">{t('syntheticBadge')}</Badge> : null}
        </span>
      }
      initials={initialsFromName(name)}
      strip={strip}
      actions={
        <>
          {allergies.map((a, i) => (
            <Badge key={`al-${i}`} tone="critical">
              {a.display ?? 'Allergy'}
            </Badge>
          ))}
          {conditions.map((c, i) => (
            <Chip key={`c-${i}`}>{c.display ?? 'Condition'}</Chip>
          ))}
        </>
      }
    />
  );
}