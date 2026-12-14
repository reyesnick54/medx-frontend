import { useState } from 'react';
import { DemoBanner, HeaderControls, QueryState, useApp, useCurrentPatient } from '@medx/app-kit';
import { formatDate, useTranslation } from '@medx/i18n';
import { Card, PageHeader } from '@medx/ui';
import { useContributions, useSubmitContribution } from './queries';
import { NS } from './strings';

export function SupportPage() {
  const { t } = useTranslation(NS);
  const { locale, demo } = useApp();
  const patient = useCurrentPatient();
  const contributions = useContributions();
  const submit = useSubmitContribution();
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const onShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);
    try {
      await submit.mutateAsync(notes);
      setNotes('');
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('submitError'));
    }
  };

  return (
    <>
      <HeaderControls />
      {demo ? <DemoBanner /> : null}
      <PageHeader title={t('supportTitle')} />
      <p className="mx-sm mx-muted">{t('supportIntro')}</p>
      <div className="mx-stack">
        <Card dense title={t('contactCareTeam')}>
          <p className="mx-sm" style={{ margin: 0 }}>
            {t('contactDetail')}
          </p>
        </Card>
        <Card dense title={t('emergencyTitle')}>
          <p className="mx-sm" style={{ margin: 0 }}>
            {t('emergencyBody')}
          </p>
        </Card>
        <Card dense title={t('shareHeading')}>
          <QueryState query={patient}>
            {() => (
              <form className="mx-stack" onSubmit={onShare}>
                <label htmlFor="share-notes">
                  {t('shareLabel')}
                </label>
                <textarea
                  id="share-notes"
                  className="mx-input"
                  required
                  rows={4}
                  value={notes}
                  onChange={(ev) => setNotes(ev.target.value)}
                  placeholder={t('sharePlaceholder')}
                  style={{ minHeight: 44 * 3 }}
                />
                {error ? (
                  <p role="alert" className="mx-sm" style={{ color: 'var(--mx-critical)' }}>
                    {error}
                  </p>
                ) : null}
                {sent ? (
                  <p role="status" className="mx-sm">
                    {t('shareSent')}
                  </p>
                ) : null}
                <button type="submit" className="mx-btn mx-btn--primary" disabled={submit.isPending} style={{ minHeight: 44 }}>
                  {t('shareSubmit')}
                </button>
              </form>
            )}
          </QueryState>
        </Card>
        <QueryState query={contributions}>
          {(list) =>
            list.length === 0 ? null : (
              <Card dense title={t('pastContributions')}>
                <ul className="mx-list">
                  {list.map((c) => (
                    <li key={c.contribution_id}>
                      <time dateTime={c.occurred_at}>
                        {formatDate(new Date(c.occurred_at), locale, { dateStyle: 'medium' })}
                      </time>
                      <p className="mx-sm" style={{ margin: '4px 0 0' }}>
                        {c.symptom_diary?.notes ?? c.contribution_type}
                      </p>
                    </li>
                  ))}
                </ul>
              </Card>
            )
          }
        </QueryState>
      </div>
    </>
  );
}