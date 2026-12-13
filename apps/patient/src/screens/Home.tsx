import { DemoBanner, HeaderControls, useApp } from '@medx/app-kit';
import { EvidenceChip } from '@medx/clinical';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Card, HeroCard, IconButton, KeyValue, LinkButton, PageHeader, QuickActions, RailSection, SearchField, StatTiles, TileGrid, Timeline } from '@medx/ui';
import { demoEducation, demoHistory, demoPatient, demoReadings, demoSpecialties, demoToday, demoVisit } from '../demo';

export function PatientHome() {
  const { t } = useTranslation();
  const { locale } = useApp();
  const done = demoToday.filter((i) => i.done).length;
  const timeFmt = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <DemoBanner />
      <PageHeader
        overline={formatDate(new Date('2026-12-13T08:00:00+03:00'), locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        title={t('patient.greeting', { name: demoPatient.firstName[locale] })}
        actions={<HeaderControls extra={<IconButton icon="bell" label={t('notifications')} />} />}
      />

      <HeroCard
        label={t('patient.nextVisit')}
        overline={t('patient.nextVisit')}
        title={demoVisit.clinician[locale]}
        subtitle={demoVisit.specialty[locale]}
        initials={demoVisit.initials[locale]}
        actions={
          <>
            <LinkButton variant="primary" size="sm" icon="video" href="#join">
              {t('patient.joinVisit')}
            </LinkButton>
            <LinkButton variant="ghost" size="sm" href="#reschedule">
              {t('patient.reschedule')}
            </LinkButton>
          </>
        }
        strip={[
          { icon: 'calendar', text: timeFmt.format(demoVisit.startsAt) },
          { icon: 'video', text: t('patient.joinOpens') },
          { icon: 'ticket', text: <bdi>{demoVisit.visitId}</bdi> },
        ]}
      />

      <QuickActions
        label={t('qa.label')}
        items={[
          { id: 'meds', icon: 'pill', label: t('qa.medications'), href: 'medications' },
          { id: 'log', icon: 'activity', label: t('qa.logReading'), href: 'readings' },
          { id: 'book', icon: 'calendar', label: t('qa.bookVisit'), href: 'visits' },
          { id: 'plan', icon: 'file', label: t('qa.carePlan'), href: 'care-plan' },
          { id: 'msg', icon: 'message', label: t('qa.messages'), href: 'messages' },
          { id: 'more', icon: 'more', label: t('qa.more'), href: 'support' },
        ]}
      />

      <div className="mx-cols">
        <Card title={t('patient.today')} actions={<Badge tone="brand">{t('patient.doneOf', { done, total: demoToday.length })}</Badge>}>
          <ul className="mx-list">
            {demoToday.map((i) => (
              <li key={i.id}>
                <i className={i.done ? 'mx-dot mx-dot--normal' : 'mx-dot mx-dot--info'} aria-hidden="true" />
                <span>
                  <b>{i.title[locale]}</b>
                  <br />
                  <span className="mx-sm mx-muted">{i.detail[locale]}</span>
                </span>
                {i.done ? (
                  <Badge tone="normal" icon="check">
                    {i.when[locale]}
                  </Badge>
                ) : (
                  <span className="mx-sm mx-muted mx-num">{i.when[locale]}</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
        <Card
          title={t('patient.results')}
          actions={
            <span className="mx-row" style={{ gap: 6 }}>
              <IconButton icon={locale === 'ar' ? 'chevron-right' : 'chevron-left'} label={t('patient.prev')} />
              <IconButton icon={locale === 'ar' ? 'chevron-left' : 'chevron-right'} label={t('patient.next')} />
            </span>
          }
        >
          <Timeline
            items={demoHistory.map((h) => ({
              id: h.id,
              tone: h.tone,
              category: h.category[locale],
              title: (
                <>
                  <b>{h.title[locale]}</b> {h.flag ? <Badge tone="warning">{h.flag[locale]}</Badge> : null}
                </>
              ),
              date: new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', { day: 'numeric', month: 'short' }).format(h.date),
            }))}
          />
        </Card>
      </div>

      <section className="mx-card" aria-label={t('patient.fromTeam')} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="mx-overline">{t('patient.fromTeam')}</span>
          <h2 className="mx-h3">{demoEducation.title[locale]}</h2>
          <p className="mx-sm mx-muted" style={{ margin: 0 }}>
            {demoEducation.approvedBy[locale]}
          </p>
          <span className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <EvidenceChip evidence={demoEducation.source} />
            <Badge tone="normal" icon="check">
              {t('patient.approved')}
            </Badge>
          </span>
        </div>
        <LinkButton href="#read">{t('patient.read')}</LinkButton>
      </section>
    </>
  );
}

export function PatientRail() {
  const { t } = useTranslation();
  const { locale } = useApp();
  const n = (v: number) => new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-GB').format(v);
  return (
    <>
      <SearchField label={t('patient.findPlaceholder')} placeholder={t('patient.findPlaceholder')} />
      <RailSection title={t('patient.findCare')} action={<a className="mx-sm" href="#all">{t('patient.all')}</a>}>
        <TileGrid label={t('patient.findCare')} items={demoSpecialties.map((s) => ({ id: s.id, icon: s.icon, label: s.label[locale], href: `#${s.id}` }))} />
      </RailSection>
      <RailSection title={t('patient.queue')}>
        <div className="mx-card mx-card--dense" style={{ marginBottom: 12 }}>
          <span className="mx-caption mx-muted">{demoVisit.specialty[locale].split(' · ')[0]}</span>
          <br />
          <b>{demoVisit.clinician[locale]}</b>
        </div>
        <StatTiles
          items={[
            { label: t('patient.queueNo'), value: <bdi>{demoVisit.queue.number}</bdi> },
            { label: t('patient.position'), value: `${n(demoVisit.queue.position)}/${n(demoVisit.queue.of)}` },
            { label: t('patient.starts'), value: new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(demoVisit.startsAt) },
          ]}
        />
      </RailSection>
      <RailSection title={t('patient.readings')}>
        <div className="mx-card mx-card--dense">
          {demoReadings.map((r) => (
            <KeyValue key={r.id} label={r.label[locale]}>
              <bdi>{r.value}</bdi>
            </KeyValue>
          ))}
        </div>
      </RailSection>
    </>
  );
}
