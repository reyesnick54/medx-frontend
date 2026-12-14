import { useState } from 'react';
import { DemoBanner, HeaderControls, QueryState, useApp } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Card, PageHeader, StatTiles, Tabs } from '@medx/ui';
import { FollowUpInboxTable, inboxRowsFromMine, inboxRowsFromTeam } from './InboxTable';
import type { FollowUpInbox, TeamInbox } from './guards';
import { type InboxScope, useFollowUpInbox } from './queries';
import { NS } from './strings';

function totalsFromMine(data: FollowUpInbox) {
  return [
    { labelKey: 'statTotal', value: data.totals.count },
    { labelKey: 'statOpen', value: data.totals.open },
    { labelKey: 'statPendingTransfer', value: data.totals.pending_transfer },
    { labelKey: 'statOverdue', value: data.totals.overdue },
  ] as const;
}

export function FollowUpsInbox({ patientId, compact }: { patientId?: string; compact?: boolean }) {
  const { i18n } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const { demo } = useApp();
  const [scope, setScope] = useState<InboxScope>(patientId ? 'mine' : 'mine');
  const query = useFollowUpInbox(scope, patientId);

  const tabs = patientId
    ? [{ id: 'mine' as const, label: tw('tabMine') }]
    : [
        { id: 'mine' as const, label: tw('tabMine') },
        { id: 'team' as const, label: tw('tabTeam') },
        { id: 'overdue' as const, label: tw('tabOverdue') },
      ];

  return (
    <>
      {!compact ? <HeaderControls /> : null}
      {!compact ? (
        <>
          {demo ? <DemoBanner /> : null}
          <PageHeader title={tw('pageTitle')} overline={tw('pageOverline')} />
        </>
      ) : null}
      {!patientId ? (
        <Tabs
          label={tw('pageTitle')}
          selected={scope}
          onSelect={(id) => setScope(id as InboxScope)}
          items={tabs.map((t) => ({ id: t.id, label: t.label }))}
        />
      ) : null}
      <QueryState query={query}>
        {(data) => {
          const teamView = scope === 'team' && !patientId;
          if (teamView) {
            const team = data as TeamInbox;
            return (
              <Card dense title={tw('teamQueue')}>
                <FollowUpInboxTable rows={inboxRowsFromTeam(team.items)} locale={locale} />
              </Card>
            );
          }
          const mine = data as FollowUpInbox;
          const stats = totalsFromMine(mine);
          return (
            <>
              {!compact ? (
                <StatTiles
                  items={stats.map((s) => ({
                    label: tw(s.labelKey),
                    value: String(s.value),
                  }))}
                />
              ) : null}
              <Card dense title={compact ? tw('tabInboxSection') : tw('pageTitle')}>
                <FollowUpInboxTable rows={inboxRowsFromMine(mine.items)} locale={locale} />
              </Card>
            </>
          );
        }}
      </QueryState>
    </>
  );
}