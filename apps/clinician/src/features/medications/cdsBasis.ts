import type { Basis, EvidenceRef } from '@medx/clinical';
import type { CdsBasis } from './guards';

function tierFromSource(source: string, index: number): EvidenceRef['tier'] {
  const s = source.toLowerCase();
  if (s.includes('rct') || s.includes('guideline') || s.includes('cpic')) return 1;
  if (s.includes('cohort') || s.includes('observ')) return 2;
  if (s.includes('case')) return 3;
  if (s.includes('traditional') || s.includes('integrative')) return 4;
  if (index > 2) return 5;
  return 3;
}

export function cdsBasisToPanel(basis: CdsBasis | undefined, fallbackRegulatory: string): Basis {
  const sources = basis?.sources ?? [];
  const evidence: EvidenceRef[] = sources.map((title: string, i: number) => ({
    id: `src-${i}`,
    tier: tierFromSource(title, i),
    title,
  }));
  return {
    inputs: (basis?.inputs_used ?? []).join(' · ') || '—',
    logic: basis?.logic_version || 'Deterministic clinical rules',
    uncertainty: basis?.uncertainty || undefined,
    regulatory: fallbackRegulatory,
    evidence,
  };
}

export function findingBasis(finding: { mechanism: string; message: string; evidence_pointer: string; source_id: string; source_version: string }, shared?: CdsBasis): Basis {
  const evidence: EvidenceRef[] = [
    {
      id: finding.evidence_pointer || finding.source_id,
      tier: 2,
      title: `${finding.source_id} ${finding.source_version}`.trim(),
    },
  ];
  return {
    inputs: finding.mechanism,
    logic: shared?.logic_version || 'Interaction knowledge graph (R2)',
    uncertainty: shared?.uncertainty || undefined,
    regulatory: 'Non-device CDS — interaction screening for clinician review',
    evidence: evidence.length ? evidence : cdsBasisToPanel(shared, '').evidence,
  };
}