import { DemoBanner, HeaderControls, QueryState, useApp } from '@medx/app-kit';
import { EvidenceChip } from '@medx/clinical';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Card, PageHeader } from '@medx/ui';
import { usingDemoReleased } from './api';
import { DemoDataBadge } from './DemoDataBadge';
import { useReleasedCarePlans } from './queries';
import { NS } from './strings';
import { filterPatientEvidence } from './utils';

export function CarePlanPage() {
  const { t } = useTranslation(NS);
  const { locale, demo } = useApp();
  const query = useReleasedCarePlans();

  return (
    <>
      {demo ? <DemoBanner /> : null}
      <HeaderControls />
      <PageHeader overline={t('careOverline')} title={t('careTitle')} actions={<DemoDataBadge show={usingDemoReleased()} />} />
      <QueryState query={query} label={t('loadCare')} isEmpty={(d) => d.items.length === 0} empty={t('careEmpty')}>
        {(data) => (
          <ul className="mx-list" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data.items.map((item) => {
              const evidence = filterPatientEvidence(item.evidence);
              const contentLocale = item.locale === 'ar' ? 'ar' : locale === 'ar' ? 'ar' : 'en';
              return (
                <li key={item.id}>
                  <Card
                    title={item.title}
                    actions={<Badge tone="brand">{item.kind.replace(/_/g, ' ')}</Badge>}
                  >
                    <p className="mx-sm mx-muted" style={{ marginBlockStart: 0 }}>
                      {t('careReleasedBy', { name: item.released_by.display_name })}{' '}
                      {t('careReleasedAt', {
                        date: formatDate(new Date(item.released_at), locale, { day: 'numeric', month: 'long', year: 'numeric' }),
                      })}
                    </p>
                    <p className="mx-sm mx-muted">
                      <Badge tone="normal">{item.locale === 'ar' ? 'العربية' : 'English'}</Badge>
                    </p>
                    <div lang={contentLocale === 'ar' ? 'ar' : 'en'} dir={contentLocale === 'ar' ? 'rtl' : 'ltr'}>
                      {item.sections.map((s) => (
                        <section key={s.heading} style={{ marginBlockEnd: 12 }}>
                          <h3 className="mx-h4">{s.heading}</h3>
                          <p className="mx-sm" style={{ whiteSpace: 'pre-wrap' }}>
                            {s.body}
                          </p>
                        </section>
                      ))}
                    </div>
                    {evidence.length > 0 ? (
                      <div className="mx-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                        {evidence.map((e) => (
                          <EvidenceChip key={e.id} evidence={{ id: e.id, tier: e.tier as 1 | 2 | 3 | 4 | 5, title: e.title, href: e.url ?? undefined }} />
                        ))}
                      </div>
                    ) : null}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </QueryState>
    </>
  );
}