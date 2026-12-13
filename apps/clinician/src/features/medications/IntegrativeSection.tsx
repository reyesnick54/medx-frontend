import type { UseQueryResult } from '@tanstack/react-query';
import { QueryState, useApp } from '@medx/app-kit';
import { DraftBanner, EvidenceChip, RegulatoryGate } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Badge, Card } from '@medx/ui';
import type { EvidenceTier } from '@medx/clinical';
import type { IntegrativeAssessment, IntegrativeAssessmentsResponse } from './guards';
import { NS } from './strings';

function tierFromKnowledge(tiers: string[] | undefined, index: number): EvidenceTier {
  const raw = tiers?.[index] ?? tiers?.[0] ?? '';
  const m = raw.match(/T?([1-5])/i);
  if (m) return Number(m[1]) as EvidenceTier;
  return index === 0 ? 4 : 5;
}

function AssessmentCard({ assessment }: { assessment: IntegrativeAssessment }) {
  const { t } = useTranslation(NS);
  const refs = assessment.source_refs ?? [];
  return (
    <article className="mx-card mx-card--dense" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="mx-row" style={{ justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h3 className="mx-sm" style={{ margin: 0 }}>
          {assessment.intervention_id}
        </h3>
        <Badge tone="neutral">{assessment.overall_recommendation}</Badge>
      </div>
      <p className="mx-sm mx-muted" style={{ margin: 0 }}>
        {t('integrativeDisposition')}: {assessment.evidence_grade} · {assessment.quality_screen}
      </p>
      <div className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <span className="mx-sm">{t('integrativeEvidence')}:</span>
        {refs.length ? (
          refs.map((ref: string, i: number) => (
            <EvidenceChip
              key={ref}
              evidence={{
                id: ref,
                tier: tierFromKnowledge(assessment.knowledge_tiers, i),
                title: ref,
              }}
            />
          ))
        ) : (
          <Badge tone="warning">{t('unknown')}</Badge>
        )}
      </div>
      <SafetyNotes assessment={assessment} />
      <DraftBanner meta={assessment.draft_notice} />
    </article>
  );
}

function SafetyNotes({ assessment }: { assessment: IntegrativeAssessment }) {
  const { t } = useTranslation(NS);
  const notes = assessment.safety_screen?.notes ?? [];
  const refs = assessment.safety_screen?.refs ?? [];
  return (
    <div>
      <span className="mx-sm">{t('integrativeInteractions')}</span>
      <ul className="mx-sm" style={{ margin: '4px 0 0', paddingInlineStart: '1.25rem' }}>
        {notes.map((n: string) => (
          <li key={n}>{n}</li>
        ))}
        {refs.map((r: string) => (
          <li key={r} className="mx-mono">
            {r}
          </li>
        ))}
        {!notes.length && !refs.length ? <li>{t('emDash')}</li> : null}
      </ul>
    </div>
  );
}

export function IntegrativeSection({ query }: { query: UseQueryResult<IntegrativeAssessmentsResponse> }) {
  const { t } = useTranslation(NS);
  const { demo } = useApp();
  const mode = demo ? 'demo' : 'clinical';

  return (
    <QueryState query={query} label={t('integrativeTitle')} isEmpty={(d) => !d.assessments?.length} empty={t('emDash')}>
      {(data) => (
        <RegulatoryGate regulatoryClass="non_device_cds" mode={mode}>
          <Card dense title={t('integrativeTitle')}>
            <DraftBanner meta={data.draft_notice} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(data.assessments ?? []).map((a: IntegrativeAssessment) => (
                <AssessmentCard key={a.intervention_id} assessment={a} />
              ))}
            </div>
          </Card>
        </RegulatoryGate>
      )}
    </QueryState>
  );
}