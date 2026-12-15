import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QueryState } from '@medx/app-kit';
import { useCohort, usePrecision } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, PageHeader, Tabs } from '@medx/ui';
import { PatientSwitcher, RiskTag, SyntheticTag } from '../../cohort';
import { InteractionsView } from './InteractionsView';
import { RoutesView } from './RoutesView';
import { SynthesisView } from './SynthesisView';
import { NS } from './strings';
import './strings';

const VIEWS = ['routes', 'interactions', 'synthesis'] as const;
type View = (typeof VIEWS)[number];

/** /precision — per-patient precision workspace (patient sub-tabs, ranked routes, interactions, synthesis). */
export function CohortPrecision() {
  const { t } = useTranslation(NS);
  const [search, setSearch] = useSearchParams();
  const cohort = useCohort();
  const patientId = search.get('patient') ?? cohort.data?.patients[0]?.id ?? null;
  const view: View = VIEWS.includes(search.get('view') as View) ? (search.get('view') as View) : 'routes';
  const routeId = search.get('route');
  const precision = usePrecision(patientId ?? undefined);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(search);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    setSearch(next, { replace: true });
  };

  const views = useMemo(
    () => [
      { id: 'routes', label: t('viewRoutes') },
      { id: 'interactions', label: t('viewInteractions') },
      { id: 'synthesis', label: t('viewSynthesis') },
    ],
    [t],
  );

  return (
    <div className="cx-stack">
      <PageHeader
        overline={t('overline')}
        title={t('title')}
        actions={
          <>
            <SyntheticTag />
            <Link className="mx-btn mx-btn--ghost mx-btn--sm" to="/precision/engine">
              {t('engineCase')}
            </Link>
          </>
        }
      />
      <PatientSwitcher selected={patientId} onSelect={(id) => update({ patient: id, route: null })} />
      <QueryState query={precision} label={t('loading')}>
        {(data) => (
          <>
            <Card>
              <div className="mx-cols-3" style={{ gap: 20 }}>
                <div>
                  <div className="cx-wrap" style={{ marginBottom: 6 }}>
                    <RiskTag level={data.patient.risk.level} />
                    <Badge tone="neutral">{t('routesCount', { n: data.precision.routes.length })}</Badge>
                  </div>
                  <h2 className="mx-h2">{data.precision.headline}</h2>
                  <p className="mx-sm mx-muted" style={{ margin: '6px 0 0', lineHeight: '21px' }}>
                    {data.precision.summary}
                  </p>
                </div>
                <div className="cx-stack--sm">
                  <div>
                    <span className="mx-overline">{t('signature')}</span>
                    <p className="mx-sm" style={{ margin: '2px 0 0' }}>
                      <b>{data.precision.signature.title}.</b> {data.precision.signature.summary}
                    </p>
                    <div className="cx-wrap" style={{ marginTop: 6 }}>
                      {data.precision.signature.markers.map((m) => (
                        <Badge key={m.gene} tone="brand" icon="dna">{`${m.gene} ${m.variant} · ${m.effect}`}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="mx-overline">{t('nextTest')}</span>
                    <p className="mx-sm" style={{ margin: '2px 0 0' }}>
                      <b>{data.precision.next_best_test.name}.</b> {data.precision.next_best_test.rationale}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
            <Tabs label={t('viewsLabel')} items={views} selected={view} onSelect={(id) => update({ view: id === 'routes' ? null : id })} />
            <div role="tabpanel" aria-label={views.find((v) => v.id === view)?.label}>
              {view === 'routes' ? <RoutesView data={data} selectedId={routeId} onSelect={(id) => update({ route: id })} /> : null}
              {view === 'interactions' ? <InteractionsView key={data.patient.id} patient={data.patient} /> : null}
              {view === 'synthesis' ? <SynthesisView data={data} onOpenRoute={(id) => update({ view: null, route: id })} /> : null}
            </div>
            <p className="mx-caption mx-muted" style={{ margin: 0 }}>
              {data.disclaimer}
            </p>
          </>
        )}
      </QueryState>
    </div>
  );
}
