import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DemoBanner, HeaderControls, QueryState, useApp, useCurrentPatient } from '@medx/app-kit';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Card, PageHeader, Tabs } from '@medx/ui';
import { formatDueDateWords } from './dueDate';
import type { InformationRequestBundle, MessageInbox } from './guards';
import { useFollowUpHome, usePatientInbox, useSubmitRequestResponse } from './queries';
import { isMessageRead, markMessageRead } from './readState';
import { NS } from './strings';

function messagePreview(text: string, max = 120): string {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}

function RequestCard({ bundle }: { bundle: InformationRequestBundle }) {
  const { t, i18n } = useTranslation(NS);
  const locale = i18n.language === 'ar' ? 'ar' : 'en';
  const { locale: appLocale } = useApp();
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = useSubmitRequestResponse(bundle.request.request_id);
  const latest = bundle.responses[bundle.responses.length - 1];
  const canCorrect = latest?.status === 'recorded';

  if (bundle.request.status === 'withdrawn') {
    return (
      <Card dense title={messagePreview(bundle.request.patient_visible_wording, 80)}>
        <p className="mx-sm mx-muted">{t('withdrawn')}</p>
      </Card>
    );
  }

  const onSubmit = async (correctionOf?: string) => {
    setError(null);
    try {
      await submit.mutateAsync({ body, correctionOfResponseId: correctionOf ?? null });
      setBody('');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('submitError'));
    }
  };

  return (
    <Card
      dense
      title={bundle.request.patient_visible_wording}
      actions={
        bundle.request.can_respond ? (
          <Badge tone="info">{formatDueDateWords(bundle.request.due_at, locale)}</Badge>
        ) : latest?.status === 'under_review' || latest?.status === 'submitted' ? (
          <Badge tone="normal">{t('statusUnderReview')}</Badge>
        ) : latest?.status === 'recorded' ? (
          <Badge tone="normal">{t('statusRecorded')}</Badge>
        ) : null
      }
    >
      <p className="mx-sm mx-muted">
        <strong>{t('due')}:</strong> {formatDueDateWords(bundle.request.due_at, locale)}
      </p>
      {bundle.responses.map((r) => (
        <blockquote key={r.response_id} className="mx-sm" style={{ marginBlock: 8 }}>
          <p style={{ margin: 0 }}>{r.body}</p>
          <footer className="mx-muted mx-sm">
            {formatDate(new Date(r.submitted_at), appLocale, { dateStyle: 'medium', timeStyle: 'short' })}
          </footer>
        </blockquote>
      ))}
      {bundle.request.can_respond ? (
        <form
          className="mx-stack"
          style={{ marginTop: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            void onSubmit();
          }}
        >
          <label htmlFor={`resp-${bundle.request.request_id}`}>
            {t('responseLabel')}
          </label>
          <textarea
            id={`resp-${bundle.request.request_id}`}
            className="mx-input"
            required
            minLength={2}
            rows={4}
            value={body}
            onChange={(ev) => setBody(ev.target.value)}
            placeholder={t('responsePlaceholder')}
            style={{ minHeight: 44 * 3 }}
          />
          {error ? (
            <p className="mx-sm" role="alert" style={{ color: 'var(--mx-critical)' }}>
              {error}
            </p>
          ) : null}
          <button type="submit" className="mx-btn mx-btn--primary" disabled={submit.isPending} style={{ minHeight: 44 }}>
            {t('respond')}
          </button>
        </form>
      ) : null}
      {canCorrect ? (
        <form
          className="mx-stack"
          style={{ marginTop: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            void onSubmit(latest.response_id);
          }}
        >
          <label htmlFor={`corr-${bundle.request.request_id}`}>
            {t('correct')}
          </label>
          <textarea
            id={`corr-${bundle.request.request_id}`}
            className="mx-input"
            required
            rows={3}
            value={body}
            onChange={(ev) => setBody(ev.target.value)}
            style={{ minHeight: 44 * 2 }}
          />
          {error ? (
            <p className="mx-sm" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="mx-btn" disabled={submit.isPending} style={{ minHeight: 44 }}>
            {t('correct')}
          </button>
        </form>
      ) : null}
    </Card>
  );
}

function InboxBody({ inbox, requests }: { inbox: MessageInbox; requests: InformationRequestBundle[] }) {
  const { t, i18n } = useTranslation(NS);
  const { locale } = useApp();
  const [tab, setTab] = useState<'messages' | 'requests'>('messages');
  const unread = useMemo(
    () => inbox.care_messages.filter((m) => !isMessageRead(m.message_id)).length,
    [inbox.care_messages],
  );

  return (
    <>
      <div className="mx-visually-hidden" role="status" aria-live="polite">
        {unread > 0 ? t('unreadCount', { count: unread }) : null}
      </div>
      <Tabs
        label={t('pageTitle')}
        selected={tab}
        onSelect={(id) => setTab(id as 'messages' | 'requests')}
        items={[
          { id: 'messages', label: unread > 0 ? `${t('tabMessages')} (${unread})` : t('tabMessages') },
          { id: 'requests', label: t('tabRequests') },
        ]}
      />
      {tab === 'messages' ? (
        inbox.care_messages.length === 0 ? (
          <Card dense>
            <p className="mx-sm mx-muted">{t('emptyMessages')}</p>
          </Card>
        ) : (
          <ul className="mx-list" style={{ listStyle: 'none', padding: 0 }}>
            {inbox.care_messages.map((m) => {
              const read = isMessageRead(m.message_id);
              return (
                <li key={m.message_id} style={{ marginBottom: 8 }}>
                  <Link
                    to={`/messages/${m.message_id}`}
                    className="mx-card mx-card--dense"
                    style={{ display: 'block', textDecoration: 'none', minHeight: 44, padding: 12 }}
                    onClick={() => markMessageRead(m.message_id)}
                    aria-label={`${read ? t('read') : t('unread')}: ${messagePreview(m.text_shown, 40)}`}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}>
                      <div>
                        <Badge tone="brand">{t('senderCareTeam')}</Badge>
                        {!read ? <Badge tone="info"> {t('unread')}</Badge> : null}
                        <p className="mx-sm" style={{ margin: '8px 0 0' }} dir={m.layout_direction}>
                          {messagePreview(m.text_shown)}
                        </p>
                      </div>
                      {m.delivered_at ? (
                        <time className="mx-sm mx-muted" dateTime={m.delivered_at}>
                          {formatDate(new Date(m.delivered_at), locale, { dateStyle: 'medium' })}
                        </time>
                      ) : null}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )
      ) : requests.length === 0 ? (
        <Card dense>
          <p className="mx-sm mx-muted">{t('emptyRequests')}</p>
        </Card>
      ) : (
        <div className="mx-stack">
          <h2 className="mx-h3">{t('requestsHeading')}</h2>
          {requests.map((b) => (
            <RequestCard key={b.request.request_id} bundle={b} />
          ))}
        </div>
      )}
    </>
  );
}

export function MessagesPage() {
  const { t } = useTranslation(NS);
  const { demo } = useApp();
  const patient = useCurrentPatient();
  const inboxQuery = usePatientInbox();
  const homeQuery = useFollowUpHome();

  return (
    <>
      <HeaderControls />
      {demo ? <DemoBanner /> : null}
      <PageHeader title={t('pageTitle')} />
      <QueryState query={patient} label={t('pageTitle')}>
        {() => (
          <QueryState query={inboxQuery} label={t('pageTitle')}>
            {(inbox) => (
              <QueryState query={homeQuery} label={t('requestsHeading')}>
                {(home) => (
                  <InboxBody
                    inbox={inbox}
                    requests={home.information_requests.length ? home.information_requests : inbox.information_requests}
                  />
                )}
              </QueryState>
            )}
          </QueryState>
        )}
      </QueryState>
    </>
  );
}