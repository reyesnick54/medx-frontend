import type { EvidenceRef } from '@medx/clinical';
import type { TreatmentRouteRow } from './types';

/** Collect citation labels from dimension breakdown as tiered evidence chips. */
export function evidenceFromRoute(row: TreatmentRouteRow | undefined): EvidenceRef[] {
  if (!row?.dimension_breakdown?.length) return [];
  const out: EvidenceRef[] = [];
  for (const dim of row.dimension_breakdown) {
    for (const cite of dim.citations ?? []) {
      out.push({
        id: cite.id,
        title: cite.label,
        tier: tierForCitation(cite.id, cite.label),
      });
    }
  }
  const seen = new Set<string>();
  return out.filter((e) => {
    if (seen.has(e.id)) return false;
    seen.add(e.id);
    return true;
  });
}

function tierForCitation(id: string, label: string): EvidenceRef['tier'] {
  const hay = `${id} ${label}`.toLowerCase();
  if (hay.includes('label') || hay.includes('meta') || hay.includes('rct')) return 1;
  if (hay.includes('clinpgx') || hay.includes('guideline')) return 2;
  if (hay.includes('formulary') || hay.includes('fixture')) return 3;
  if (hay.includes('graph')) return 4;
  return 2;
}