import { useState } from 'react';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { QueryState } from '@medx/app-kit';
import { BasisPanel, DraftBanner } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card } from '@medx/ui';
import { cdsBasisToPanel } from './cdsBasis';
import {
  parsePgxPhenotypes,
  type CanonicalMedicationEntry,
  type PgxProfileResponse,
  type PgxRecommendation,
  type PgxReviewTask,
} from './guards';
import { NS } from './strings';

export function PgxSection({
  profileQuery,
  recommend,
  canonical,
}: {
  profileQuery: UseQueryResult<PgxProfileResponse>;
  recommend: UseMutationResult<PgxRecommendation, Error, { gene: string; phenotype: string; drug: string }>;
  canonical: CanonicalMedicationEntry[];
}) {
  const { t } = useTranslation(NS);
  const [selectedEntryId, setSelectedEntryId] = useState<string>(canonical[0]?.entry_id ?? '');
  const selected = canonical.find((c) => c.entry_id === selectedEntryId) ?? canonical[0];
  const [pickedGene, setPickedGene] = useState('');

  return (
    <QueryState query={profileQuery} label={t('pgxTitle')}>
      {(profile) => {
        const phenotypes = parsePgxPhenotypes(profile.phenotypes);
        const geneForCheck = pickedGene || phenotypes[0]?.gene || '';
        const phenoRow = phenotypes.find((p) => p.gene === geneForCheck) ?? phenotypes[0];
        return (
          <Card dense title={t('pgxTitle')}>
            <DraftBanner meta={profile.draft_notice} />
            <div className="mx-scroll">
              <table className="mx-table">
                <thead>
                  <tr>
                    <th scope="col">{t('pgxGene')}</th>
                    <th scope="col">{t('pgxDiplotype')}</th>
                    <th scope="col">{t('pgxPhenotype')}</th>
                  </tr>
                </thead>
                <tbody>
                  {phenotypes.map((row) => (
                    <tr key={row.gene}>
                      <td className="mx-mono">
                        <button type="button" className="mx-sm" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setPickedGene(row.gene)}>
                          {row.gene}
                        </button>
                      </td>
                      <td className="mx-mono">{row.diplotype || t('emDash')}</td>
                      <td>{row.phenotype}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {profile.review_tasks.length ? (
              <div style={{ marginTop: 12 }}>
                <h3 className="mx-sm" style={{ margin: '0 0 8px' }}>
                  {t('pgxReviewTasks')}
                </h3>
                <ul className="mx-sm" style={{ margin: 0, paddingInlineStart: '1.25rem' }}>
                  {profile.review_tasks.map((task: PgxReviewTask) => (
                    <li key={task.task_id}>
                      <span className="mx-mono">{task.gene}</span>: {task.lab_phenotype} vs {task.pharmcat_phenotype}{' '}
                      <Badge tone="warning">{task.status}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label className="mx-sm" htmlFor="med-pgx-select">
                {t('selectMedication')}
              </label>
              <select
                id="med-pgx-select"
                className="mx-sm"
                value={selectedEntryId}
                onChange={(e) => setSelectedEntryId(e.target.value)}
              >
                {canonical.map((c) => (
                  <option key={c.entry_id} value={c.entry_id}>
                    {c.display_name}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                disabled={!selected || !phenoRow || recommend.isPending}
                onClick={() => {
                  if (!phenoRow || !selected) return;
                  recommend.mutate({
                    gene: phenoRow.gene,
                    phenotype: phenoRow.phenotype,
                    drug: selected.display_name,
                  });
                }}
              >
                {t('checkPgx')}
              </Button>
            </div>
            {recommend.data ? (
              <div style={{ marginTop: 16 }}>
                <DraftBanner meta={recommend.data.draft_notice} />
                <p className="mx-sm" style={{ margin: '8px 0' }}>
                  {recommend.data.recommendation_text}
                </p>
                <Badge tone="neutral">{recommend.data.strength}</Badge>
                <BasisPanel
                  defaultOpen
                  basis={cdsBasisToPanel(recommend.data.basis, 'Pharmacogenomics CDS — CPIC-aligned, clinician review')}
                />
              </div>
            ) : null}
          </Card>
        );
      }}
    </QueryState>
  );
}