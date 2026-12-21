import { Link, useSearchParams } from 'react-router-dom';
import { isCohortPatientId, useCohort, usePrecision } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Avatar, Badge, Button, Card, PageHeader } from '@medx/ui';
import { PatientSwitcher, RiskTag, SyntheticTag } from '../cohort';
import { useCindyConversation } from './store';
import { CindyConversation } from './CindyConversation';
import { NS } from './strings';

/** /cindy — full-page assistant with a patient sub-toggle. */
export function CindyPage() {
  const { t } = useTranslation(NS);
  const [search, setSearch] = useSearchParams();
  const raw = search.get('patient');
  const patientId = raw && isCohortPatientId(raw) ? raw : null;
  const question = search.get('q');
  const { clear } = useCindyConversation(patientId);

  const choose = (id: string | null) => {
    const next = new URLSearchParams();
    if (id) next.set('patient', id);
    setSearch(next, { replace: true });
  };

  return (
    <div className="cx-stack">
      <PageHeader
        overline={t('overline')}
        title={t('name')}
        actions={
          <>
            <SyntheticTag />
            <Button size="sm" variant="ghost" onClick={clear}>
              {t('clear')}
            </Button>
          </>
        }
      />
      <p className="mx-muted" style={{ margin: 0, maxWidth: 820 }}>
        {t('pageLede')}
      </p>
      <PatientSwitcher
        selected={patientId}
        onSelect={choose}
        extra={
          <button type="button" className="cx-switch" aria-pressed={patientId === null} onClick={() => choose(null)}>
            <span className="vx-avatar vx-avatar--lg" aria-hidden="true" style={{ width: 32, height: 32 }}>
              C
            </span>
            <span>
              {t('allPatients')}
              <small>{t('todayList')}</small>
            </span>
          </button>
        }
      />
      <div className="vx-page">
        <section className="mx-card vx-page__chat" aria-label={t('name')}>
          <CindyConversation key={patientId ?? 'all'} patientId={patientId} initialQuestion={question} />
        </section>
        {patientId ? <PatientContext patientId={patientId} /> : <CohortContext onPick={choose} />}
      </div>
    </div>
  );
}

function PatientContext({ patientId }: { patientId: string }) {
  const { t } = useTranslation(NS);
  const precision = usePrecision(patientId);
  const p = precision.data?.patient;
  if (!p) return <Card dense>{t('thinking')}</Card>;
  return (
    <div className="cx-stack">
      <Card dense title={t('snapshot')}>
        <div className="mx-row" style={{ gap: 12 }}>
          <Avatar initials={p.initials} size={44} />
          <div style={{ minWidth: 0 }}>
            <b>{p.display_name}</b>
            <span className="mx-caption mx-muted" style={{ display: 'block' }}>
              {p.age} · {p.city} · {p.mrn}
            </span>
          </div>
        </div>
        <p className="mx-sm" style={{ margin: '10px 0' }}>
          {p.headline}
        </p>
        <RiskTag level={p.risk.level} />
        <div style={{ marginTop: 10 }}>
          <Link className="mx-btn mx-btn--sm" to={`/patients/${p.id}`}>
            {t('openChart')}
          </Link>
        </div>
      </Card>
      <Card dense title={t('flags')}>
        <div className="cx-wrap">
          {p.flags.map((f) => (
            <Badge key={f.label} tone={f.severity === 'critical' ? 'critical' : f.severity === 'warning' ? 'warning' : 'info'}>
              {f.label}
            </Badge>
          ))}
        </div>
      </Card>
      <Card dense title={t('topRoutes')}>
        <ol
          style={{
            margin: 0,
            paddingInlineStart: 20,
            fontSize: 13,
            lineHeight: '21px',
          }}
        >
          {(precision.data?.precision.routes ?? []).slice(0, 4).map((r) => (
            <li key={r.id}>
              <Link to={`/precision?patient=${p.id}&route=${r.id}`} style={{ color: 'var(--ink)' }}>
                {r.name}
              </Link>{' '}
              <span className="mx-muted mx-num">· {r.score}</span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

function CohortContext({ onPick }: { onPick: (id: string) => void }) {
  const { t } = useTranslation(NS);
  const cohort = useCohort();
  return (
    <Card dense title={t('todayList')}>
      <div className="cx-stack--sm">
        {(cohort.data?.patients ?? []).map((p) => (
          <button key={p.id} type="button" className="cx-route" style={{ gridTemplateColumns: '40px minmax(0,1fr)' }} onClick={() => onPick(p.id)}>
            <Avatar initials={p.initials} />
            <span style={{ minWidth: 0 }}>
              <b style={{ display: 'block' }}>{p.display_name}</b>
              <span className="mx-caption mx-muted">{p.flags[0]?.label ?? p.headline}</span>
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}
