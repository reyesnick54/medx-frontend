import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '@medx/app-kit';
import { useCohort } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, PageHeader } from '@medx/ui';
import { SyntheticTag } from '../cohort';
import { resetSettings, updateSettings, useClinicianSettings, type ClinicianSettings } from './store';
import { NS } from './strings';
import './strings';

type Key = keyof ClinicianSettings;

/** /settings — clinician workspace preferences. */
export function SettingsPage() {
  const { t } = useTranslation(NS);
  const s = useClinicianSettings();
  const { locale, setLocale, display, setDisplay } = useApp();
  const cohort = useCohort();
  const clinician = cohort.data?.clinician;
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const id = setTimeout(() => setSaved(false), 1600);
    return () => clearTimeout(id);
  }, [saved]);

  const set = <K extends Key>(key: K, value: ClinicianSettings[K]) => {
    updateSettings({ [key]: value } as Partial<ClinicianSettings>);
    setSaved(true);
  };
  const sel = <K extends Key>(key: K, label: string, options: [ClinicianSettings[K], string][]) => (
    <Row label={label} htmlFor={`set-${key}`}>
      <select id={`set-${key}`} className="cx-select" value={String(s[key])} onChange={(e) => set(key, e.target.value as ClinicianSettings[K])}>
        {options.map(([v, l]) => (
          <option key={String(v)} value={String(v)}>
            {l}
          </option>
        ))}
      </select>
    </Row>
  );
  const sw = (key: Key, label: string) => (
    <Row label={label}>
      <Switch checked={Boolean(s[key])} label={label} onChange={(v) => set(key, v as never)} on={t('on')} off={t('off')} />
    </Row>
  );

  return (
    <div className="cx-stack">
      <PageHeader
        overline={t('overline')}
        title={t('title')}
        actions={
          <>
            <span role="status" aria-live="polite" className="mx-caption" style={{ minWidth: 60, color: 'var(--normal)', fontWeight: 600 }}>
              {saved ? t('saved') : ''}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                resetSettings();
                setSaved(true);
              }}
            >
              {t('reset')}
            </Button>
          </>
        }
      />
      <p className="mx-muted" style={{ margin: 0 }}>
        {t('lede')}
      </p>
      <div className="cx-grid-2" style={{ alignItems: 'start' }}>
        <div className="cx-stack">
          <Card title={t('profile')} actions={<SyntheticTag />}>
            <Static label={t('profileName')} value={clinician?.display_name ?? '—'} />
            <Static label={t('profileSpecialty')} value={clinician?.specialty ?? '—'} />
            <Static label={t('profileClinic')} value={clinician?.clinic ?? '—'} />
            <Static label={t('profileLicence')} value="SCFHS-DEMO-000000 (fictional)" />
            <Static label={t('profileEmail')} value="adel.mansour@medx.example" />
            <p className="mx-caption mx-muted" style={{ margin: '8px 0 0' }}>
              {t('profileManaged')}
            </p>
          </Card>
          <Card title={t('clinical')}>
            {sel('units', t('units'), [
              ['conventional', t('unitsConventional')],
              ['si', t('unitsSi')],
            ])}
            {sel('labReference', t('labReference'), [
              ['medx', t('labMedx')],
              ['local', t('labLocal')],
            ])}
            {sel('defaultChartTab', t('defaultChartTab'), [
              ['overview', t('tabOverview')],
              ['labs', t('tabLabs')],
              ['reported', t('tabReported')],
            ])}
            {sw('showReportedInChart', t('showReported'))}
          </Card>
          <Card title={t('precision')}>
            {sel('minEvidence', t('minEvidence'), [
              ['A', t('evidenceA')],
              ['B', t('evidenceB')],
              ['C', t('evidenceC')],
            ])}
            {sel('weightingPreset', t('weighting'), [
              ['balanced', t('weightBalanced')],
              ['safety', t('weightSafety')],
              ['evidence', t('weightEvidence')],
            ])}
            {sw('includeNutraceuticals', t('includeNutraceuticals'))}
            {sw('includeLifestyle', t('includeLifestyle'))}
            {sw('showHoldAvoid', t('showHoldAvoid'))}
            {sw('pgxAlerts', t('pgxAlerts'))}
          </Card>
          <Card title={t('interactions')}>
            {sel('ixThreshold', t('ixThreshold'), [
              ['major', t('ixMajor')],
              ['moderate', t('ixModerate')],
              ['minor', t('ixMinor')],
            ])}
            {sw('ixFoods', t('ixFoods'))}
            {sw('ixPatientReported', t('ixPatientReported'))}
          </Card>
          <Card title={t('cindy')}>
            {sel('cindyDetail', t('cindyDetail'), [
              ['brief', t('cindyBrief')],
              ['standard', t('cindyStandard')],
              ['detailed', t('cindyDetailed')],
            ])}
            {sel('cindyContext', t('cindyContext'), [
              ['follow', t('cindyFollow')],
              ['all', t('cindyAll')],
            ])}
            {sw('cindySources', t('cindySources'))}
            {sw('cindyDock', t('cindyDock'))}
          </Card>
        </div>
        <div className="cx-stack">
          <Card title={t('display')}>
            <Row label={t('language')} htmlFor="set-language">
              <select id="set-language" className="cx-select" value={locale} onChange={(e) => setLocale(e.target.value as typeof locale)}>
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
            </Row>
            <Row label={t('theme')} htmlFor="set-theme">
              <select
                id="set-theme"
                className="cx-select"
                value={display.theme}
                onChange={(e) =>
                  setDisplay({
                    ...display,
                    theme: e.target.value === 'dark' ? 'dark' : 'light',
                  })
                }
              >
                <option value="light">{t('themeLight')}</option>
                <option value="dark">{t('themeDark')}</option>
              </select>
            </Row>
            <Row label={t('solid')}>
              <Switch checked={display.solid} label={t('solid')} onChange={(v) => setDisplay({ ...display, solid: v })} on={t('on')} off={t('off')} />
            </Row>
            {sel('density', t('density'), [
              ['comfortable', t('densityComfortable')],
              ['compact', t('densityCompact')],
            ])}
            {sel('dateFormat', t('dateFormat'), [
              ['dmy', '15/12/2026'],
              ['mdy', '12/15/2026'],
              ['iso', '2026-12-15'],
            ])}
          </Card>
          <Card title={t('notifications')}>
            {sel('notifyCritical', t('notifyCritical'), [
              ['inapp', t('notifyInApp')],
              ['inapp_sms', t('notifyInAppSms')],
            ])}
            {sel('notifyPatientApp', t('notifyPatientApp'), [
              ['realtime', t('notifyRealtime')],
              ['daily', t('notifyDaily')],
              ['off', t('notifyOff')],
            ])}
            {sw('notifyPreClinic', t('notifyPreClinic'))}
            <Row label={t('digestTime')} htmlFor="set-digest">
              <input id="set-digest" type="time" className="cx-select" value={s.digestTime} onChange={(e) => set('digestTime', e.target.value)} />
            </Row>
          </Card>
          <Card title={t('security')}>
            {sel('sessionTimeout', t('sessionTimeout'), [
              ['15', t('minutes', { n: 15 })],
              ['30', t('minutes', { n: 30 })],
              ['60', t('minutes', { n: 60 })],
            ])}
            {sw('breakGlassReauth', t('breakGlass'))}
            <Static label={t('twoFactor')} value={t('twoFactorValue')} />
            <Static label={t('accessLog')} value={t('accessLogValue')} />
          </Card>
          <Card title={t('integrations')}>
            {(
              [
                ['EHR — FHIR R4', t('connected'), 'normal'],
                ['Laboratory results — HL7 v2', t('connected'), 'normal'],
                ['Genomics laboratory (PGx panels)', t('connected'), 'normal'],
                ['Apple Health · Galaxy Watch · Oura · WHOOP', t('viaApp'), 'info'],
                ['Home devices (BP cuff, glucometer, CoaguChek)', t('viaApp'), 'info'],
                ['Telehealth — LiveKit', t('connected'), 'normal'],
                ['e-Prescribing / pharmacy', t('notConnected'), 'neutral'],
              ] as [string, string, 'normal' | 'info' | 'neutral'][]
            ).map(([name, status, tone]) => (
              <Row key={name} label={name}>
                <span className="cx-wrap">
                  <Badge tone={tone}>{status}</Badge>
                  <Badge tone="warning">{t('synthetic')}</Badge>
                </span>
              </Row>
            ))}
          </Card>
          <Card title={t('about')}>
            <Static label={t('version')} value={`MEDX ${import.meta.env.VITE_MEDX_VERSION ?? 'demo'}`} />
            <Static label={t('mode')} value={t('modeValue')} />
            <Static label={t('apiCore')} value="Pinned commit 6ea9af3f" />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="mx-kv" style={{ gap: 12, minHeight: 48 }}>
      {htmlFor ? (
        <label htmlFor={htmlFor} style={{ color: 'var(--ink)' }}>
          {label}
        </label>
      ) : (
        <span style={{ color: 'var(--ink)' }}>{label}</span>
      )}
      {children}
    </div>
  );
}

function Static({ label, value }: { label: string; value: string }) {
  return (
    <div className="mx-kv">
      <span className="mx-muted">{label}</span>
      <b style={{ textAlign: 'end' }}>{value}</b>
    </div>
  );
}

function Switch({ checked, onChange, label, on, off }: { checked: boolean; onChange: (v: boolean) => void; label: string; on: string; off: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      style={{
        position: 'relative',
        width: 52,
        height: 30,
        borderRadius: 999,
        border: `1px solid ${checked ? 'var(--brand)' : 'var(--line-strong)'}`,
        background: checked ? 'var(--brand)' : 'var(--surface-sunken)',
        cursor: 'pointer',
        flex: 'none',
      }}
    >
      <span className="mx-visually-hidden">{checked ? on : off}</span>
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 3,
          insetInlineStart: checked ? 25 : 3,
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: 'var(--surface-solid)',
          boxShadow: 'var(--shadow-card)',
          transition: 'inset-inline-start 120ms ease',
        }}
      />
    </button>
  );
}
