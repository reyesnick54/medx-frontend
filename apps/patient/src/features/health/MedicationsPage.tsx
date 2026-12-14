import { DemoBanner, HeaderControls, QueryState, useApp } from '@medx/app-kit';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Card, LinkButton, PageHeader } from '@medx/ui';
import { usingDemoMedications } from './api';
import { DemoDataBadge } from './DemoDataBadge';
import { useMyMedications } from './queries';
import { SupplementForm } from './SupplementForm';
import { NS } from './strings';

function routeLabel(route: string, t: (k: string) => string, locale: string) {
  if (route === 'oral' && locale.startsWith('en')) return t('medsRouteOral');
  return route;
}

export function MedicationsPage() {
  const { t } = useTranslation(NS);
  const { locale, demo } = useApp();
  const query = useMyMedications();
  const dateFmt = { weekday: undefined as undefined, day: 'numeric' as const, month: 'long' as const, year: 'numeric' as const };

  return (
    <>
      {demo ? <DemoBanner /> : null}
      <HeaderControls />
      <PageHeader
        overline={t('medsOverline')}
        title={t('medsTitle')}
        actions={<DemoDataBadge show={usingDemoMedications()} />}
      />
      <QueryState query={query} label={t('loadMeds')} isEmpty={(d) => d.items.length === 0}>
        {(data) => (
          <>
            <p className="mx-sm mx-muted">
              {data.last_reconciled_at
                ? t('medsReconciled', { date: formatDate(new Date(data.last_reconciled_at), locale, dateFmt) })
                : t('medsReconciledUnknown')}
            </p>
            <ul className="mx-list" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {data.items.map((med) => (
                <li key={`${med.name}-${med.dose}`}>
                  <Card title={med.name} actions={<Badge tone="brand">{med.dose}</Badge>}>
                    <dl className="mx-kv">
                      <div>
                        <dt>{t('medsWhen')}</dt>
                        <dd>{med.frequency}</dd>
                      </div>
                      <div>
                        <dt>{t('medsHow')}</dt>
                        <dd>
                          {routeLabel(med.route, t, locale)} · {med.instructions}
                        </dd>
                      </div>
                      {med.since ? (
                        <div>
                          <dt>{t('medsSince')}</dt>
                          <dd>{formatDate(new Date(med.since), locale, { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
                        </div>
                      ) : null}
                    </dl>
                  </Card>
                </li>
              ))}
            </ul>
            <Card>
              <p style={{ margin: 0 }} className="mx-sm">
                {t('medsWrong')}{' '}
                <LinkButton variant="ghost" size="sm" href="messages">
                  {t('medsTellTeam')}
                </LinkButton>
              </p>
            </Card>
            <SupplementForm />
          </>
        )}
      </QueryState>
    </>
  );
}