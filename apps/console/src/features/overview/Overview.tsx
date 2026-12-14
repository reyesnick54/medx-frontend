import { DemoBanner, HeaderControls, QueryState, useHasCapability } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, Chip, LinkButton, PageHeader, RailSection, StatTiles, Timeline } from '@medx/ui';
import { CAP_POLICY_ADMIN } from './capabilities';
import { DemoDataBadge } from './DemoDataBadge';
import { formatDateTime } from './format';
import { GateBadge } from './GateBadges';
import { safetyGatesForStatus } from './gates';
import {
  breakGlassInWindow,
  citationMismatchesBlocked,
  modelCalls24h,
  openBreakGlassCount,
  type MonitoringDashboard,
  type ModelMetricsSummary,
} from './overviewStats';
import {
  useActiveDirectoryCountQuery,
  useBreakGlassPreviewQuery,
  useModelDashboardQuery,
  useRecentAuditQuery,
  useSystemStatusQuery,
} from './queries';
import { NS } from './strings';

type ModelRow = ModelMetricsSummary & { model_id?: string; task_id?: string; latency_p95_ms?: number; thresholds_breached?: string[] };

function breakGlassStatusKey(status: string): 'statusJustified' | 'statusNotJustified' | 'statusPending' {
  if (status === 'justified') return 'statusJustified';
  if (status === 'not_justified') return 'statusNotJustified';
  return 'statusPending';
}

function modelRows(models: ModelRow[] | undefined) {
  return (models ?? []).map((m) => {
    const cite = Math.round((1 - (m.citation_failure_rate ?? 0)) * 100);
    const watch = (m.thresholds_breached ?? []).length > 0;
    return { id: m.model_id, name: m.model_id, task: m.task_id, p95: m.latency_p95_ms ?? 0, cite, watch };
  });
}

export function Overview() {
  const { t } = useTranslation();
  const { t: to } = useTranslation(NS);
  const { i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const canPolicy = useHasCapability(CAP_POLICY_ADMIN);
  const statusQuery = useSystemStatusQuery();
  const dashboardQuery = useModelDashboardQuery();
  const breakGlassQuery = useBreakGlassPreviewQuery();
  const directoryQuery = useActiveDirectoryCountQuery();

  const breakGlassCount =
    canPolicy && breakGlassQuery.data ? breakGlassInWindow(breakGlassQuery.data.items) : null;
  const activeAccounts = canPolicy && directoryQuery.data !== undefined ? directoryQuery.data : null;

  return (
    <>
      <DemoBanner />
      <PageHeader
        overline={to('pageOverline')}
        title={t('console.title')}
        actions={
          <HeaderControls
            extra={
              <QueryState query={statusQuery} label={to('safetyGatesRegion')}>
                {(result) => (
                  <Chip icon="shield">{to('profileChip', { profile: result.status.deployment_profile })}</Chip>
                )}
              </QueryState>
            }
          />
        }
      />
      <QueryState query={statusQuery}>{(result) => (result.fromFixture ? <DemoDataBadge /> : null)}</QueryState>

      <QueryState query={dashboardQuery} label={t('console.models')}>
        {(dashboard) => (
          <StatTiles
            large
            items={[
              { label: to('statActiveSessions'), value: activeAccounts ?? '—' },
              { label: to('statBreakGlass7d'), value: breakGlassCount ?? '—' },
              { label: to('statModelCalls'), value: modelCalls24h(dashboard as MonitoringDashboard).toLocaleString(locale) },
              {
                label: to('statCitationBlocked'),
                value: citationMismatchesBlocked(dashboard as MonitoringDashboard).toLocaleString(locale),
              },
            ]}
          />
        )}
      </QueryState>

      {canPolicy ? (
        <QueryState query={breakGlassQuery} label={t('console.breakGlass')}>
          {(data) => {
            const open = openBreakGlassCount(data.items);
            return (
              <Card
                dense
                title={t('console.breakGlass')}
                actions={open > 0 ? <Badge tone="warning" icon="alert">{to('breakGlassOpen', { count: open })}</Badge> : undefined}
              >
                <div className="mx-scroll">
                  <table className="mx-table">
                    <thead>
                      <tr>
                        <th scope="col">{to('colWhen')}</th>
                        <th scope="col">{to('colUser')}</th>
                        <th scope="col">{to('colPatient')}</th>
                        <th scope="col">{to('colReason')}</th>
                        <th scope="col">{to('colStatus')}</th>
                        <th scope="col"><span className="mx-visually-hidden">{to('colAction')}</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.slice(0, 5).map((b) => (
                        <tr key={b.grant_id}>
                          <td className="mx-num" style={{ whiteSpace: 'nowrap' }}>
                            {formatDateTime(b.created_at, locale)}
                          </td>
                          <td>
                            <b>{b.actor_id}</b>
                          </td>
                          <td>
                            <span className="mx-code" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                              {b.patient_id}
                            </span>
                          </td>
                          <td>{b.reason}</td>
                          <td>
                            <Badge tone={b.review_status === 'pending' ? 'warning' : 'normal'}>
                              {to(breakGlassStatusKey(b.review_status))}
                            </Badge>
                          </td>
                          <td style={{ textAlign: 'end' }}>
                            <LinkButton size="sm" href={`break-glass#${b.grant_id}`}>
                              {to('reviewLink')}
                            </LinkButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            );
          }}
        </QueryState>
      ) : (
        <Card dense title={t('console.breakGlass')}>
          <p className="mx-muted">{to('noPolicyAdmin')}</p>
        </Card>
      )}

      <QueryState query={dashboardQuery} label={t('console.models')}>
        {(dashboard) => {
          const rows = modelRows((dashboard as MonitoringDashboard & { models?: ModelRow[] }).models);
          return (
            <Card
              dense
              title={t('console.models')}
              actions={
                <span className="mx-sm mx-muted">
                  {to('modelFootnote')}{' '}
                  <LinkButton size="sm" href="models">
                    {to('modelsFullLink')}
                  </LinkButton>
                </span>
              }
            >
              <div className="mx-scroll">
                <table className="mx-table">
                  <thead>
                    <tr>
                      <th scope="col">{to('modelCol')}</th>
                      <th scope="col">{to('modelP95')}</th>
                      <th scope="col">{to('modelCitation')}</th>
                      <th scope="col">{to('modelDrift')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <b>{m.name}</b>
                          <br />
                          <span className="mx-muted">{m.task}</span>
                        </td>
                        <td className="mx-num">{(m.p95 / 1000).toFixed(1)} s</td>
                        <td style={{ width: 180 }}>
                          <span className="mx-row" style={{ gap: 8 }}>
                            <span className="mx-bar" style={{ flex: 1 }} role="img" aria-label={`${m.cite}%`}>
                              <i style={{ width: `${m.cite}%` }} />
                            </span>
                            <b className="mx-num">{m.cite}%</b>
                          </span>
                        </td>
                        <td>
                          <Badge tone={m.watch ? 'warning' : 'normal'}>
                            {m.watch ? to('modelDriftWatch') : to('modelDriftStable')}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          );
        }}
      </QueryState>
    </>
  );
}

export function OverviewRail() {
  const { t } = useTranslation();
  const { t: to } = useTranslation(NS);
  const { i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const statusQuery = useSystemStatusQuery();
  const auditQuery = useRecentAuditQuery();

  return (
    <>
      <QueryState query={statusQuery} label={t('console.gates')}>
        {(result) => {
          const gates = safetyGatesForStatus(result.status);
          return (
            <>
              {result.fromFixture ? <DemoDataBadge /> : null}
              <RailSection title={t('console.gates')}>
                <div className="mx-card mx-card--dense">
                  {gates.map((gate) => (
                    <div className="mx-kv" key={gate.id}>
                      <span>{to(gate.labelKey)}</span>
                      <GateBadge gate={gate} />
                    </div>
                  ))}
                </div>
              </RailSection>
            </>
          );
        }}
      </QueryState>
      <QueryState query={auditQuery} label={to('recentAudit')}>
        {(result) => (
          <RailSection title={to('recentAudit')}>
            {result.fromFixture ? <DemoDataBadge /> : null}
            <div className="mx-card mx-card--dense">
              <Timeline
                items={result.page.items.map((e) => ({
                  id: String(e.seq),
                  tone: e.domain === 'gateway' ? 'warning' : 'info',
                  category: e.domain,
                  title: <b>{e.summary}</b>,
                  date: formatDateTime(e.recorded_at, locale),
                }))}
              />
            </div>
          </RailSection>
        )}
      </QueryState>
    </>
  );
}