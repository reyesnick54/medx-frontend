import { Link } from 'react-router-dom';
import { QueryState } from '@medx/app-kit';
import { shortDate, clockTime, useCohort } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Avatar, Badge, Card, Icon, LinkButton, PageHeader } from '@medx/ui';
import { Meter } from './charts';
import { RiskTag, SyntheticTag } from './shared';
import { NS } from './strings';

/** /patients — the synthetic demo cohort as cards. */
export function CohortPatientsPage() {
  const { t } = useTranslation(NS);
  const cohort = useCohort();
  return (
    <div className="cx-stack">
      <PageHeader
        overline={t('patientsOverline')}
        title={t('patientsTitle')}
        actions={
          <>
            <SyntheticTag />
            <LinkButton variant="ghost" size="sm" href="/patients/search" icon="search">
              {t('searchS3m')}
            </LinkButton>
          </>
        }
      />
      <p className="mx-muted" style={{ margin: 0, maxWidth: 760 }}>
        {t('patientsLede')}
      </p>
      <QueryState query={cohort} label={t('loadingCohort')}>
        {(data) => (
          <div className="cx-grid-2">
            {data.patients.map((p) => (
              <Link key={p.id} to={`/patients/${p.id}`} className="mx-card cx-patient-card" aria-label={`${p.display_name}, ${p.age}, ${p.headline}`}>
                <div className="mx-row" style={{ gap: 12, alignItems: 'flex-start' }}>
                  <Avatar initials={p.initials} size={52} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      className="mx-row"
                      style={{
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <h2 className="mx-h3">{p.display_name}</h2>
                      <RiskTag level={p.risk.level} />
                    </div>
                    <span className="mx-sm mx-muted">
                      {p.age} · {p.sex === 'female' ? t('female') : t('male')} · {p.city} · {p.mrn}
                    </span>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: '21px' }}>{p.headline}</p>
                <div className="cx-wrap">
                  {p.flags.slice(0, 3).map((f) => (
                    <Badge key={f.label} tone={f.severity === 'critical' ? 'critical' : f.severity === 'warning' ? 'warning' : 'info'}>
                      {f.label}
                    </Badge>
                  ))}
                </div>
                <div className="cx-grid-2" style={{ gap: 12 }}>
                  <div>
                    <span className="mx-overline">{t('topRoute')}</span>
                    <p className="mx-sm" style={{ margin: '2px 0 0', fontWeight: 600 }}>
                      {p.top_route ? `${p.top_route.name} · ${p.top_route.score}` : '—'}
                    </p>
                  </div>
                  <div>
                    <span className="mx-overline">{t('nextVisit')}</span>
                    <p className="mx-sm" style={{ margin: '2px 0 0', fontWeight: 600 }}>
                      {p.next_appointment ? `${shortDate(p.next_appointment.start)} ${clockTime(p.next_appointment.start)} · ${p.next_appointment.channel}` : '—'}
                    </p>
                  </div>
                </div>
                <div>
                  <div className="mx-row" style={{ justifyContent: 'space-between' }}>
                    <span className="mx-caption mx-muted">{t('coverage')}</span>
                    <span className="mx-caption mx-num">{p.data_coverage}%</span>
                  </div>
                  <Meter value={p.data_coverage} tone="accent" label={t('coverage')} />
                </div>
                <span className="mx-row mx-sm" style={{ gap: 6, color: 'var(--brand)', fontWeight: 600 }}>
                  {t('openChart')} <Icon name="chevron-right" size={16} />
                </span>
              </Link>
            ))}
          </div>
        )}
      </QueryState>
      <Card dense>
        <p className="mx-sm mx-muted" style={{ margin: 0 }}>
          {t('fictionalNote')}
        </p>
      </Card>
    </div>
  );
}
