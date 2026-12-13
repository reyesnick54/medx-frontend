import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { ApiError, DemoBanner, HeaderControls, QueryState, unwrap, useApp } from '@medx/app-kit';
import {
  ApprovalActions,
  BasisPanel,
  DifferentialChart,
  DraftBanner,
  RouteScoreTable,
} from '@medx/clinical';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, Chip, PageHeader } from '@medx/ui';
import { evidenceFromRoute } from './evidence';
import {
  clampRouteScore,
  firstSelectableRouteId,
  isRouteGated,
  mapTreatmentRoutesToRows,
} from './mapRoutes';
import { PatientPreviewDialog } from './PatientPreviewDialog';
import { checkRemainderMismatch, mapDifferentialItems } from './remainder';
import { NS } from './strings';
import type { ClinicianPrecisionView, PatientReleaseRecord, TreatmentRouteRow } from './types';

import './strings';

export function Precision() {
  const { caseId = '' } = useParams<{ caseId: string }>();
  const { api } = useApp();
  const { t } = useTranslation(NS);
  const qc = useQueryClient();

  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [routeApproved, setRouteApproved] = useState(false);
  const [releaseRecord, setReleaseRecord] = useState<PatientReleaseRecord | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);

  const caseQuery = useQuery({
    queryKey: ['precision', caseId, 'clinician'],
    queryFn: async () =>
      (await unwrap(
        api.GET('/api/medical/precision/cases/{case_id}/clinician', { params: { path: { case_id: caseId } } }),
      )) as ClinicianPrecisionView,
    enabled: Boolean(caseId),
  });

  useEffect(() => {
    const view = caseQuery.data;
    if (!view || selectedId) return;
    const first = firstSelectableRouteId(view.routes);
    if (first) setSelectedId(first);
  }, [caseQuery.data, selectedId]);

  const dimensionsQuery = useQuery({
    queryKey: ['precision', caseId, 'dimensions', selectedId],
    queryFn: async () =>
      (await unwrap(
        api.GET('/api/medical/precision/cases/{case_id}/routes/{route_id}/dimensions', {
          params: { path: { case_id: caseId, route_id: selectedId! } },
        }),
      )) as TreatmentRouteRow,
    enabled: Boolean(caseId && selectedId && !isRouteGatedOnView(caseQuery.data, selectedId)),
  });

  const releaseMutation = useMutation({
    mutationFn: async () =>
      (await unwrap(
        api.POST('/api/medical/precision/cases/{case_id}/patient-release', { params: { path: { case_id: caseId } } }),
      )) as PatientReleaseRecord,
    onSuccess: (record: PatientReleaseRecord) => {
      setReleaseRecord(record);
      setReleaseError(null);
      void qc.invalidateQueries({ queryKey: ['precision', caseId] });
    },
    onError: (err) => {
      setReleaseError(err instanceof ApiError ? err.message : t('releaseFailed'));
    },
  });

  const handleSelectRoute = (id: string) => {
    const view = caseQuery.data;
    if (!view) return;
    const row = view.routes.find((r) => r.route_id === id);
    if (row && isRouteGated(row)) return;
    setSelectedId(id);
    setRouteApproved(false);
    setReleaseRecord(null);
    setReleaseError(null);
  };

  return (
    <>
      <DemoBanner />
      <QueryState query={caseQuery} label={t('loading')}>
        {(view) => (
          <PrecisionBody
            view={view}
            selectedId={selectedId}
            onSelectRoute={handleSelectRoute}
            routeApproved={routeApproved}
            onApproveRoute={() => setRouteApproved(true)}
            releaseRecord={releaseRecord}
            releaseError={releaseError}
            releaseBusy={releaseMutation.isPending}
            onRelease={() => releaseMutation.mutate()}
            previewOpen={previewOpen}
            onPreviewOpen={() => setPreviewOpen(true)}
            onPreviewClose={() => setPreviewOpen(false)}
            dimensions={dimensionsQuery}
            t={t}
          />
        )}
      </QueryState>
    </>
  );
}

function isRouteGatedOnView(view: ClinicianPrecisionView | undefined, routeId: string | undefined): boolean {
  if (!view || !routeId) return true;
  const row = view.routes.find((r) => r.route_id === routeId);
  return row ? isRouteGated(row) : true;
}

function PrecisionBody({
  view,
  selectedId,
  onSelectRoute,
  routeApproved,
  onApproveRoute,
  releaseRecord,
  releaseError,
  releaseBusy,
  onRelease,
  previewOpen,
  onPreviewOpen,
  onPreviewClose,
  dimensions,
  t,
}: {
  view: ClinicianPrecisionView;
  selectedId: string | undefined;
  onSelectRoute: (id: string) => void;
  routeApproved: boolean;
  onApproveRoute: () => void;
  releaseRecord: PatientReleaseRecord | null;
  releaseError: string | null;
  releaseBusy: boolean;
  onRelease: () => void;
  previewOpen: boolean;
  onPreviewOpen: () => void;
  onPreviewClose: () => void;
  dimensions: ReturnType<typeof useQuery<TreatmentRouteRow>>;
  t: (key: string, opts?: Record<string, unknown>) => string;
}) {
  const rows = useMemo(() => mapTreatmentRoutesToRows(view.routes), [view.routes]);
  const selectedRow = view.routes.find((r) => r.route_id === selectedId);
  const remainder = checkRemainderMismatch(view.differential, view.remainder_probability);
  const chartItems = mapDifferentialItems(view.differential);
  const released = Boolean(releaseRecord?.approved);
  const showBasis = selectedRow && !isRouteGated(selectedRow);

  return (
    <>
      <PageHeader
        display={false}
        overline={t('overline')}
        title={view.signature.title}
        actions={<HeaderControls extra={<Chip icon="dna">{view.signature.summary.slice(0, 48)}…</Chip>} />}
      />
      {released && releaseRecord ? (
        <Badge tone="normal" icon="check">
          {t('releasedBy', {
            name: releaseRecord.approved_by ?? '—',
            time: formatInstant(releaseRecord.approved_at),
          })}
        </Badge>
      ) : (
        <>
          <DraftBanner meta={view.draft_notice} />
          {routeApproved ? (
            <div style={{ marginBlockStart: 8 }}>
              <Badge tone="normal" icon="check">
                {t('routeApproved')}
              </Badge>
            </div>
          ) : null}
        </>
      )}
      <Card
        dense
        title={t('rankedRoutes')}
        actions={
          <span className="mx-sm mx-muted">{t('ceilingNote', { score: view.ceiling_score.toFixed(2) })}</span>
        }
      >
        <RouteScoreTable routes={rows} selectedId={selectedId} onSelect={onSelectRoute} caption={t('rankedRoutes')} />
      </Card>
      {showBasis ? (
        <QueryState query={dimensions} label={t('loadingDimensions')}>
          {(dimRow) => (
            <BasisSection
              row={dimRow}
              title={t('whyScore', { name: dimRow.name, score: clampRouteScore(dimRow.score).toFixed(2) })}
              t={t}
            />
          )}
        </QueryState>
      ) : (
        <p className="mx-sm mx-muted">{selectedRow && isRouteGated(selectedRow) ? t('gatedRouteBasis') : t('noRouteSelected')}</p>
      )}
      <div className="mx-cols">
        <Card
          dense
          title={t('differentialTitle')}
          actions={
            <span className="mx-row" style={{ gap: 8 }}>
              {remainder.mismatch ? (
                <Badge tone="warning" icon="alert">
                  {t('remainderMismatch')}
                </Badge>
              ) : null}
              <Badge>{t('differentialBadge')}</Badge>
            </span>
          }
        >
          <DifferentialChart items={chartItems} />
          <p className="mx-sm" style={{ marginBlockStart: 12 }}>
            <b>{t('suggestedTest')}:</b> {view.next_best_test.name}
            <br />
            <span className="mx-muted">{view.next_best_test.rationale}</span>
          </p>
        </Card>
        <Card dense title={t('signatureTitle')}>
          <p className="mx-sm" style={{ margin: 0 }}>
            {view.signature.summary}
          </p>
          {view.signature.markers?.length ? (
            <ul className="mx-sm mx-muted">
              {view.signature.markers.map((m: NonNullable<ClinicianPrecisionView['signature']['markers']>[number]) => (
                <li key={`${m.gene}-${m.variant}`}>
                  {m.gene} {m.variant} — {m.effect}
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
        <Card dense title={t('decision')}>
          {released ? null : (
            <>
              {routeApproved ? (
                <DecisionStack>
                  <Button type="button" variant="ghost" onClick={onPreviewOpen}>
                    {t('previewPatient')}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    icon="message"
                    disabled={releaseBusy || released}
                    onClick={onRelease}
                  >
                    {t('releasePatient')}
                  </Button>
                  {releaseError ? (
                    <Badge tone="critical" icon="alert">
                      {releaseError}
                    </Badge>
                  ) : null}
                </DecisionStack>
              ) : (
                <ApprovalActions
                  approveLabel={t('approveRoute')}
                  attestation={t('attestation')}
                  onApprove={onApproveRoute}
                  onEdit={() => undefined}
                  busy={!selectedRow || isRouteGated(selectedRow)}
                />
              )}
            </>
          )}
        </Card>
      </div>
      <PatientPreviewDialog caseId={view.case_id} open={previewOpen} onClose={onPreviewClose} />
    </>
  );
}

function BasisSection({
  row,
  title,
  t,
}: {
  row: TreatmentRouteRow;
  title: string;
  t: (key: string) => string;
}) {
  const evidence = evidenceFromRoute(row);
  const sensitivityText =
    row.score_sensitivity?.length
      ? row.score_sensitivity
          .map((s: NonNullable<TreatmentRouteRow['score_sensitivity']>[number]) => `${s.factor}: ${s.direction} (${s.magnitude})`)
          .join(' · ')
      : undefined;

  return (
    <BasisPanel
      defaultOpen
      title={title}
      basis={{
        inputs: (
          <DimensionTable
            rows={row.dimension_breakdown ?? []}
            labels={{ dimension: t('dimensionCol'), weight: t('weightCol'), contribution: t('contributionCol') }}
          />
        ),
        logic: row.role_label,
        uncertainty: sensitivityText ? (
          <>
            <p style={{ margin: 0 }}>{t('sensitivityTitle')}</p>
            <p className="mx-sm" style={{ margin: 0 }}>
              {sensitivityText}
            </p>
          </>
        ) : undefined,
        regulatory: t('regulatoryBasis'),
        modelPath: t('modelPath'),
        evidence,
      }}
    />
  );
}

function DimensionTable({
  rows,
  labels,
}: {
  rows: NonNullable<TreatmentRouteRow['dimension_breakdown']>;
  labels: { dimension: string; weight: string; contribution: string };
}) {
  if (!rows.length) return <span className="mx-muted">—</span>;
  return (
    <div className="mx-scroll">
      <table className="mx-table mx-table--compact">
        <thead>
          <tr>
            <th scope="col">{labels.dimension}</th>
            <th scope="col">{labels.weight}</th>
            <th scope="col">{labels.contribution}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d: NonNullable<TreatmentRouteRow['dimension_breakdown']>[number]) => (
            <tr key={d.dimension}>
              <td>{d.dimension}</td>
              <td className="mx-num">{d.weight.toFixed(2)}</td>
              <td className="mx-num">{(d.score * d.weight).toFixed(3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DecisionStack({ children }: { children: ReactNode }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>{children}</div>;
}

function formatInstant(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
  } catch {
    return iso;
  }
}