/** Token-coloured SVG sparkline for patient-logged measures — no chart library. */
export function ReadingSparkline({ points }: { points: { value: number }[] }) {
  if (points.length < 2) return null;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const w = 140;
  const h = 40;
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w;
    const y = h - ((p.value - min) / span) * (h - 4) - 2;
    return `${x},${y}`;
  });
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-hidden="true" style={{ display: 'block', maxWidth: '100%' }}>
      <polyline fill="none" stroke="var(--brand)" strokeWidth={2} points={coords.join(' ')} />
    </svg>
  );
}