import type { MedRecDiscrepancy, MedRecProposal } from './guards';

export function formatSourceList(sources: string[] | undefined): string {
  if (!sources?.length) return '—';
  return sources.join(', ');
}

export function formatCanonicalSince(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(d);
}

export function proposalSourceVersions(
  proposal: MedRecProposal | undefined,
  discrepancy: MedRecDiscrepancy,
): { source: string; detail: string }[] {
  const out: { source: string; detail: string }[] = [];
  const lines = proposal?.contributing_lines ?? [];
  if (lines.length) {
    for (const line of lines) {
      const parts = [line.dose_text, line.route_text, line.frequency_text].filter(Boolean);
      out.push({
        source: line.source || 'source',
        detail: parts.join(' · ') || line.display_name || '—',
      });
    }
    return out;
  }
  const doses = discrepancy.details?.dose_texts;
  const sources = discrepancy.details?.sources;
  if (Array.isArray(doses) && Array.isArray(sources)) {
    const doseList = doses.filter((d): d is string => typeof d === 'string');
    const sourceList = sources.filter((s): s is string => typeof s === 'string');
    sourceList.forEach((source, i) => {
      out.push({ source, detail: doseList[i] ?? doseList.join(' / ') ?? '—' });
    });
  }
  if (!out.length && typeof discrepancy.details?.therapy_key === 'string') {
    out.push({ source: 'ehr', detail: discrepancy.details.therapy_key });
  }
  if (!out.length && typeof discrepancy.details?.display_name === 'string') {
    out.push({ source: 'pharmacy', detail: discrepancy.details.display_name });
  }
  return out;
}