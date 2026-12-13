import { useState } from 'react';
import { DemoBanner, HeaderControls } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Avatar, Badge, Card, IconButton, LinkButton, PageHeader, QuickActions, RailSection, SearchField, StatTiles, Tabs } from '@medx/ui';
import { demoApprovals, demoClinician, demoCritical, demoWorklist } from '../demo';

type Filter = 'all' | 'clinic' | 'telehealth' | 'flagged';

export function Worklist() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Filter>('all');
  const rows = demoWorklist.filter((r) =>
    filter === 'all' ? true : filter === 'flagged' ? r.flags.some((f) => f.tone === 'critical' || f.tone === 'warning') : r.channel === filter,
  );
  const count = (f: Filter) => demoWorklist.filter((r) => (f === 'flagged' ? r.flags.some((x) => x.tone === 'critical' || x.tone === 'warning') : r.channel === f)).length;

  return (
    <>
      <DemoBanner />
      <PageHeader
        overline="Sunday 13 December 2026 · Riyadh Clinic A"
        title={t('clin.greeting', { name: demoClinician.short })}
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
          { label: t('clin.patientsToday'), value: 14 },
          { label: t('clin.drafts'), value: 5 },
          { label: t('clin.critical'), value: 2 },
          { label: t('clin.telehealth'), value: 6 },
        ]}
      />
      <QuickActions
        label={t('qa.label')}
        items={[
          { id: 'note', icon: 'file', label: 'New note', href: '#note' },
          { id: 'order', icon: 'flask', label: 'Order', href: '#order' },
          { id: 'rx', icon: 'pill', label: 'Prescribe', href: '#rx' },
          { id: 'refer', icon: 'users', label: 'Refer', href: '#refer' },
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
            onSelect={(id) => setFilter(id as Filter)}
            items={[
              { id: 'all', label: `All ${demoWorklist.length}` },
              { id: 'clinic', label: `In clinic ${count('clinic')}` },
              { id: 'telehealth', label: `Telehealth ${count('telehealth')}` },
              { id: 'flagged', label: `Flagged ${count('flagged')}` },
            ]}
          />
        }
      >
        <div className="mx-scroll" role="tabpanel">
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
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="mx-num" style={{ whiteSpace: 'nowrap' }}>
                    <b>{r.time}</b>
                  </td>
                  <td>
                    <span className="mx-row" style={{ gap: 10 }}>
                      <Avatar initials={r.initials} tone="accent" />
                      <span>
                        <b>{r.name}</b>
                        <br />
                        <span className="mx-muted">
                          {r.meta} · <span className="mx-code" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{r.mrn}</span>
                        </span>
                      </span>
                    </span>
                  </td>
                  <td>{r.reason}</td>
                  <td>
                    <span className="mx-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                      {r.flags.map((f) => (
                        <Badge key={f.text} tone={f.tone} icon={f.draft ? 'sparkle' : undefined}>
                          {f.text}
                        </Badge>
                      ))}
                    </span>
                  </td>
                  <td>
                    <Badge tone={r.status.tone}>{r.status.text}</Badge>
                  </td>
                  <td style={{ textAlign: 'end' }}>
                    <LinkButton size="sm" href={`patients/${r.id}`} aria-label={`${t('clin.open')} ${r.name}`}>
                      {t('clin.open')}
                    </LinkButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

export function WorklistRail() {
  const { t } = useTranslation();
  return (
    <>
      <SearchField label={t('clin.search')} placeholder={t('clin.search')} />
      <RailSection title={t('clin.approvals')} action={<Badge tone="brand">{t('clin.waiting', { count: 5 })}</Badge>}>
        <div className="mx-card mx-card--dense">
          {demoApprovals.map((a) => (
            <div key={a.id} className="mx-kv">
              <span>
                <b>{a.title}</b>
                <br />
                <span className="mx-caption mx-muted">{a.who}</span>
              </span>
              <LinkButton size="sm" href={`approvals/${a.id}`}>
                {t('clin.review')}
              </LinkButton>
            </div>
          ))}
        </div>
      </RailSection>
      <RailSection title={t('clin.critical')}>
        <div className="mx-card mx-card--dense">
          {demoCritical.map((c) => (
            <div key={c.id} className="mx-kv">
              <span>
                <b>{c.name}</b>
                <br />
                <span className="mx-caption mx-muted">{c.what}</span>
              </span>
              <Badge tone="critical">{c.value}</Badge>
            </div>
          ))}
        </div>
      </RailSection>
      <RailSection title={t('clin.nextTelehealth')}>
        <div className="mx-card mx-card--dense mx-row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <span>
            <span className="mx-caption mx-muted">09:10 · video</span>
            <br />
            <b>Noura Rahman</b>
          </span>
          <LinkButton variant="primary" size="sm" icon="video" href="telehealth">
            {t('clin.start')}
          </LinkButton>
        </div>
      </RailSection>
    </>
  );
}
