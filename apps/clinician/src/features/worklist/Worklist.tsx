import { useState } from 'react';
import { DemoBanner, HeaderControls, QueryState, useApp } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import {
  Avatar,
  Badge,
  Card,
  Icon,
  IconButton,
  LinkButton,
  PageHeader,
  QuickActions,
  RailSection,
  SearchField,
  StatTiles,
  Tabs,
} from '@medx/ui';
import { useReviewQueue } from './reviewQueueSource';
import { NS, strings } from './strings';
import './strings';
import { useWorklist, type WorklistItem, type WorklistItemStatus } from './worklistSource';
import {
  clinicianGreetingName,
  filterTabCount,
  filterWorklistItems,
  flagSeverityToTone,
  formatOverlineDate,
  formatWorklistTime,
  criticalResultRows,
  nextTelehealthItem,
  patientInitials,
  statusToTone,
  type WorklistFilter,
} from './worklistUtils';

function statusLabel(status: WorklistItemStatus, tw: (k: string) => string): string {
  const map: Record<WorklistItemStatus, string> = {
    scheduled: tw('statusScheduled'),
    checked_in: tw('statusCheckedIn'),
    in_room: tw('statusInRoom'),
    telehealth_waiting: tw('statusTelehealthWaiting'),
    completed: tw('statusCompleted'),
    cancelled: tw('statusCancelled'),
  };
  return map[status];
}

function WorklistRows({ items, locale }: { items: WorklistItem[]; locale: string }) {
  const { t } = useTranslation();
  const { t: tw } = useTranslation(NS);

  if (!items.length) {
    return <p className="mx-sm mx-muted">{tw('emptyWorklist')}</p>;
  }

  return (
    <table className="mx-table">
      <thead>
        <tr>
          <th scope="col">{t('clin.time')}</th>
          <th scope="col">{t('clin.patient')}</th>
          <th scope="col">{t('clin.reason')}</th>
          <th scope="col">{t('clin.flags')}</th>
          <th scope="col">{t('clin.status')}</th>
          <th scope="col">
            <span className="mx-visually-hidden">{t('clin.action')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((r) => (
          <tr key={r.appointment_id}>
            <td className="mx-num" style={{ whiteSpace: 'nowrap' }}>
              <b>{formatWorklistTime(r.start, locale)}</b>
            </td>
            <td>
              <span className="mx-row" style={{ gap: 10 }}>
                <Avatar initials={patientInitials(r.patient.display_name)} tone="accent" />
                <span>
                  <b>{r.patient.display_name}</b>
                  <br />
                  <span className="mx-muted">
                    {r.patient.age} {r.patient.sex} ·{' '}
                    <span className="mx-code" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                      {r.patient.mrn}
                    </span>
                  </span>
                </span>
              </span>
            </td>
            <td>{r.reason}</td>
            <td>
              <span className="mx-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                {r.flags.map((f) => (
                  <Badge key={`${f.kind}-${f.label}`} tone={flagSeverityToTone(f)} icon={f.kind === 'draft_ready' ? 'sparkle' : undefined}>
                    {f.label}
                  </Badge>
                ))}
              </span>
            </td>
            <td>
              <Badge tone={statusToTone(r.status)}>{statusLabel(r.status, tw)}</Badge>
            </td>
            <td style={{ textAlign: 'end' }}>
              <LinkButton size="sm" href={`/patients/${r.patient.id}`} aria-label={`${t('clin.open')} ${r.patient.display_name}`}>
                {t('clin.open')}
              </LinkButton>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function WorklistContent() {
  const { t } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const { locale } = useApp();
  const uiLocale = locale === 'ar' ? 'ar-SA' : 'en-GB';
  const [filter, setFilter] = useState<WorklistFilter>('all');
  const worklistQuery = useWorklist();

  return (
    <QueryState query={worklistQuery} isEmpty={(d) => d.worklist.items.length === 0} empty={tw('emptyWorklist')} label={t('clin.worklist')}>
      {({ worklist, demoSchedule }) => {
        const rows = filterWorklistItems(worklist.items, filter);
        const greetingName = clinicianGreetingName(worklist.clinician.display_name);
        const tab = (id: WorklistFilter, labelKey: keyof typeof strings.en) => ({
          id,
          label: tw('tabCount', { label: tw(labelKey), count: filterTabCount(worklist.items, id) }),
        });

        return (
          <>
            {demoSchedule ? (
              <div role="note" className="mx-badge mx-badge--info" style={{ alignSelf: 'flex-start' }}>
                <Icon name="help" />
                {tw('demoSchedule')}
              </div>
            ) : null}
            <PageHeader
              overline={tw('locationOverline', { date: formatOverlineDate(worklist.date, uiLocale) })}
              title={t('clin.greeting', { name: greetingName })}
              actions={
                <HeaderControls
                  extra={
                    <>
                      <LinkButton variant="primary" icon="plus" href="#new">
                        {t('clin.newEncounter')}
                      </LinkButton>
                      <IconButton icon="bell" label={t('notifications')} />
                    </>
                  }
                />
              }
            />
            <StatTiles
              large
              items={[
                { label: t('clin.patientsToday'), value: worklist.counts.total },
                { label: t('clin.drafts'), value: worklist.counts.drafts_pending },
                { label: t('clin.critical'), value: worklist.counts.critical_results },
                { label: t('clin.telehealth'), value: worklist.counts.telehealth },
              ]}
            />
            <QuickActions
              label={t('qa.label')}
              items={[
                { id: 'note', icon: 'file', label: tw('qaNewNote'), href: '#note' },
                { id: 'order', icon: 'flask', label: tw('qaOrder'), href: '#order' },
                { id: 'rx', icon: 'pill', label: tw('qaPrescribe'), href: '#rx' },
                { id: 'refer', icon: 'users', label: tw('qaRefer'), href: '#refer' },
                { id: 'tele', icon: 'video', label: t('cnav.telehealth'), href: 'telehealth' },
                { id: 'more', icon: 'more', label: t('qa.more'), href: '#more' },
              ]}
            />
            <Card
              dense
              title={t('clin.worklist')}
              actions={
                <Tabs
                  label={t('clin.worklist')}
                  selected={filter}
                  onSelect={(id) => setFilter(id as WorklistFilter)}
                  items={[
                    tab('all', 'filterAll'),
                    tab('clinic', 'filterClinic'),
                    tab('telehealth', 'filterTelehealth'),
                    tab('flagged', 'filterFlagged'),
                  ]}
                />
              }
            >
              <div className="mx-scroll" role="tabpanel">
                <WorklistRows items={rows} locale={uiLocale} />
              </div>
            </Card>
          </>
        );
      }}
    </QueryState>
  );
}

export function Worklist() {
  return (
    <>
      <DemoBanner />
      <WorklistContent />
    </>
  );
}

export function WorklistRail() {
  const { t } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const { locale } = useApp();
  const uiLocale = locale === 'ar' ? 'ar-SA' : 'en-GB';
  const queueQuery = useReviewQueue();
  const worklistQuery = useWorklist();

  return (
    <>
      <SearchField label={t('clin.search')} placeholder={t('clin.search')} />
      <QueryState query={queueQuery} isEmpty={(d) => d.queue.length === 0} label={t('clin.approvals')}>
        {(queue) => {
          const top = [...queue.queue].sort((a, b) => new Date(b.queued_at).getTime() - new Date(a.queued_at).getTime()).slice(0, 3);
          return (
            <RailSection
              title={t('clin.approvals')}
              action={<Badge tone="brand">{t('clin.waiting', { count: queue.queue.length })}</Badge>}
            >
              <div className="mx-card mx-card--dense">
                {top.map((a) => (
                  <div key={a.item_id} className="mx-kv">
                    <span>
                      <b>{a.title}</b>
                      <br />
                      <span className="mx-caption mx-muted">{tw('railWho', { title: a.patient.display_name, who: a.summary ?? a.kind })}</span>
                    </span>
                    <LinkButton size="sm" href={`/approvals/${a.item_id}`}>
                      {t('clin.review')}
                    </LinkButton>
                  </div>
                ))}
              </div>
            </RailSection>
          );
        }}
      </QueryState>
      <QueryState query={worklistQuery} label={t('clin.critical')}>
        {({ worklist }) => {
          const critical = criticalResultRows(worklist);
          return (
            <RailSection title={t('clin.critical')}>
              <div className="mx-card mx-card--dense">
                {critical.length === 0 ? (
                  <span className="mx-caption mx-muted">{t('state.empty')}</span>
                ) : (
                  critical.map((c) => (
                    <div key={`${c.patientId}-${c.label}`} className="mx-kv">
                      <span>
                        <b>{c.patientName}</b>
                        <br />
                        <span className="mx-caption mx-muted">{c.label}</span>
                      </span>
                      <Badge tone="critical">{c.label}</Badge>
                    </div>
                  ))
                )}
              </div>
            </RailSection>
          );
        }}
      </QueryState>
      <QueryState query={worklistQuery} label={t('clin.nextTelehealth')}>
        {({ worklist }) => {
          const next = nextTelehealthItem(worklist);
          return (
            <RailSection title={t('clin.nextTelehealth')}>
              {next ? (
                <div className="mx-card mx-card--dense mx-row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
                  <span>
                    <span className="mx-caption mx-muted">{tw('telehealthCaption', { time: formatWorklistTime(next.start, uiLocale) })}</span>
                    <br />
                    <b>{next.patient.display_name}</b>
                  </span>
                  <LinkButton variant="primary" size="sm" icon="video" href="telehealth">
                    {t('clin.start')}
                  </LinkButton>
                </div>
              ) : (
                <div className="mx-card mx-card--dense">
                  <span className="mx-caption mx-muted">{t('state.empty')}</span>
                </div>
              )}
            </RailSection>
          );
        }}
      </QueryState>
    </>
  );
}