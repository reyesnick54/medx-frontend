import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { QueryState } from '@medx/app-kit';
import { clockTime, shortDate, usePatientRecord, type PatientRecord } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, HeroCard, Icon, KeyValue, StatTiles, Tabs, Timeline } from '@medx/ui';
import { RangeBar, Sparkline } from './charts';
import { ReportedTab } from './ReportedTab';
import { PatientSwitcher, RiskTag, SyntheticTag } from './shared';
import { NS } from './strings';

const TABS = ['overview', 'labs', 'genomics', 'medications', 'reported', 'plan'] as const;
type TabId = (typeof TABS)[number];
const isTab = (v: string | null): v is TabId => TABS.includes(v as TabId);

/** /patients/:patientId for a synthetic-cohort patient. */
export function CohortChart() {
  const { patientId = '' } = useParams();
  const { t } = useTranslation(NS);
  const [search, setSearch] = useSearchParams();
  const tab: TabId = isTab(search.get('tab')) ? (search.get('tab') as TabId) : 'overview';
  const record = usePatientRecord(patientId);
  const tabItems = useMemo(
    () => [
      { id: 'overview', label: t('tabOverview') },
      { id: 'labs', label: t('tabLabs') },
      { id: 'genomics', label: t('tabGenomics') },
      { id: 'medications', label: t('tabMeds') },
      { id: 'reported', label: t('tabReported') },
      { id: 'plan', label: t('tabPlan') },
    ],
    [t],
  );
  const select = (id: string) => {
    const next = new URLSearchParams(search);
    if (id === 'overview') next.delete('tab');
    else next.set('tab', id);
    setSearch(next, { replace: true });
  };

  return (
    <div className="cx-stack">
      <PatientSwitcher selected={patientId} hrefFor={(id) => `/patients/${id}${tab === 'overview' ? '' : `?tab=${tab}`}`} />
      <QueryState query={record} label={t('loadingPatient')}>
        {({ patient: p }) => (
          <>
            <HeroCard
              label={p.display_name}
              overline={t('heroOverline', {
                age: p.age,
                sex: p.sex === 'female' ? t('female') : t('male'),
                city: p.city,
                mrn: p.mrn,
              })}
              title={p.display_name}
              subtitle={p.headline}
              initials={p.initials}
              actions={
                <>
                  <Link className="mx-btn mx-btn--primary mx-btn--sm" to={`/precision?patient=${p.id}`}>
                    <Icon name="dna" /> {t('openPrecision')}
                  </Link>
                  <Link className="mx-btn mx-btn--sm" to={`/cindy?patient=${p.id}`}>
                    <Icon name="sparkle" /> {t('askCindy')}
                  </Link>
                  <RiskTag level={p.risk.level} />
                  <SyntheticTag />
                </>
              }
              strip={[
                { icon: 'users', text: p.occupation },
                {
                  icon: 'heart',
                  text: `${t('bp')} ${p.vitals.bp_systolic}/${p.vitals.bp_diastolic}`,
                },
                { icon: 'activity', text: `${t('bmi')} ${p.vitals.bmi}` },
                { icon: 'globe', text: p.languages.join(' · ') },
              ]}
            />
            <Tabs label={t('tabsLabel')} items={tabItems} selected={tab} onSelect={select} />
            <div role="tabpanel" aria-label={tabItems.find((x) => x.id === tab)?.label}>
              {tab === 'overview' ? <OverviewTab p={p} /> : null}
              {tab === 'labs' ? <LabsTab p={p} /> : null}
              {tab === 'genomics' ? <GenomicsTab p={p} /> : null}
              {tab === 'medications' ? <MedicationsTab p={p} /> : null}
              {tab === 'reported' ? <ReportedTab patient={p} /> : null}
              {tab === 'plan' ? <PlanTab p={p} /> : null}
            </div>
          </>
        )}
      </QueryState>
    </div>
  );
}

function OverviewTab({ p }: { p: PatientRecord }) {
  const { t } = useTranslation(NS);
  const v = p.vitals;
  return (
    <div className="cx-stack">
      <StatTiles
        items={[
          { label: t('bp'), value: `${v.bp_systolic}/${v.bp_diastolic}` },
          { label: t('hr'), value: `${v.heart_rate} bpm` },
          { label: t('weight'), value: `${v.weight_kg} kg` },
          { label: t('bmi'), value: v.bmi },
          { label: t('spo2'), value: `${v.spo2}%` },
        ]}
      />
      <div className="mx-cols-3">
        <div className="cx-stack">
          <Card
            title={t('precisionHeadline')}
            actions={
              <Link className="mx-btn mx-btn--ghost mx-btn--sm" to={`/precision?patient=${p.id}`}>
                {t('openPrecision')}
              </Link>
            }
          >
            <p style={{ margin: '0 0 6px', fontWeight: 600 }}>{p.precision.headline}</p>
            <p className="mx-sm mx-muted" style={{ margin: '0 0 12px' }}>
              {p.precision.summary}
            </p>
            <ol
              style={{
                margin: 0,
                paddingInlineStart: 20,
                fontSize: 14,
                lineHeight: '22px',
              }}
            >
              {p.precision.routes.slice(0, 4).map((r) => (
                <li key={r.id}>
                  <Link to={`/precision?patient=${p.id}&route=${r.id}`} style={{ color: 'var(--ink)' }}>
                    {r.name}
                  </Link>{' '}
                  <span className="mx-muted mx-num">· {r.score}</span>
                  {r.urgent ? (
                    <>
                      {' '}
                      <Badge tone="critical">{t('urgent')}</Badge>
                    </>
                  ) : null}
                </li>
              ))}
            </ol>
          </Card>
          <Card title={t('problems')}>
            <ul className="mx-list">
              {p.conditions.map((c) => (
                <li key={c.name}>
                  <i className={c.status === 'suspected' ? 'mx-dot mx-dot--warning' : 'mx-dot'} aria-hidden="true" />
                  <span>
                    {c.name}
                    <br />
                    <span className="mx-sm mx-muted">
                      {c.code} · {c.status} · {t('since', { since: c.since })}
                    </span>
                  </span>
                  <span />
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="cx-stack">
          <Card dense title={t('riskDrivers')}>
            <RiskTag level={p.risk.level} />
            <ul
              style={{
                margin: '8px 0 0',
                paddingInlineStart: 18,
                fontSize: 13,
                lineHeight: '21px',
              }}
            >
              {p.risk.drivers.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </Card>
          <Card dense title={t('allergies')}>
            {p.allergies.length ? (
              p.allergies.map((a) => (
                <KeyValue key={a.substance} label={a.substance}>
                  {`${a.reaction} · ${a.severity}`}
                </KeyValue>
              ))
            ) : (
              <span className="mx-sm mx-muted">{t('noAllergies')}</span>
            )}
          </Card>
          <Card dense title={t('appointments')}>
            {p.appointments.map((a) => (
              <KeyValue key={a.id} label={`${shortDate(a.start)} ${clockTime(a.start)}`}>
                <span style={{ fontWeight: 500 }}>
                  {a.reason} · {a.channel}
                </span>
              </KeyValue>
            ))}
          </Card>
          <Card dense title={t('careTeam')}>
            {p.care_team.map((m) => (
              <KeyValue key={m.name} label={m.name}>
                <span style={{ fontWeight: 500 }}>{m.role}</span>
              </KeyValue>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

function LabsTab({ p }: { p: PatientRecord }) {
  const { t } = useTranslation(NS);
  const panels = [...new Set(p.labs.map((l) => l.panel))];
  return (
    <Card title={t('labsTitle')} actions={<span className="mx-caption mx-muted">{t('labsDrawn', { date: shortDate(p.labs[0]?.drawn_at ?? '', true) })}</span>}>
      <div className="mx-scroll">
        <table className="mx-table">
          <thead>
            <tr>
              <th scope="col">{t('colTest')}</th>
              <th scope="col">{t('colResult')}</th>
              <th scope="col">{t('colRange')}</th>
              <th scope="col">{t('colPosition')}</th>
              <th scope="col">{t('colTrend')}</th>
            </tr>
          </thead>
          <tbody>
            {panels.flatMap((panel) => [
              <tr key={`h-${panel}`}>
                <td colSpan={5} className="mx-overline" style={{ paddingTop: 16 }}>
                  {panel}
                </td>
              </tr>,
              ...p.labs
                .filter((l) => l.panel === panel)
                .map((l) => (
                  <tr key={l.code}>
                    <th
                      scope="row"
                      style={{
                        background: 'transparent',
                        fontWeight: 600,
                        color: 'var(--ink)',
                      }}
                    >
                      {l.name}
                      {l.note ? (
                        <span className="mx-caption mx-muted" style={{ display: 'block', fontWeight: 500 }}>
                          {l.note}
                        </span>
                      ) : null}
                    </th>
                    <td className="mx-num">
                      <b>{l.value}</b> {l.unit}{' '}
                      {l.flag !== 'normal' ? <Badge tone={l.flag === 'H' ? 'critical' : 'warning'}>{l.flag === 'H' ? t('flagHigh') : t('flagLow')}</Badge> : null}
                    </td>
                    <td className="mx-num mx-muted">
                      {l.low !== null && l.high !== null ? `${l.low}–${l.high}` : l.high !== null ? `< ${l.high}` : l.low !== null ? `> ${l.low}` : '—'}
                    </td>
                    <td style={{ minWidth: 120 }}>
                      <RangeBar value={l.value} low={l.low} high={l.high} label={`${l.name} ${l.value} ${l.unit}`} />
                    </td>
                    <td>{l.history.length > 1 ? <Sparkline values={l.history.map((h) => h.value)} label={l.name} /> : <span className="mx-muted">—</span>}</td>
                  </tr>
                )),
            ])}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function GenomicsTab({ p }: { p: PatientRecord }) {
  const { t } = useTranslation(NS);
  return (
    <Card title={t('genomicsTitle')} actions={<span className="mx-caption mx-muted">{`${p.genomics.test} · ${shortDate(p.genomics.reported_at, true)}`}</span>}>
      <div className="mx-scroll">
        <table className="mx-table">
          <thead>
            <tr>
              <th scope="col">{t('colGene')}</th>
              <th scope="col">{t('colGenotype')}</th>
              <th scope="col">{t('colPhenotype')}</th>
              <th scope="col">{t('colImplication')}</th>
            </tr>
          </thead>
          <tbody>
            {p.genomics.variants.map((v) => (
              <tr key={v.gene}>
                <th scope="row" style={{ background: 'transparent', color: 'var(--ink)' }}>
                  {v.gene}
                  <span className="mx-caption mx-muted" style={{ display: 'block', fontWeight: 500 }}>
                    {v.variant}
                  </span>
                </th>
                <td className="mx-num">{v.genotype}</td>
                <td>
                  {v.phenotype}
                  <br />
                  <Badge tone={v.actionability === 'actionable' ? 'brand' : 'neutral'}>
                    {v.actionability === 'actionable' ? `${t('actionable')}${v.guideline ? ` · ${v.guideline}` : ''}` : t('informational')}
                  </Badge>
                </td>
                <td className="mx-sm">{v.implication}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function MedicationsTab({ p }: { p: PatientRecord }) {
  const { t } = useTranslation(NS);
  return (
    <div className="cx-stack">
      <Card
        title={t('medsTitle')}
        actions={
          <Link className="mx-btn mx-btn--sm" to={`/precision?patient=${p.id}&view=interactions`}>
            <Icon name="shield" /> {t('checkInteractions')}
          </Link>
        }
      >
        <div className="mx-scroll">
          <table className="mx-table">
            <thead>
              <tr>
                <th scope="col">{t('colMedicine')}</th>
                <th scope="col">{t('colDose')}</th>
                <th scope="col">{t('colIndication')}</th>
                <th scope="col">{t('colAdherence')}</th>
              </tr>
            </thead>
            <tbody>
              {p.medications.map((m) => (
                <tr key={m.id}>
                  <th scope="row" style={{ background: 'transparent', color: 'var(--ink)' }}>
                    {m.name}
                    <span className="mx-caption mx-muted" style={{ display: 'block', fontWeight: 500 }}>
                      {m.prescriber} · {t('since', { since: m.started })}
                    </span>
                  </th>
                  <td>
                    {m.dose}
                    <span className="mx-caption mx-muted" style={{ display: 'block' }}>
                      {m.frequency}
                    </span>
                  </td>
                  <td className="mx-sm">{m.indication}</td>
                  <td className="mx-num">{m.adherence_pct !== null ? `${m.adherence_pct}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={t('suppsTitle')}>
        <div className="mx-scroll">
          <table className="mx-table">
            <thead>
              <tr>
                <th scope="col">{t('colMedicine')}</th>
                <th scope="col">{t('colDose')}</th>
                <th scope="col">{t('colReason')}</th>
              </tr>
            </thead>
            <tbody>
              {p.supplements.map((s) => (
                <tr key={s.id}>
                  <th scope="row" style={{ background: 'transparent', color: 'var(--ink)' }}>
                    {s.name} <Badge tone="info">{t('patientReported')}</Badge>
                  </th>
                  <td>
                    {s.dose}
                    <span className="mx-caption mx-muted" style={{ display: 'block' }}>
                      {s.frequency}
                    </span>
                  </td>
                  <td className="mx-sm">{s.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function PlanTab({ p }: { p: PatientRecord }) {
  const { t } = useTranslation(NS);
  const tone = (s: string) => (s === 'off-track' ? 'critical' : s === 'improving' ? 'normal' : 'neutral');
  return (
    <div className="mx-cols-3">
      <Card title={t('planTitle')}>
        <table className="mx-table">
          <thead>
            <tr>
              <th scope="col">{t('colGoal')}</th>
              <th scope="col">{t('colTarget')}</th>
              <th scope="col">{t('colCurrent')}</th>
              <th scope="col">{t('colStatus')}</th>
            </tr>
          </thead>
          <tbody>
            {p.care_plan.map((g) => (
              <tr key={g.goal}>
                <th scope="row" style={{ background: 'transparent', color: 'var(--ink)' }}>
                  {g.goal}
                </th>
                <td>{g.target}</td>
                <td className="mx-num">{g.current}</td>
                <td>
                  <Badge tone={tone(g.status)}>{g.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title={t('timelineTitle')}>
        <Timeline
          items={p.timeline.map((e, i) => ({
            id: `${i}`,
            category: e.type.replace(/_/g, ' '),
            title: e.label,
            date: shortDate(e.at),
          }))}
        />
      </Card>
    </div>
  );
}
