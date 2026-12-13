import { DemoBanner, HeaderControls, QueryState } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, LinkButton, PageHeader } from '@medx/ui';
import { groupQueueItems, useReviewQueue, type ReviewQueueItemKind } from './reviewQueueSource';
import { NS } from './strings';
import './strings';

function groupLabel(kind: ReviewQueueItemKind, tw: (key: string) => string): string {
  switch (kind) {
    case 'route_decision':
      return tw('groupRouteDecisions');
    case 'finding':
      return tw('groupFindings');
    case 'task':
      return tw('groupTasks');
    default:
      return tw('groupOther');
  }
}

function QueueRow({ item, locale }: { item: import('./reviewQueueSource').ReviewQueueItem; locale: string }) {
  const { t } = useTranslation();
  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.queued_at));
  return (
    <div className="mx-kv">
      <span>
        <b>{item.title}</b>
        <br />
        <span className="mx-caption mx-muted">
          {item.patient.display_name}
          {item.summary ? ` · ${item.summary}` : ''} · {when}
        </span>
      </span>
      <LinkButton size="sm" href={`/approvals/${item.item_id}`}>
        {t('clin.review')}
      </LinkButton>
    </div>
  );
}

export function Approvals() {
  const { t, i18n } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const queueQuery = useReviewQueue();
  const locale = i18n.language === 'ar' ? 'ar' : 'en';

  return (
    <>
      <DemoBanner />
      <PageHeader
        overline={tw('approvalsOverline')}
        title={tw('approvalsTitle')}
        actions={<HeaderControls />}
      />
      <QueryState
        query={queueQuery}
        isEmpty={(data) => data.queue.length === 0}
        empty={t('state.empty')}
        label={tw('approvalsTitle')}
      >
        {(data) => (
          <>
            <h2 className="mx-visually-hidden">{tw('approvalsTitle')}</h2>
            {groupQueueItems(data.queue).map((group) => (
              <Card key={group.kind} dense title={groupLabel(group.kind, tw)} actions={<Badge tone="brand">{group.items.length}</Badge>}>
                <div className="mx-card mx-card--dense">
                  {group.items.map((item) => (
                    <QueueRow key={item.item_id} item={item} locale={locale} />
                  ))}
                </div>
              </Card>
            ))}
          </>
        )}
      </QueryState>
    </>
  );
}