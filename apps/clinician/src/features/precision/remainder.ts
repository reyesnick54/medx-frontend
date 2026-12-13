import type { DifferentialItem } from '@medx/clinical';

export interface RemainderCheck {
  listedSum: number;
  expectedRemainder: number;
  serverRemainder: number;
  mismatch: boolean;
}

/** True when server remainder differs from 1 − Σ(listed) by more than one percentage point. */
export function checkRemainderMismatch(
  differential: { probability: number }[],
  remainderProbability: number,
): RemainderCheck {
  const listedSum = differential.reduce((s, d) => s + Math.max(0, d.probability), 0);
  const expectedRemainder = Math.max(0, 1 - listedSum);
  const mismatch = Math.abs(remainderProbability - expectedRemainder) > 0.01;
  return {
    listedSum,
    expectedRemainder,
    serverRemainder: remainderProbability,
    mismatch,
  };
}

/** Map API differential items into chart rows (intervals derived when absent). */
export function mapDifferentialItems(
  items: { hypothesis_id: string; label: string; probability: number }[],
): DifferentialItem[] {
  return items.map((d) => {
    const p = Math.max(0, Math.min(1, d.probability));
    const span = Math.min(0.12, p * 0.25);
    return {
      id: d.hypothesis_id,
      label: d.label,
      probability: p,
      low: Math.max(0, p - span),
      high: Math.min(1, p + span),
    };
  });
}