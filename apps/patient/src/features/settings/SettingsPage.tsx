import { useMemo, useState, type CSSProperties } from 'react';
import { DemoBanner, HeaderControls, QueryState, useApp, useCurrentPatient } from '@medx/app-kit';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Card, PageHeader } from '@medx/ui';
import { summarizeConsentChange } from './consentSummary';
import type { ConsentGrantRow } from './guards';
import {
  fetchConsentFhir,
  useAccessLog,
  useConsentGrants,
  useCreateConsentGrant,
  useRevokeConsentGrant,
  useSaveChannelConsent,
  useSaveLanguagePreference,
  useSaveRoutineWindow,
} from './queries';
import { NS } from './strings';

const fieldStyle: CSSProperties = {
  width: '100%',
  minHeight: 44,
  padding: '10px 12px',
  borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--line-strong)',
  background: 'var(--surface-solid)',
  font: 'inherit',
};

function categoryLabel(t: (k: string) => string, id: string): string {
  const map: Record<string, string> = {
    clinical: t('catClinical'),
    labs: t('catLabs'),
    imaging: t('catImaging'),
    genomics: t('catGenomics'),
    devices: t('catDevices'),
  };
  return map[id] ?? id;
}

function purposeLabel(t: (k: string) => string, id: string): string {
  const map: Record<string, string> = {
    treatment: t('purposeTreatment'),
    care_coordination: t('purposeCoordination'),
    research: t('purposeResearch'),
    payer: t('purposePayer'),
    education: t('purposeEducation'),
  };
  return map[id] ?? id;
}

export function SettingsPage() {
  const { t, i18n } = useTranslation(NS);
  const localeKey = i18n.language === 'ar' ? 'ar' : 'en';
  const { locale, demo, api } = useApp();
  const patient = useCurrentPatient();
  const grants = useConsentGrants();
  const accessLog = useAccessLog();
  const saveLang = useSaveLanguagePreference();
  const saveQuiet = useSaveRoutineWindow();
  const saveChannels = useSaveChannelConsent();
  const createGrant = useCreateConsentGrant();
  const revokeGrant = useRevokeConsentGrant();

  const [quietLabel, setQuietLabel] = useState('Evening quiet hours');
  const [quietStart, setQuietStart] = useState('21:00');
  const [quietEnd, setQuietEnd] = useState('07:00');
  const [channels, setChannels] = useState({ in_app: true, sms: false, email: true });
  const [granteeRef, setGranteeRef] = useState('');
  const [granteeType, setGranteeType] = useState('person');
  const [categories, setCategories] = useState<string[]>(['clinical']);
  const [purposes, setPurposes] = useState<string[]>(['treatment']);
  const [validTo, setValidTo] = useState('');
  const [pending, setPending] = useState<{ action: 'grant' | 'revoke'; summary: string; grantId?: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categoryOptions = useMemo(
    () => ['clinical', 'labs', 'imaging', 'genomics', 'devices'] as const,
    [],
  );
  const purposeOptions = useMemo(
    () => ['treatment', 'care_coordination', 'research', 'payer', 'education'] as const,
    [],
  );

  const toggle = (list: string[], id: string, set: (v: string[]) => void) => {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const grantSummary = pending?.summary ?? '';

  return (
    <>
      <HeaderControls />
      {demo ? <DemoBanner /> : null}
      <PageHeader title={t('pageTitle')} />
      <QueryState query={patient}>
        {() => (
          <div className="mx-stack">
            <Card dense title={t('languageHeading')}>
              <p className="mx-sm mx-muted">{t('languageHelp')}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`mx-btn${locale === 'en' ? ' mx-btn--primary' : ''}`}
                  style={{ minHeight: 44 }}
                  onClick={() => void saveLang.mutateAsync('en')}
                >
                  {t('languageEnglish')}
                </button>
                <button
                  type="button"
                  className={`mx-btn${locale === 'ar' ? ' mx-btn--primary' : ''}`}
                  style={{ minHeight: 44 }}
                  onClick={() => void saveLang.mutateAsync('ar')}
                >
                  {t('languageArabic')}
                </button>
              </div>
            </Card>

            <Card dense title={t('remindersHeading')}>
              <form
                className="mx-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  setError(null);
                  void saveQuiet
                    .mutateAsync({ label: quietLabel, window_start: quietStart, window_end: quietEnd })
                    .then(() => setNotice(t('saved')))
                    .catch(() => setError(t('error')));
                }}
              >
                <label htmlFor="quiet-label">
                  {t('quietHoursLabel')}
                </label>
                <input id="quiet-label" style={fieldStyle} value={quietLabel} onChange={(e) => setQuietLabel(e.target.value)} />
                <label htmlFor="quiet-start">
                  {t('quietStart')}
                </label>
                <input id="quiet-start" type="time" style={fieldStyle} value={quietStart} onChange={(e) => setQuietStart(e.target.value)} />
                <label htmlFor="quiet-end">
                  {t('quietEnd')}
                </label>
                <input id="quiet-end" type="time" style={fieldStyle} value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} />
                <button type="submit" className="mx-btn mx-btn--primary" style={{ minHeight: 44 }}>
                  {t('saveQuietHours')}
                </button>
              </form>
              <form
                className="mx-stack"
                style={{ marginTop: 16 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  const chosen = [
                    ...(channels.in_app ? ['in_app'] : []),
                    ...(channels.sms ? ['sms'] : []),
                    ...(channels.email ? ['email'] : []),
                  ];
                  void saveChannels
                    .mutateAsync(chosen)
                    .then(() => setNotice(t('saved')))
                    .catch(() => setError(t('error')));
                }}
              >
                <fieldset>
                  <legend>{t('channelsHeading')}</legend>
                  {(
                    [
                      ['in_app', t('channelInApp'), channels.in_app],
                      ['sms', t('channelSms'), channels.sms],
                      ['email', t('channelEmail'), channels.email],
                    ] as const
                  ).map(([key, label, checked]) => (
                    <label key={key} style={{ display: 'flex', gap: 8, alignItems: 'center', minHeight: 44 }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setChannels((c) => ({ ...c, [key]: !c[key as keyof typeof channels] }))
                        }
                      />
                      {label}
                    </label>
                  ))}
                </fieldset>
                <button type="submit" className="mx-btn" style={{ minHeight: 44 }}>
                  {t('saveChannels')}
                </button>
              </form>
            </Card>

            <Card dense title={t('consentHeading')}>
              <p className="mx-sm mx-muted">{t('consentHelp')}</p>
              <form
                className="mx-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!granteeRef.trim()) return;
                  const summary = summarizeConsentChange({
                    action: 'grant',
                    granteeRef: granteeRef.trim(),
                    categories,
                    purposes,
                    validTo: validTo || null,
                    locale: localeKey,
                    labelCategory: (id) => categoryLabel(t, id),
                    labelPurpose: (id) => purposeLabel(t, id),
                  });
                  setPending({ action: 'grant', summary });
                }}
              >
                <label htmlFor="grantee-ref">{t('granteeRef')}</label>
                <input id="grantee-ref" required style={fieldStyle} value={granteeRef} onChange={(e) => setGranteeRef(e.target.value)} />
                <label htmlFor="grantee-type">{t('granteeType')}</label>
                <select id="grantee-type" style={fieldStyle} value={granteeType} onChange={(e) => setGranteeType(e.target.value)}>
                  <option value="person">{t('granteePerson')}</option>
                  <option value="organisation">{t('granteeOrg')}</option>
                  <option value="app">{t('granteeApp')}</option>
                  <option value="research_study">{t('granteeStudy')}</option>
                </select>
                <p className="mx-sm">{t('categories')}</p>
                {categoryOptions.map((c) => (
                  <label key={c} style={{ display: 'flex', gap: 8, minHeight: 44 }}>
                    <input
                      type="checkbox"
                      checked={categories.includes(c)}
                      onChange={() => toggle(categories, c, setCategories)}
                    />
                    {categoryLabel(t, c)}
                  </label>
                ))}
                <p className="mx-sm">{t('purposes')}</p>
                {purposeOptions.map((p) => (
                  <label key={p} style={{ display: 'flex', gap: 8, minHeight: 44 }}>
                    <input
                      type="checkbox"
                      checked={purposes.includes(p)}
                      onChange={() => toggle(purposes, p, setPurposes)}
                    />
                    {purposeLabel(t, p)}
                  </label>
                ))}
                <label htmlFor="valid-to">{t('validTo')}</label>
                <input id="valid-to" type="date" style={fieldStyle} value={validTo} onChange={(e) => setValidTo(e.target.value)} />
                <button type="submit" className="mx-btn mx-btn--primary" style={{ minHeight: 44 }}>
                  {t('addGrant')}
                </button>
              </form>

              <QueryState query={grants}>
                {(data) => (
                  <ul className="mx-list" style={{ marginTop: 16 }}>
                    {data.grants.map((g: ConsentGrantRow) => (
                      <li key={g.grant_id}>
                        <strong>{g.grantee.ref}</strong> — {g.status}
                        {g.status === 'active' ? (
                          <>
                            <button
                              type="button"
                              className="mx-btn mx-btn--danger"
                              style={{ minHeight: 44, marginInlineStart: 8 }}
                              onClick={() => {
                                const summary = summarizeConsentChange({
                                  action: 'revoke',
                                  granteeRef: g.grantee.ref,
                                  categories: g.categories,
                                  purposes: g.purposes,
                                  locale: localeKey,
                                  labelCategory: (id) => categoryLabel(t, id),
                                  labelPurpose: (id) => purposeLabel(t, id),
                                });
                                setPending({ action: 'revoke', summary, grantId: g.grant_id });
                              }}
                            >
                              {t('revokeGrant')}
                            </button>
                            <button
                              type="button"
                              className="mx-btn mx-btn--ghost"
                              style={{ minHeight: 44, marginInlineStart: 8 }}
                              onClick={async () => {
                                const patientId = patient.data?.patient_id;
                                if (!patientId) return;
                                const bundle = await fetchConsentFhir(api, g.grant_id, patientId);
                                const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `${g.grant_id}-consent.fhir.json`;
                                a.click();
                                URL.revokeObjectURL(url);
                              }}
                            >
                              {t('downloadFhir')}
                            </button>
                          </>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </QueryState>
            </Card>

            <Card dense title={t('accessLogHeading')}>
              <p className="mx-sm mx-muted">{t('accessLogHelp')}</p>
              <QueryState query={accessLog}>
                {(log) => (
                  <table className="mx-table">
                    <thead>
                      <tr>
                        <th scope="col">{t('accessLogHeading')}</th>
                        <th scope="col">{t('purposes')}</th>
                        <th scope="col">{t('granteeType')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {log.entries.map((e) => (
                        <tr key={e.entry_id}>
                          <td>
                            <time dateTime={e.occurred_at}>
                              {formatDate(new Date(e.occurred_at), locale, { dateStyle: 'medium', timeStyle: 'short' })}
                            </time>
                            {e.break_glass ? (
                              <Badge tone="critical"> {t('breakGlass')}</Badge>
                            ) : (
                              <Badge tone="normal"> {t('normalAccess')}</Badge>
                            )}
                          </td>
                          <td>{purposeLabel(t, e.purpose)}</td>
                          <td>
                            <bdi>{e.accessor_actor_id}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </QueryState>
            </Card>

            {pending ? (
              <div className="mx-card" role="dialog" aria-modal="true" aria-labelledby="consent-confirm-title">
                <h2 id="consent-confirm-title" className="mx-h3">
                  {pending.action === 'grant' ? t('confirmGrant') : t('confirmRevoke')}
                </h2>
                <p>{grantSummary}</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="mx-btn mx-btn--primary"
                    style={{ minHeight: 44 }}
                    onClick={() => {
                      const run =
                        pending.action === 'grant'
                          ? createGrant.mutateAsync({
                              grantee_type: granteeType,
                              grantee_ref: granteeRef.trim(),
                              categories,
                              purposes,
                              valid_to: validTo || null,
                            })
                          : revokeGrant.mutateAsync(pending.grantId!);
                      void run
                        .then(() => {
                          setPending(null);
                          setNotice(t('saved'));
                        })
                        .catch(() => setError(t('error')));
                    }}
                  >
                    {pending.action === 'grant' ? t('confirmGrant') : t('confirmRevoke')}
                  </button>
                  <button type="button" className="mx-btn" style={{ minHeight: 44 }} onClick={() => setPending(null)}>
                    {t('cancel')}
                  </button>
                </div>
              </div>
            ) : null}

            {notice ? (
              <p role="status" className="mx-sm">
                {notice}
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="mx-sm">
                {error}
              </p>
            ) : null}
          </div>
        )}
      </QueryState>
    </>
  );
}