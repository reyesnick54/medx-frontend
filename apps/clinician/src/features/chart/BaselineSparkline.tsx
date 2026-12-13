import type { BaselineChartPoint } from './types';

/** Token-coloured SVG sparkline — no chart library. */
export function BaselineSparkline({ points, baseline }: { points: BaselineChartPoint[]; baseline?: number | null }) {
  if (points.length < 2) return null;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const w = 120;
  const h = 36;
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w;
    const y = h - ((p.value - min) / span) * (h - 4) - 2;
    return `${x},${y}`;
  });
  const baselineY =
    baseline !== null && baseline !== undefined ? h - ((baseline - min) / span) * (h - 4) - 2 : undefined;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-hidden="true" style={{ display: 'block' }}>
      {baselineY !== undefined ? (
        <line x1={0} y1={baselineY} x2={w} y2={baselineY} stroke="var(--text-muted)" strokeDasharray="3 3" strokeWidth={1} />
      ) : null}
      <polyline fill="none" stroke="var(--brand)" strokeWidth={2} points={coords.join(' ')} />
    </svg>
  );
}