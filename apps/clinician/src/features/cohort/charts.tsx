// Small, dependency-free SVG charts for the cohort screens. Each chart has a text alternative.

export function Bars({
  values,
  labels,
  max,
  goal,
  height = 72,
  tone = 'brand',
  label,
  format = (v: number) => String(v),
}: {
  values: number[];
  labels?: string[];
  max?: number;
  goal?: number;
  height?: number;
  tone?: 'brand' | 'accent' | 'warning';
  label: string;
  format?: (v: number) => string;
}) {
  const top = max ?? Math.max(...values, goal ?? 0) * 1.1;
  const w = 280;
  const gap = 3;
  const bw = (w - gap * (values.length - 1)) / Math.max(values.length, 1);
  const color = tone === 'accent' ? 'var(--accent)' : tone === 'warning' ? 'var(--warning)' : 'var(--brand)';
  const summary = `${label}: ${values.map(format).join(', ')}`;
  return (
    <svg className="cx-chart" viewBox={`0 0 ${w} ${height + 14}`} role="img" aria-label={summary}>
      {values.map((v, i) => {
        const h = top > 0 ? Math.max(2, (v / top) * height) : 2;
        return (
          <rect key={i} x={i * (bw + gap)} y={height - h} width={bw} height={h} rx={2} fill={color} opacity={goal !== undefined && v < goal ? 0.45 : 0.9}>
            <title>{`${labels?.[i] ?? ''} ${format(v)}`.trim()}</title>
          </rect>
        );
      })}
      {goal !== undefined && top > 0 ? (
        <>
          <line x1={0} x2={w} y1={height - (goal / top) * height} y2={height - (goal / top) * height} stroke="var(--ink-muted)" strokeDasharray="4 3" strokeWidth={1} />
          <text x={w} y={height - (goal / top) * height - 3} textAnchor="end">
            {format(goal)}
          </text>
        </>
      ) : null}
      {labels ? (
        <>
          <text x={0} y={height + 12}>
            {labels[0]}
          </text>
          <text x={w} y={height + 12} textAnchor="end">
            {labels[labels.length - 1]}
          </text>
        </>
      ) : null}
    </svg>
  );
}

export function Sparkline({ values, width = 96, height = 28, label }: { values: number[]; width?: number; height?: number; label: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * width},${height - 3 - ((v - min) / span) * (height - 6)}`).join(' ');
  const last = pts.split(' ').pop()?.split(',') ?? ['0', '0'];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label}: ${values.join(' → ')}`} style={{ display: 'block' }}>
      <polyline points={pts} fill="none" stroke="var(--brand)" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={Number(last[0])} cy={Number(last[1])} r={2.5} fill="var(--brand)" />
    </svg>
  );
}

/** Where a value sits within its reference range. */
export function RangeBar({ value, low, high, label }: { value: number; low: number | null; high: number | null; label: string }) {
  const lo = low ?? (high !== null ? high * 0.3 : value * 0.5);
  const hi = high ?? (low !== null ? low * 2.2 : value * 1.5);
  const pad = (hi - lo) * 0.45;
  const min = Math.max(0, lo - pad);
  const max = hi + pad;
  const pos = (v: number) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100));
  const inRange = (low === null || value >= low) && (high === null || value <= high);
  return (
    <div role="img" aria-label={label} style={{ position: 'relative', height: 14, minWidth: 96 }}>
      <div
        style={{
          position: 'absolute',
          insetInline: 0,
          top: 5,
          height: 4,
          borderRadius: 4,
          background: 'var(--surface-sunken)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 5,
          height: 4,
          borderRadius: 4,
          background: 'var(--normal-soft)',
          insetInlineStart: `${pos(lo)}%`,
          width: `${pos(hi) - pos(lo)}%`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 1,
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: inRange ? 'var(--normal)' : 'var(--critical)',
          border: '2px solid var(--surface-solid)',
          insetInlineStart: `calc(${pos(value)}% - 6px)`,
        }}
      />
    </div>
  );
}

export function Meter({ value, max = 100, tone, label }: { value: number; max?: number; tone?: 'accent'; label: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={tone === 'accent' ? 'cx-meter cx-meter--accent' : 'cx-meter'} role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}
