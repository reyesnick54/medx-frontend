import type { BreakGlassItem } from '../access/guards';

export interface ModelMetricsSummary {
  sample_count?: number;
  citation_failure_rate?: number;
}

export interface MonitoringDashboard {
  models?: ModelMetricsSummary[];
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function breakGlassInWindow(items: BreakGlassItem[], now = Date.now()): number {
  const cutoff = now - SEVEN_DAYS_MS;
  return items.filter((i) => {
    const t = Date.parse(i.created_at);
    return !Number.isNaN(t) && t >= cutoff;
  }).length;
}

export function openBreakGlassCount(items: BreakGlassItem[]): number {
  return items.filter((i) => i.review_status === 'pending').length;
}

export function modelCalls24h(dashboard: MonitoringDashboard): number {
  return (dashboard.models ?? []).reduce((sum, m) => sum + (m.sample_count ?? 0), 0);
}

export function citationMismatchesBlocked(dashboard: MonitoringDashboard): number {
  return (dashboard.models ?? []).reduce((sum, m) => {
    const samples = m.sample_count ?? 0;
    const rate = m.citation_failure_rate ?? 0;
    return sum + Math.round(samples * rate);
  }, 0);
}