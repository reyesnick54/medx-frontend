import { describe, expect, it } from 'vitest';
import { clampRouteScore, firstSelectableRouteId, isRouteGated, mapTreatmentRoutesToRows } from './mapRoutes';
import type { TreatmentRouteRow } from './types';

describe('mapTreatmentRoutesToRows', () => {
  it('flags gated routes and clamps scores', () => {
    const routes: TreatmentRouteRow[] = [
      {
        route_id: 'open',
        name: 'Open route',
        role_label: 'First-line',
        score: 1.2,
        gate: null,
        dimension_breakdown: [{ dimension: 'efficacy', weight: 1, score: 0.9, citations: [] }],
      },
      {
        route_id: 'blocked',
        name: 'Blocked',
        role_label: 'Hold',
        score: null,
        gate: 'HOLD',
        dimension_breakdown: [],
      },
    ];
    const rows = mapTreatmentRoutesToRows(routes);
    expect(rows.find((r) => r.id === 'open')?.score).toBe(1);
    const blocked = rows.find((r) => r.id === 'blocked');
    expect(blocked?.score).toBe(0);
    expect(blocked?.flags.some((f) => f.text === 'HOLD' && f.tone === 'warning')).toBe(true);
    expect(isRouteGated(routes[1]!)).toBe(true);
    expect(firstSelectableRouteId(routes)).toBe('open');
  });

  it('clampRouteScore handles null and out-of-range', () => {
    expect(clampRouteScore(null)).toBe(0);
    expect(clampRouteScore(-0.2)).toBe(0);
    expect(clampRouteScore(0.74)).toBe(0.74);
  });
});