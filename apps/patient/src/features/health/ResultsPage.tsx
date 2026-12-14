import { DemoBanner, HeaderControls, QueryState, useApp } from '@medx/app-kit';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Card, PageHeader } from '@medx/ui';
import { usingDemoReleased } from './api';
import { DemoDataBadge } from './DemoDataBadge';
import { useReleasedResults } from './queries';
import { NS } from './strings';
import { flagMessageKey, groupResultsByDate } from './utils';

export function ResultsPage() {
  const { t } = useTranslation(NS);
  const { locale, demo } = useApp();
  const query = useReleasedResults();

  return (
    <>
      {demo ? <DemoBanner /> : null}
      <HeaderControls />
      <PageHeader overline={t('resultsOverline')} title={t('resultsTitle')} actions={<DemoDataBadge show={usingDemoReleased()} />} />
      <QueryState query={query} label={t('loadResults')} isEmpty={(d) => groupResultsByDate(d.items).length === 0}>
        {(data) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {groupResultsByDate(data.items).map((group) => (
              <section key={group.dateKey} aria-label={formatDate(new Date(group.dateKey), locale, { day: 'numeric', month: 'long', year: 'numeric' })}>
                <h2 className="mx-h3" style={{ marginBlockEnd: 8 }}>
                  {formatDate(new Date(group.dateKey), locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </h2>
                <ul className="mx-list" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {group.items.map((item) => {
                    const r = item.result!;
                    const flagKey = flagMessageKey(r.flag);
                    return (
                      <li key={item.id}>
                        <Card
                          title={r.display}
                          actions={
                            r.flag && r.flag !== 'normal' ? (
                              <Badge tone={r.flag === 'high' || r.flag === 'low' ? 'warning' : 'normal'}>{r.flag}</Badge>
                            ) : null
                          }
                        >
                          <p className="mx-sm mx-muted" style={{ marginBlockStart: 0 }}>
                            {t('resultsReleased', {
                              date: formatDate(new Date(item.released_at), locale, { day: 'numeric', month: 'short', year: 'numeric' }),
                            })}
                          </p>
                          <dl className="mx-kv">
                            <div>
                              <dt>{t('resultsValue')}</dt>
                              <dd>
                                <bdi>
                                  {r.value} {r.unit}
                                </bdi>
                              </dd>
                            </div>
                            <div>
                              <dt>{t('resultsRange')}</dt>
                              <dd>
                                <bdi>{r.reference_range}</bdi>
                              </dd>
                            </div>
                          </dl>
                          <p className="mx-sm">{t(flagKey)}</p>
                          <p className="mx-sm mx-muted">
                            <strong>{t('resultsAskTeam')}</strong>
                          </p>
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </QueryState>
    </>
  );
}