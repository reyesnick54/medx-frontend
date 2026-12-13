import type { RouteRow } from '@medx/clinical';
import type { TreatmentRouteRow } from './types';

/** Clamp route score for display (0–1). Gated routes may omit score. */
export function clampRouteScore(score: number | null | undefined): number {
  if (score == null || Number.isNaN(score)) return 0;
  return Math.min(1, Math.max(0, score));
}

export function isRouteGated(row: TreatmentRouteRow): boolean {
  return row.gate === 'HOLD' || row.gate === 'DO NOT USE';
}

export function gateReason(row: TreatmentRouteRow): string | undefined {
  return row.gate ?? undefined;
}

/** Map API treatment routes into RouteScoreTable rows. Gated routes are flagged and scored at 0. */
export function mapTreatmentRoutesToRows(routes: TreatmentRouteRow[]): RouteRow[] {
  return routes.map((row) => {
    const gated = isRouteGated(row);
    const flags: RouteRow['flags'] = [];
    if (row.role_label) flags.push({ tone: 'neutral', text: row.role_label });
    if (gated && row.gate) flags.push({ tone: 'warning', text: row.gate });
    const tier = inferEvidenceTier(row);
    return {
      id: row.route_id,
      name: row.name,
      detail: row.role_label,
      score: gated ? 0 : clampRouteScore(row.score),
      tier,
      flags,
    };
  });
}

function inferEvidenceTier(row: TreatmentRouteRow): RouteRow['tier'] {
  const dims = row.dimension_breakdown ?? [];
  if (!dims.length) return gatedTierFallback(row);
  const avg =
    dims.reduce((s: number, d) => s + d.score * d.weight, 0) /
    Math.max(1e-6, dims.reduce((s: number, d) => s + d.weight, 0));
  if (avg >= 0.8) return 1;
  if (avg >= 0.65) return 2;
  if (avg >= 0.5) return 3;
  return 4;
}

function gatedTierFallback(row: TreatmentRouteRow): RouteRow['tier'] {
  if (row.gate === 'DO NOT USE') return 5;
  return 3;
}

export function firstSelectableRouteId(routes: TreatmentRouteRow[]): string | undefined {
  return routes.find((r) => !isRouteGated(r))?.route_id;
}