import { useState } from 'react';
import { QueryState } from '@medx/app-kit';
import { REPORT_CATEGORIES, ago, clockTime, shortDate, useReported, type PatientRecord, type ReportCategory } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, Icon, KeyValue, StatTiles } from '@medx/ui';
import { Bars } from './charts';
import { CATEGORY_ICON } from './shared';
import { NS } from './strings';

/** The user-reported data sub-page: everything the patient logs in the MEDX app and from wearables. */
export function ReportedTab({ patient }: { patient: PatientRecord }) {
  const { t } = useTranslation(NS);
  const [category, setCategory] = useState<ReportCategory | 'all'>('all');
  const [limit, setLimit] = useState(25);
  const pick = (c: ReportCategory | 'all') => {
    setCategory(c);
    setLimit(25);
  };
  const reported = useReported(patient.id);

  return (
    <QueryState query={reported} label={t('reportedTitle')}>
      {(data) => {
        const s = data.summary;
        const entries = category === 'all' ? data.entries : data.entries.filter((e) => e.category === category);
        const days = s.sleep.series.map((n) => shortDate(n.date));
        return (
          <div className="cx-stack">
            <div>
              <p className="mx-overline" style={{ margin: 0 }}>
                {t('reportedOverline')}
              </p>
              <h2 className="mx-h2" style={{ margin: '4px 0' }}>
                {t('reportedTitle')}
              </h2>
              <p className="mx-muted" style={{ margin: 0 }}>
                {t('reportedLede', { name: patient.given_name })}
              </p>
            </div>
            <StatTiles
              items={[
                {
                  label: t('daysLogged'),
                  value: `${s.days_logged}/${s.window_days}`,
                },
                {
                  label: t('entries'),
                  value: s.total_entries,
                  badge: s.live_entries ? <Badge tone="normal">{`+${s.live_entries} ${t('liveBadge')}`}</Badge> : undefined,
                },
                {
                  label: t('avgSleep'),
                  value: `${s.sleep.avg_hours ?? '—'} h`,
                },
                {
                  label: t('avgSteps'),
                  value: s.fitness.steps_avg.toLocaleString('en-US'),
                },
                {
                  label: t('moodStressEnergy'),
                  value: `${s.wellness.mood_avg} · ${s.wellness.stress_avg} · ${s.wellness.energy_avg}`,
                },
              ]}
            />
            <div className="cx-grid-3">
              <Card dense title={t('sleepChart')}>
                <Bars values={s.sleep.series.map((n) => n.hours)} labels={days} goal={7} label={t('sleepChart')} format={(v) => `${v} h`} />
              </Card>
              <Card dense title={t('stepsChart')}>
                <Bars values={s.fitness.series.map((n) => n.steps)} labels={days} goal={7500} tone="accent" label={t('stepsChart')} format={(v) => v.toLocaleString('en-US')} />
              </Card>
              <Card dense title={t('stressChart')}>
                <Bars values={s.wellness.series.map((n) => n.stress)} labels={days} max={5} tone="warning" label={t('stressChart')} />
              </Card>
            </div>

            <div className="cx-grid-3">
              <Card dense title={t('nutritionTitle')}>
                <p className="mx-sm" style={{ margin: '0 0 8px' }}>
                  {patient.nutrition.pattern}
                </p>
                <KeyValue label={t('avgKcal')}>
                  {t('kcalPerDay', {
                    kcal: s.nutrition.kcal_avg.toLocaleString('en-US'),
                  })}
                </KeyValue>
                <KeyValue label={t('pattern')}>
                  {t('macros', {
                    c: patient.nutrition.carbs_pct,
                    p: patient.nutrition.protein_pct,
                    f: patient.nutrition.fat_pct,
                  })}
                </KeyValue>
                <KeyValue label={t('sodium')}>{`${patient.nutrition.sodium_mg.toLocaleString('en-US')} mg`}</KeyValue>
                <KeyValue label={t('addedSugar')}>{`${patient.nutrition.added_sugar_g} g`}</KeyValue>
                <KeyValue label={t('caffeine')}>{`${patient.nutrition.caffeine_mg} mg`}</KeyValue>
                <KeyValue label={t('alcohol')}>{t('perWeek', { n: patient.nutrition.alcohol_units_week })}</KeyValue>
                <ConcernList title={t('concerns')} items={patient.nutrition.concerns} tone="warning" />
                <ConcernList title={t('strengths')} items={patient.nutrition.highlights} tone="normal" />
              </Card>
              <Card dense title={t('sleepTitle')}>
                <KeyValue label={t('avgSleep')}>{`${patient.sleep.avg_hours} h`}</KeyValue>
                <KeyValue label={t('efficiency')}>{`${patient.sleep.efficiency_pct}%`}</KeyValue>
                <KeyValue label={t('latency')}>{`${patient.sleep.latency_min} min`}</KeyValue>
                <KeyValue label={t('quality')}>{`${patient.sleep.quality_avg}/5`}</KeyValue>
                <KeyValue label={t('screening')}>{`${patient.sleep.screening.tool} ${patient.sleep.screening.score}`}</KeyValue>
                <p className="mx-sm mx-muted" style={{ margin: '8px 0 0' }}>
                  {patient.sleep.screening.interpretation}. {patient.sleep.notes}.
                </p>
              </Card>
              <Card dense title={t('fitnessTitle')}>
                <KeyValue label={t('avgSteps')}>{patient.fitness.steps_avg.toLocaleString('en-US')}</KeyValue>
                <KeyValue label={t('activeMinutes')}>{patient.fitness.active_minutes_week}</KeyValue>
                <KeyValue label={t('restingHr')}>{`${patient.fitness.resting_hr} bpm`}</KeyValue>
                <KeyValue label={t('vo2')}>{patient.fitness.vo2max_est}</KeyValue>
                {patient.fitness.hrv_ms ? <KeyValue label={t('hrv')}>{`${patient.fitness.hrv_ms} ms`}</KeyValue> : null}
                <p className="mx-sm mx-muted" style={{ margin: '8px 0 0' }}>
                  {patient.fitness.notes}.
                </p>
              </Card>
              <Card dense title={t('wellnessTitle')}>
                <KeyValue label={t('mood')}>{`${patient.wellness.mood_avg}/5`}</KeyValue>
                <KeyValue label={t('stress')}>{`${patient.wellness.stress_avg}/5`}</KeyValue>
                <KeyValue label={t('energy')}>{`${patient.wellness.energy_avg}/5`}</KeyValue>
                {patient.wellness.screening.map((sc) => (
                  <KeyValue key={sc.tool} label={sc.tool}>
                    {`${sc.score} · ${sc.interpretation}`}
                  </KeyValue>
                ))}
              </Card>
              <Card dense title={t('lifestyleTitle')}>
                <KeyValue label={t('smoking')}>{patient.lifestyle.smoking}</KeyValue>
                <KeyValue label={t('alcohol')}>{patient.lifestyle.alcohol}</KeyValue>
                <KeyValue label={t('caffeine')}>{patient.lifestyle.caffeine}</KeyValue>
                <KeyValue label={t('screenTime')}>{`${patient.lifestyle.screen_time_h} h/day`}</KeyValue>
                <KeyValue label={t('stressors')}>{patient.lifestyle.stressors.join(', ')}</KeyValue>
                <p className="mx-sm mx-muted" style={{ margin: '8px 0 0' }}>
                  {patient.lifestyle.social}
                </p>
              </Card>
              <Card dense title={t('workTitle')}>
                <p className="mx-sm" style={{ margin: '0 0 8px', fontWeight: 600 }}>
                  {patient.work.role}
                </p>
                <KeyValue label={t('schedule')}>{patient.work.schedule}</KeyValue>
                <KeyValue label={t('hoursWeek')}>{patient.work.hours_week}</KeyValue>
                <KeyValue label={t('sedentary')}>{`${patient.work.sedentary_hours_day} h`}</KeyValue>
                <KeyValue label={t('workStress')}>{`${patient.work.stress}/10`}</KeyValue>
                <KeyValue label={t('exposures')}>{patient.work.exposures}</KeyValue>
                <KeyValue label={t('travel')}>{patient.work.travel}</KeyValue>
              </Card>
            </div>

            <Card
              title={t('feedTitle')}
              actions={
                <span className="mx-caption mx-muted">
                  {t('sourcesConnected')}: {s.sources.join(' · ')}
                </span>
              }
            >
              <div className="cx-wrap" role="group" aria-label={t('filterLabel')} style={{ marginBottom: 12 }}>
                <button type="button" className="cx-filter" aria-pressed={category === 'all'} onClick={() => pick('all')}>
                  {t('all')} <b>{s.total_entries}</b>
                </button>
                {REPORT_CATEGORIES.filter((c) => s.by_category[c] > 0).map((c) => (
                  <button key={c} type="button" className="cx-filter" aria-pressed={category === c} onClick={() => pick(c)}>
                    <Icon name={CATEGORY_ICON[c]} size={14} />
                    {t(`cat_${c}`)} <b>{s.by_category[c]}</b>
                  </button>
                ))}
              </div>
              {entries.length === 0 ? (
                <p className="mx-muted">{t('noEntries')}</p>
              ) : (
                <ul className="cx-feed">
                  {entries.slice(0, limit).map((e) => (
                    <li key={e.id} data-live={e.submitted ? 'true' : undefined}>
                      <span className="cx-feed__icon" aria-hidden="true">
                        <Icon name={CATEGORY_ICON[e.category]} />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                          <b style={{ fontSize: 14 }}>{e.title}</b>
                          {e.submitted ? <Badge tone="normal">{t('liveBadge')}</Badge> : null}
                        </span>
                        {e.detail ? (
                          <span className="mx-sm mx-muted" style={{ display: 'block' }}>
                            {e.detail}
                          </span>
                        ) : null}
                        <span className="mx-caption mx-muted">
                          {t(`cat_${e.category}`)} · {e.source}
                        </span>
                      </span>
                      <span className="mx-caption mx-muted mx-num" style={{ textAlign: 'end', whiteSpace: 'nowrap' }}>
                        {e.submitted ? ago(e.at) : `${shortDate(e.at)} ${clockTime(e.at)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {entries.length > limit ? (
                <div style={{ marginTop: 12 }}>
                  <Button size="sm" onClick={() => setLimit((n) => n + 25)}>
                    {t('showMore', { n: entries.length - limit })}
                  </Button>
                </div>
              ) : null}
            </Card>
          </div>
        );
      }}
    </QueryState>
  );
}

function ConcernList({ title, items, tone }: { title: string; items: string[]; tone: 'warning' | 'normal' }) {
  if (!items.length) return null;
  return (
    <div style={{ marginTop: 10 }}>
      <span className="mx-overline">{title}</span>
      <ul
        style={{
          margin: '4px 0 0',
          paddingInlineStart: 18,
          fontSize: 13,
          lineHeight: '20px',
          color: tone === 'warning' ? 'var(--ink)' : 'var(--ink-muted)',
        }}
      >
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
