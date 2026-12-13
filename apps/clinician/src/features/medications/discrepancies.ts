import type { MedRecDiscrepancy } from './guards';

export function groupDiscrepanciesByKind(discrepancies: MedRecDiscrepancy[]): Record<string, MedRecDiscrepancy[]> {
  const groups: Record<string, MedRecDiscrepancy[]> = {};
  for (const d of discrepancies) {
    const key = d.kind || 'other';
    (groups[key] ??= []).push(d);
  }
  return groups;
}

export function sortDiscrepancyKinds(kinds: string[]): string[] {
  return [...kinds].sort((a, b) => a.localeCompare(b));
}