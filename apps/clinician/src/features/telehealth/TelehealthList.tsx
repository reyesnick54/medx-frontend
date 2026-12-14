import { DemoBanner, HeaderControls, QueryState, useApp } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, LinkButton, PageHeader } from '@medx/ui';
import { formatTelehealthTime } from './format';
import { telehealthQueueStatus, type TelehealthWorklistItem } from './guards';
import { useTelehealthWorklist } from './queries';
import { NS } from './strings';

function statusLabel(item: TelehealthWorklistItem, tw: (k: string) => string): string {
  const s = telehealthQueueStatus(item);
  if (s === 'waiting') return tw('statusWaiting');
  if (s === 'in_progress') return tw('statusInProgress');
  return tw('statusDone');
}

export function TelehealthList() {
  const { i18n } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const { demo } = useApp();
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const query = useTelehealthWorklist();

  return (
    <>
      <HeaderControls />
      {demo ? <DemoBanner /> : null}
      <PageHeader title={tw('pageTitle')} overline={tw('pageOverline')} />
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={tw('noVisits')}>
        {(data) => (
          <Card dense title={tw('listCaption')} actions={data.demoVisitIds ? <Badge tone="info">{tw('demoBadge')}</Badge> : null}>
            <table className="mx-table">
              <thead>
                <tr>
                  <th scope="col">{tw('colTime')}</th>
                  <th scope="col">{tw('colPatient')}</th>
                  <th scope="col">{tw('colReason')}</th>
                  <th scope="col">{tw('colStatus')}</th>
                  <th scope="col">
                    <span className="mx-visually-hidden">{tw('colAction')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.appointment_id}>
                    <td>{formatTelehealthTime(item.start, locale)}</td>
                    <td>{item.patient.display_name}</td>
                    <td>{item.reason}</td>
                    <td>
                      <Badge tone={telehealthQueueStatus(item) === 'done' ? 'neutral' : 'normal'}>{statusLabel(item, tw)}</Badge>
                    </td>
                    <td>
                      {item.visit_id ? (
                        <LinkButton variant="primary" size="sm" icon="video" href={`telehealth/${item.visit_id}`}>
                          {tw('openRoom')}
                        </LinkButton>
                      ) : (
                        <span className="mx-muted mx-sm">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </QueryState>
    </>
  );
}