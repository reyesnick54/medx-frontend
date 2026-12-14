import { DemoBanner, HeaderControls, QueryState, useApp } from '@medx/app-kit';
import { EvidenceChip } from '@medx/clinical';
import { formatDate, useTranslation } from '@medx/i18n';
import {
  Badge,
  Card,
  HeroCard,
  IconButton,
  KeyValue,
  LinkButton,
  PageHeader,
  QuickActions,
  RailSection,
  SearchField,
  StatTiles,
  TileGrid,
  Timeline,
} from '@medx/ui';
import { DemoDataBadge } from '../visits/DemoDataBadge';
import { formatAppointmentWhen } from '../visits/format';
import { demoSpecialties } from './demo';
import {
  useHomeEducation,
  useHomeNextVisit,
  useHomeReadings,
  useHomeReleasedHistory,
  useHomeTodayReminders,
  usePatientGreeting,
} from './queries';
import { NS as HOME_NS } from './strings';

export function PatientHome() {
  const { t } = useTranslation();
  const { t: th } = useTranslation(HOME_NS);
  const { locale } = useApp();
  const greeting = usePatientGreeting();
  const nextVisit = useHomeNextVisit();
  const today = useHomeTodayReminders();
  const history = useHomeReleasedHistory();
  const education = useHomeEducation();
  const loc = locale === 'ar' ? 'ar' : 'en';

  // Name from the signed-in patient (MX-54 /me); no name means a plain greeting, never a placeholder name.
  const name = greeting.data?.givenName ?? null;

  const doneCount = today.data?.filter((i) => i.status === 'completed').length ?? 0;
  const todayTotal = today.data?.length ?? 0;

  return (
    <>
      <DemoBanner />
      <PageHeader
        overline={formatDate(new Date(), locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        title={name ? t('patient.greeting', { name }) : t('patient.greetingPlain')}
        actions={
          <span className="mx-row" style={{ gap: 8, alignItems: 'center' }}>
            <DemoDataBadge />
            <HeaderControls extra={<IconButton icon="bell" label={t('notifications')} />} />
          </span>
        }
      />

      <QueryState query={nextVisit} label={th('loadingNext')} empty={th('noNextVisit')}>
        {(visit) =>
          visit ? (
            <HeroCard
              label={t('patient.nextVisit')}
              overline={t('patient.nextVisit')}
              title={visit.clinician.display_name}
              subtitle={`${visit.clinician.specialty} · ${visit.channel === 'telehealth' ? t('patient.joinVisit') : visit.location ?? ''}`}
              initials={visit.clinician.display_name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase()}
              actions={
                <>
                  {visit.can_join && visit.visit_id ? (
                    <LinkButton variant="primary" size="sm" icon="video" href={`visits/${visit.appointment_id}/join`}>
                      {t('patient.joinVisit')}
                    </LinkButton>
                  ) : (
                    <LinkButton variant="ghost" size="sm" href={`visits/${visit.appointment_id}`}>
                      {t('patient.nextVisit')}
                    </LinkButton>
                  )}
                  <LinkButton variant="ghost" size="sm" href="visits/book">
                    {t('patient.reschedule')}
                  </LinkButton>
                </>
              }
              strip={[
                { icon: 'calendar', text: formatAppointmentWhen(visit.start, loc) },
                { icon: 'video', text: th('joinOpens') },
                visit.visit_id ? { icon: 'ticket', text: <bdi>{visit.visit_id}</bdi> } : { icon: 'ticket', text: '—' },
              ]}
            />
          ) : (
            <div className="mx-card mx-sm mx-muted">{th('noNextVisit')}</div>
          )
        }
      </QueryState>

      <QuickActions
        label={t('qa.label')}
        items={[
          { id: 'meds', icon: 'pill', label: t('qa.medications'), href: 'medications' },
          { id: 'log', icon: 'activity', label: t('qa.logReading'), href: 'readings' },
          { id: 'book', icon: 'calendar', label: t('qa.bookVisit'), href: 'visits/book' },
          { id: 'plan', icon: 'file', label: t('qa.carePlan'), href: 'care-plan' },
          { id: 'msg', icon: 'message', label: t('qa.messages'), href: 'messages' },
          { id: 'more', icon: 'more', label: t('qa.more'), href: 'support' },
        ]}
      />

      <div className="mx-cols">
        <Card
          title={t('patient.today')}
          actions={
            today.data ? (
              <Badge tone="brand">{t('patient.doneOf', { done: doneCount, total: todayTotal })}</Badge>
            ) : null
          }
        >
          <QueryState query={today} label={th('loadingToday')}>
            {(items) => (
              <ul className="mx-list">
                {items.map((i) => (
                  <li key={i.delivery_id}>
                    <i className={i.status === 'completed' ? 'mx-dot mx-dot--normal' : 'mx-dot mx-dot--info'} aria-hidden="true" />
                    <span>
                      <b>{i.title}</b>
                      <br />
                      <span className="mx-sm mx-muted">{i.detail}</span>
                    </span>
                    {i.status === 'completed' ? (
                      <Badge tone="normal" icon="check">
                        {i.when_label}
                      </Badge>
                    ) : (
                      <span className="mx-sm mx-muted mx-num">{i.when_label}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </Card>

        <Card title={t('patient.results')}>
          <QueryState query={history} label={th('loadingHistory')}>
            {(items) => (
              <Timeline
                items={items.map((h) => {
                  const tone = h.kind === 'result' && h.result?.flag === 'high' ? 'warning' : h.kind === 'result' && h.result?.flag === 'normal' ? 'normal' : undefined;
                  const category = h.kind === 'result' ? th('historyResult') : th('historyVisit');
                  const flag =
                    h.result?.flag === 'high' ? th('flagHigh') : h.result?.flag === 'low' ? th('flagLow') : undefined;
                  return {
                    id: h.id,
                    tone,
                    category,
                    title: (
                      <>
                        <b>{h.result ? `${h.result.display} ${h.result.value}${h.result.unit}` : h.title}</b>{' '}
                        {flag ? <Badge tone="warning">{flag}</Badge> : null}
                      </>
                    ),
                    date: formatDate(new Date(h.released_at), loc, { day: 'numeric', month: 'short' }),
                  };
                })}
              />
            )}
          </QueryState>
        </Card>
      </div>

      <QueryState query={education} label={th('loadingEducation')}>
        {(edu) =>
          edu ? (
            <section className="mx-card" aria-label={t('patient.fromTeam')} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span className="mx-overline">{t('patient.fromTeam')}</span>
                <h2 className="mx-h3">{edu.title}</h2>
                <p className="mx-sm mx-muted" style={{ margin: 0 }}>
                  {edu.sections[0]?.body ?? th('educationApproved', { name: edu.released_by.display_name, date: formatDate(new Date(edu.released_at), loc, { day: 'numeric', month: 'short' }) })}
                </p>
                <span className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  {edu.evidence[0] ? (
                    <EvidenceChip evidence={{ id: edu.evidence[0].id, tier: edu.evidence[0].tier as 1, title: edu.evidence[0].title }} />
                  ) : null}
                  <Badge tone="normal" icon="check">
                    {t('patient.approved')}
                  </Badge>
                </span>
              </div>
              <LinkButton href="#read">{t('patient.read')}</LinkButton>
            </section>
          ) : null
        }
      </QueryState>
    </>
  );
}

export function PatientRail() {
  const { t } = useTranslation();
  const { t: th } = useTranslation(HOME_NS);
  const { locale } = useApp();
  const nextVisit = useHomeNextVisit();
  const readings = useHomeReadings();
  const loc = locale === 'ar' ? 'ar' : 'en';
  const n = (v: number) => new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-GB').format(v);

  const readingLabel = (key: 'bp' | 'glucose' | 'weight') => {
    if (key === 'bp') return th('readingBp');
    if (key === 'glucose') return th('readingGlucose');
    return th('readingWeight');
  };

  return (
    <>
      <SearchField label={t('patient.findPlaceholder')} placeholder={t('patient.findPlaceholder')} />
      <RailSection title={t('patient.findCare')} action={<a className="mx-sm" href="#all">{t('patient.all')}</a>}>
        <TileGrid label={t('patient.findCare')} items={demoSpecialties.map((s) => ({ id: s.id, icon: s.icon, label: s.label[locale], href: 'visits/book' }))} />
      </RailSection>
      <RailSection title={t('patient.queue')}>
        <QueryState query={nextVisit} label={th('loadingNext')}>
          {(visit) =>
            visit ? (
              <>
                <div className="mx-card mx-card--dense" style={{ marginBottom: 12 }}>
                  <span className="mx-caption mx-muted">{visit.clinician.specialty}</span>
                  <br />
                  <b>{visit.clinician.display_name}</b>
                </div>
                <StatTiles
                  items={[
                    { label: t('patient.starts'), value: formatAppointmentWhen(visit.start, loc).split(',').pop()?.trim() ?? '—' },
                    // The API gives no queue position, so none is shown (never a made-up number).
                    { label: th('visitId'), value: <bdi>{visit.visit_id ?? visit.appointment_id}</bdi> },
                  ]}
                />
              </>
            ) : (
              <p className="mx-sm mx-muted">{th('noNextVisit')}</p>
            )
          }
        </QueryState>
      </RailSection>
      <RailSection title={t('patient.readings')}>
        <QueryState query={readings} label={th('loadingReadings')}>
          {(items) => (
            <div className="mx-card mx-card--dense">
              {items.map((r) => (
                <KeyValue key={r.id} label={readingLabel(r.labelKey)}>
                  <bdi>{r.value}</bdi>
                </KeyValue>
              ))}
            </div>
          )}
        </QueryState>
      </RailSection>
    </>
  );
}