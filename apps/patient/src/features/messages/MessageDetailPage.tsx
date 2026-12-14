import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DemoBanner, HeaderControls, QueryState, useApp, useCurrentPatient } from '@medx/app-kit';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Card, PageHeader } from '@medx/ui';
import { useMessageDeliveries, usePatientInbox } from './queries';
import { markMessageRead } from './readState';
import { NS } from './strings';

export function MessageDetailPage() {
  const { messageId } = useParams<{ messageId: string }>();
  const { t } = useTranslation(NS);
  const { locale, demo } = useApp();
  const patient = useCurrentPatient();
  const inbox = usePatientInbox();
  const deliveries = useMessageDeliveries(messageId);

  useEffect(() => {
    if (messageId) markMessageRead(messageId);
  }, [messageId]);

  const message = inbox.data?.care_messages.find((m) => m.message_id === messageId);

  return (
    <>
      <HeaderControls />
      {demo ? <DemoBanner /> : null}
      <PageHeader
        title={t('messageFrom')}
        actions={
          <Link to="/messages" className="mx-btn mx-btn--ghost" style={{ minHeight: 44 }}>
            {t('backToInbox')}
          </Link>
        }
      />
      <QueryState query={patient}>
        {() => (
          <QueryState query={inbox}>
            {() =>
              !message ? (
                <div className="mx-card mx-card--dense" role="alert">
                  <p className="mx-sm mx-muted">{t('emptyMessages')}</p>
                </div>
              ) : (
                <div className="mx-stack">
                  <Card
                    dense
                    title={t('senderCareTeam')}
                    actions={
                      message.delivered_at ? (
                        <time dateTime={message.delivered_at}>
                          {t('deliveredAt', {
                            when: formatDate(new Date(message.delivered_at), locale, {
                              dateStyle: 'full',
                              timeStyle: 'short',
                            }),
                          })}
                        </time>
                      ) : null
                    }
                  >
                    <p dir={message.layout_direction} style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                      {message.text_shown}
                    </p>
                    {message.used_fallback ? (
                      <p className="mx-sm mx-muted" style={{ marginTop: 12 }}>
                        {t('languageFallback')}
                      </p>
                    ) : null}
                    <p className="mx-sm" style={{ marginTop: 12 }}>
                      <Badge tone="normal">{message.episode_phase_label}</Badge>
                    </p>
                  </Card>
                  <QueryState query={deliveries} label={t('deliveryHistory')}>
                    {(history) =>
                      history.deliveries.length === 0 ? null : (
                        <Card dense title={t('deliveryHistory')}>
                          <ul className="mx-list">
                            {history.deliveries.map((d) => (
                              <li key={d.delivery_id}>
                                <time dateTime={d.delivered_at}>
                                  {formatDate(new Date(d.delivered_at), locale, { dateStyle: 'medium', timeStyle: 'short' })}
                                </time>
                                <span className="mx-sm mx-muted"> · {d.language_shown}</span>
                                {d.used_fallback ? (
                                  <span className="mx-sm mx-muted"> — {t('languageFallback')}</span>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        </Card>
                      )
                    }
                  </QueryState>
                  <p className="mx-sm mx-muted">{t('askCareTeam')}</p>
                </div>
              )
            }
          </QueryState>
        )}
      </QueryState>
    </>
  );
}