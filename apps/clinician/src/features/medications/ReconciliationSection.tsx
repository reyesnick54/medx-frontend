import { useMemo } from 'react';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { QueryState } from '@medx/app-kit';
import { ApprovalActions, DraftBanner } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Card } from '@medx/ui';
import { formatCanonicalSince, formatSourceList, proposalSourceVersions } from './format';
import {
  parseDiscrepancies,
  parseProposals,
  type CanonicalMedicationEntry,
  type MedRecDiscrepancy,
  type ReconciliationView,
} from './guards';
import type { ReconcilePayload } from './useMedicationQueries';
import { NS } from './strings';

function CanonicalTable({ rows, emptyLabel }: { rows: CanonicalMedicationEntry[]; emptyLabel: string }) {
  const { t } = useTranslation(NS);
  if (!rows.length) {
    return <p className="mx-sm mx-muted" style={{ margin: 0 }}>{emptyLabel}</p>;
  }
  return (
    <div className="mx-scroll">
      <table className="mx-table">
        <caption className="mx-visually-hidden">{t('canonicalCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('colName')}</th>
            <th scope="col">{t('colDose')}</th>
            <th scope="col">{t('colRoute')}</th>
            <th scope="col">{t('colFrequency')}</th>
            <th scope="col">{t('colSource')}</th>
            <th scope="col">{t('colSince')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.entry_id}>
              <td>
                <div>{row.display_name}</div>
                {row.rxcui ? <div className="mx-mono mx-sm mx-muted">RxNorm {row.rxcui}</div> : null}
              </td>
              <td>{row.dose_text || t('emDash')}</td>
              <td>{t('emDash')}</td>
              <td>{t('emDash')}</td>
              <td>{formatSourceList(row.sources)}</td>
              <td>{formatCanonicalSince(row.clinician_approved_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DiscrepancyCard({
  discrepancy,
  proposalName,
  sourceVersions,
  onResolve,
  busy,
}: {
  discrepancy: MedRecDiscrepancy;
  proposalName?: string;
  sourceVersions: { source: string; detail: string }[];
  onResolve: () => void;
  busy: boolean;
}) {
  const { t } = useTranslation(NS);
  return (
    <div className="mx-card mx-card--dense" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <span className="mx-mono mx-sm mx-muted">{discrepancy.kind}</span>
        <p className="mx-sm" style={{ margin: '6px 0 0' }}>
          {discrepancy.message}
        </p>
        {proposalName ? (
          <p className="mx-sm mx-muted" style={{ margin: '4px 0 0' }}>
            {proposalName}
          </p>
        ) : null}
      </div>
      {sourceVersions.length ? (
        <ul className="mx-sm" style={{ margin: 0, paddingInlineStart: '1.25rem' }}>
          {sourceVersions.map((s) => (
            <li key={`${s.source}-${s.detail}`}>
              <span className="mx-mono">{s.source}</span>: {s.detail}
            </li>
          ))}
        </ul>
      ) : null}
      <ApprovalActions
        approveLabel={t('resolveDiscrepancy')}
        attestation={t('resolveAttestation')}
        busy={busy}
        onApprove={onResolve}
      />
    </div>
  );
}

export function ReconciliationSection({
  query,
  reconcile,
}: {
  query: UseQueryResult<ReconciliationView>;
  reconcile: UseMutationResult<ReconciliationView, Error, ReconcilePayload>;
}) {
  const { t } = useTranslation(NS);
  const proposals = useMemo(() => (query.data ? parseProposals(query.data.proposed_medications) : []), [query.data]);
  const proposalById = useMemo(() => new Map(proposals.map((p) => [p.proposal_id, p])), [proposals]);

  return (
    <QueryState query={query} label={t('reconciliationTitle')}>
      {(view) => {
        const discrepancies = parseDiscrepancies(view.discrepancies);
        const canonical = view.canonical_medications ?? [];
        return (
          <Card dense title={t('reconciliationTitle')}>
            <DraftBanner meta={view.draft_notice} />
            <CanonicalTable rows={canonical} emptyLabel={t('canonicalEmpty')} />
            {discrepancies.length ? (
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 className="mx-sm" style={{ margin: 0 }}>
                  {t('discrepanciesTitle')}
                </h3>
                {discrepancies.map((d) => {
                  const proposal = d.proposal_id ? proposalById.get(d.proposal_id) : undefined;
                  const versions = proposalSourceVersions(proposal, d);
                  return (
                    <DiscrepancyCard
                      key={d.discrepancy_id}
                      discrepancy={d}
                      proposalName={proposal?.display_name}
                      sourceVersions={versions}
                      busy={reconcile.isPending}
                      onResolve={() =>
                        reconcile.mutate({
                          action: 'resolve_discrepancy',
                          discrepancy_id: d.discrepancy_id,
                          resolution_note: 'Resolved in clinician workspace (synthetic)',
                          clinician_display_name: 'Dr. Layla Haddad',
                        })
                      }
                    />
                  );
                })}
              </div>
            ) : null}
          </Card>
        );
      }}
    </QueryState>
  );
}