import { DemoBanner, HeaderControls, QueryState } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, PageHeader } from '@medx/ui';
import { formatDateTime } from '../overview/format';
import { useBreakGlassQueueQuery, useHasPolicyAdmin } from './queries';
import { NS } from './strings';

function statusKey(status: string): 'statusJustified' | 'statusNotJustified' | 'statusPending' {
  if (status === 'justified') return 'statusJustified';
  if (status === 'not_justified') return 'statusNotJustified';
  return 'statusPending';
}

export function BreakGlassPage() {
  const { t } = useTranslation(NS);
  const { i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const canPolicy = useHasPolicyAdmin();
  const queueQuery = useBreakGlassQueueQuery();

  if (!canPolicy) {
    return (
      <>
        <DemoBanner />
        <HeaderControls />
        <PageHeader title={t('breakGlassTitle')} overline={t('breakGlassOverline')} />
        <Card dense>
          <p className="mx-muted">{t('noPolicyAdmin')}</p>
        </Card>
      </>
    );
  }

  return (
    <>
      <DemoBanner />
      <HeaderControls />
      <PageHeader title={t('breakGlassTitle')} overline={t('breakGlassOverline')} />
      <p className="mx-sm mx-muted">{t('breakGlassReadOnlyNote')}</p>
      <QueryState query={queueQuery} label={t('breakGlassTitle')}>
        {(data) => (
          <Card dense title={t('breakGlassTitle')}>
            <div className="mx-scroll">
              <table className="mx-table">
                <thead>
                  <tr>
                    <th scope="col">{t('colWhen')}</th>
                    <th scope="col">{t('colUser')}</th>
                    <th scope="col">{t('colPatient')}</th>
                    <th scope="col">{t('colReason')}</th>
                    <th scope="col">{t('colDuration')}</th>
                    <th scope="col">{t('colStatus')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => (
                    <tr key={row.grant_id} id={row.grant_id}>
                      <td className="mx-num">{formatDateTime(row.created_at, locale)}</td>
                      <td>
                        <b>{row.actor_id}</b>
                      </td>
                      <td>
                        <span className="mx-code">{row.patient_id}</span>
                      </td>
                      <td>{row.reason}</td>
                      <td className="mx-num">{formatDateTime(row.expires_at, locale)}</td>
                      <td>
                        <Badge tone={row.review_status === 'pending' ? 'warning' : 'normal'}>{t(statusKey(row.review_status))}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </QueryState>
    </>
  );
}