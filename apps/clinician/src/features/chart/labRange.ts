import type { Tone } from '@medx/ui';

export interface LabRange {
  low: number;
  high: number;
  criticalLow?: number;
  criticalHigh?: number;
}

/** Synthetic reference intervals for demo LOINC codes (not patient-specific targets). */
export const LAB_REFERENCE: Record<string, LabRange> = {
  '4548-4': { low: 4.0, high: 5.6, criticalHigh: 9.0 },
  '2160-0': { low: 0.6, high: 1.2, criticalHigh: 2.5 },
};

export function labRangeForCode(code: string | undefined): LabRange | undefined {
  if (!code) return undefined;
  return LAB_REFERENCE[code];
}

export function labBadgeTone(value: number, range: LabRange | undefined): Tone {
  if (!range || Number.isNaN(value)) return 'neutral';
  const { low, high, criticalLow, criticalHigh } = range;
  if ((criticalLow !== undefined && value < criticalLow) || (criticalHigh !== undefined && value > criticalHigh)) {
    return 'critical';
  }
  if (value < low || value > high) return 'warning';
  return 'normal';
}

export function labRangeLabel(range: LabRange, unit: string): string {
  return `${range.low}–${range.high} ${unit}`.trim();
}