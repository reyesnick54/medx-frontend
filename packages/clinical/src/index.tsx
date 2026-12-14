import { useId, useState, type ReactNode } from 'react';
import { Badge, Button, Icon, type Tone } from '@medx/ui';

/* ------------------------------------------------------------------ */
/* DraftBanner: on every AI output until a clinician approves it.       */
/* ------------------------------------------------------------------ */

export function DraftBanner({ label = 'DRAFT — clinician review required', meta }: { label?: string; meta?: ReactNode }) {
  // Deliberately has no close button: it disappears only when the draft is approved.
  return (
    <div className="mx-draft" role="status">
      <Icon name="alert" />
      {label}
      {meta ? <span className="mx-draft__meta">{meta}</span> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Evidence                                                            */
/* ------------------------------------------------------------------ */

export type EvidenceTier = 1 | 2 | 3 | 4 | 5;

export interface EvidenceRef {
  id: string;
  tier: EvidenceTier;
  title: string;
  href?: string;
}

export function TierBadge({ tier }: { tier: EvidenceTier }) {
  return (
    <b className={`mx-tier mx-tier--${tier}`} title={`Evidence tier ${tier}`}>
      T{tier}
    </b>
  );
}

export function EvidenceChip({ evidence }: { evidence: EvidenceRef }) {
  const content = (
    <>
      <TierBadge tier={evidence.tier} />
      {evidence.title}
      {evidence.tier === 5 ? <Badge tone="critical">Unverified</Badge> : null}
    </>
  );
  return evidence.href ? (
    <a className="mx-evidence" href={evidence.href} target="_blank" rel="noreferrer noopener">
      {content}
    </a>
  ) : (
    <span className="mx-evidence">{content}</span>
  );
}

/* ------------------------------------------------------------------ */
/* BasisPanel: what a clinician needs to independently review a CDS    */
/* output (inputs, logic, regulatory basis, model path, sources).      */
/* ------------------------------------------------------------------ */

export interface Basis {
  inputs: ReactNode;
  logic: ReactNode;
  uncertainty?: ReactNode;
  regulatory: ReactNode;
  modelPath?: ReactNode;
  evidence: EvidenceRef[];
}

export function BasisPanel({ title = 'Why this recommendation', basis, defaultOpen = false }: { title?: string; basis: Basis; defaultOpen?: boolean }) {
  return (
    <details className="mx-basis" open={defaultOpen}>
      <summary>
        <Icon name="book" />
        {title}
      </summary>
      <div className="mx-basis__body">
        <dl>
          <dt>Inputs</dt>
          <dd>{basis.inputs}</dd>
          <dt>Logic</dt>
          <dd>{basis.logic}</dd>
          {basis.uncertainty ? (
            <>
              <dt>Uncertainty</dt>
              <dd>{basis.uncertainty}</dd>
            </>
          ) : null}
          <dt>Regulatory</dt>
          <dd>{basis.regulatory}</dd>
          {basis.modelPath ? (
            <>
              <dt>Model path</dt>
              <dd>{basis.modelPath}</dd>
            </>
          ) : null}
        </dl>
        {basis.evidence.length ? (
          <div className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {basis.evidence.map((e) => (
              <EvidenceChip key={e.id} evidence={e} />
            ))}
          </div>
        ) : (
          <Badge tone="warning">No sources cited</Badge>
        )}
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* ApprovalActions: approval is a deliberate, two-step action.          */
/* ------------------------------------------------------------------ */

export function ApprovalActions({
  approveLabel = 'Approve and sign',
  attestation = 'I have reviewed this draft and its basis',
  onApprove,
  onEdit,
  onDiscard,
  busy,
}: {
  approveLabel?: string;
  attestation?: string;
  onApprove: () => void;
  onEdit?: () => void;
  onDiscard?: () => void;
  busy?: boolean;
}) {
  const [reviewed, setReviewed] = useState(false);
  const id = useId();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label htmlFor={id} className="mx-row mx-sm" style={{ gap: 8 }}>
        <input id={id} type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
        {attestation}
      </label>
      <div className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <Button variant="primary" icon="check" disabled={!reviewed || busy} onClick={onApprove}>
          {approveLabel}
        </Button>
        {onEdit ? <Button onClick={onEdit}>Edit draft</Button> : null}
        {onDiscard ? (
          <Button variant="danger" onClick={onDiscard} style={{ marginInlineStart: 'auto' }}>
            Discard
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* RouteScoreTable (R3 Treatment Route Score)                          */
/* ------------------------------------------------------------------ */

export interface RouteRow {
  id: string;
  name: string;
  detail: string;
  score: number; // 0..1
  tier: EvidenceTier;
  flags: { tone: Tone; text: string }[];
}

export function RouteScoreTable({ routes, selectedId, onSelect, caption = 'Ranked treatment routes' }: { routes: RouteRow[]; selectedId?: string; onSelect?: (id: string) => void; caption?: string }) {
  const sorted = [...routes].sort((a, b) => b.score - a.score);
  return (
    <div className="mx-scroll">
      <table className="mx-table">
        <caption className="mx-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Route</th>
            <th scope="col">Route score</th>
            <th scope="col">Evidence</th>
            <th scope="col">Flags</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => {
            const pct = Math.round(Math.min(1, Math.max(0, r.score)) * 100);
            return (
              <tr key={r.id} aria-selected={r.id === selectedId} onClick={onSelect ? () => onSelect(r.id) : undefined} style={onSelect ? { cursor: 'pointer' } : undefined}>
                <td>
                  {onSelect ? (
                    <button type="button" onClick={() => onSelect(r.id)} style={{ all: 'unset', cursor: 'pointer', fontWeight: 600 }}>
                      {r.name}
                    </button>
                  ) : (
                    <b>{r.name}</b>
                  )}
                  <br />
                  <span className="mx-muted">{r.detail}</span>
                </td>
                <td style={{ width: 200 }}>
                  <span className="mx-row" style={{ gap: 8 }}>
                    <span className="mx-bar" style={{ flex: 1 }} role="img" aria-label={`Score ${r.score.toFixed(2)}`}>
                      <i style={{ width: `${pct}%` }} />
                    </span>
                    <b className="mx-num">{r.score.toFixed(2)}</b>
                  </span>
                </td>
                <td>
                  <TierBadge tier={r.tier} />
                </td>
                <td>
                  <span className="mx-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                    {r.flags.map((f) => (
                      <Badge key={f.text} tone={f.tone}>
                        {f.text}
                      </Badge>
                    ))}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DifferentialChart (R4): always ends with "Other / not listed".       */
/* ------------------------------------------------------------------ */

export interface DifferentialItem {
  id: string;
  label: string;
  probability: number; // 0..1 point estimate
  low: number; // 0..1 interval
  high: number;
}

/** Normalises the listed probabilities and returns the explicit remainder. */
export function withRemainder(items: DifferentialItem[]): { items: DifferentialItem[]; other: number } {
  const clean = items.map((i) => ({ ...i, probability: Math.max(0, i.probability) }));
  const total = clean.reduce((s, i) => s + i.probability, 0);
  if (total <= 1) return { items: clean, other: 1 - total };
  // Listed items over-claim: scale them down and keep a minimum 5% remainder visible.
  const scale = 0.95 / total;
  return { items: clean.map((i) => ({ ...i, probability: i.probability * scale, low: i.low * scale, high: i.high * scale })), other: 0.05 };
}

export function DifferentialChart({ items, otherLabel = 'Other / not listed' }: { items: DifferentialItem[]; otherLabel?: string }) {
  const { items: list, other } = withRemainder(items);
  const pct = (n: number) => Math.round(n * 100);
  return (
    <div className="mx-ddx" style={{ gridTemplateColumns: 'minmax(120px, 1.3fr) 1.6fr 48px' }} role="list">
      {list.map((d) => (
        <div key={d.id} role="listitem" style={{ display: 'contents' }}>
          <span>{d.label}</span>
          <span className="mx-ci" role="img" aria-label={`${pct(d.probability)}%, range ${pct(d.low)} to ${pct(d.high)}%`}>
            <i style={{ insetInlineStart: `${pct(d.low)}%`, width: `${Math.max(1, pct(d.high) - pct(d.low))}%` }} />
            <b style={{ insetInlineStart: `${pct(d.probability)}%` }} />
          </span>
          <b className="mx-num">{pct(d.probability)}%</b>
        </div>
      ))}
      <div role="listitem" style={{ display: 'contents' }}>
        <span>
          <b>{otherLabel}</b>
        </span>
        <span className="mx-bar" role="img" aria-label={`${pct(other)}% not explained by the listed conditions`}>
          <i className="mx-bar--other" style={{ width: `${pct(other)}%` }} />
        </span>
        <b className="mx-num">{pct(other)}%</b>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* RegulatoryGate: hides device-candidate features in clinical mode.    */
/* ------------------------------------------------------------------ */

/** Values used in S3M-Core's intended-use docs (docs/medical/intended_use/*.yaml). */
export type RegulatoryClass = 'non_device_cds' | 'general_wellness' | 'administrative' | 'research_only' | 'device_candidate';

export function RegulatoryGate({ regulatoryClass, mode, children, fallback = null }: { regulatoryClass: RegulatoryClass; mode: 'clinical' | 'demo' | 'research'; children: ReactNode; fallback?: ReactNode }) {
  // Device candidates and research-only functions never appear in clinical mode.
  if ((regulatoryClass === 'device_candidate' || regulatoryClass === 'research_only') && mode === 'clinical') return <>{fallback}</>;
  return <>{children}</>;
}
