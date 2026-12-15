import { useMemo, useState } from 'react';
import { QueryState } from '@medx/app-kit';
import { useInteractionAgents, useInteractionCheck, type InteractionPair, type PatientSummary, type Severity } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, Icon, StatTiles } from '@medx/ui';
import { ReferenceRow } from './RoutesView';
import { NS } from './strings';

const SEV_LABEL: Record<Severity, 'ixMajor' | 'ixModerate' | 'ixMinor'> = {
  major: 'ixMajor',
  moderate: 'ixModerate',
  minor: 'ixMinor',
};

/** Interactive drug–drug / drug–nutraceutical / drug–food checker for one patient. */
export function InteractionsView({ patient }: { patient: PatientSummary }) {
  const { t } = useTranslation(NS);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<string[]>([]);
  const [choice, setChoice] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const agents = useInteractionAgents();
  const check = useInteractionCheck(patient.id, candidates, excluded);

  const currentIds = useMemo(() => new Set((check.data?.checked_agents ?? []).filter((a) => !a.candidate).map((a) => a.id)), [check.data]);
  const addable = (agents.data?.agents ?? []).filter((a) => !currentIds.has(a.id) && !candidates.includes(a.id) && !excluded.includes(a.id));

  const toggle = (id: string) => setExcluded((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const add = () => {
    if (choice) setCandidates((xs) => [...xs, choice]);
    setChoice('');
  };

  return (
    <div className="cx-stack">
      <div>
        <h2 className="mx-h2">{t('ixTitle')}</h2>
        <p className="mx-muted" style={{ margin: '4px 0 0' }}>
          {t('ixLede', { name: patient.given_name })}
        </p>
      </div>
      <QueryState query={check} label={t('ixTitle')}>
        {(data) => {
          const current = data.checked_agents.filter((a) => !a.candidate);
          const allCurrent = [
            ...current,
            ...excluded.map((id) => ({
              id,
              name: agents.data?.agents.find((a) => a.id === id)?.name ?? id,
              kind: 'drug' as const,
              group: '',
              candidate: false,
            })),
          ];
          return (
            <>
              <Card dense title={t('ixCurrent')}>
                <div className="cx-wrap">
                  {allCurrent
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        className="cx-pill-toggle"
                        aria-pressed={!excluded.includes(a.id)}
                        aria-label={t('ixToggle', { name: a.name })}
                        onClick={() => toggle(a.id)}
                      >
                        {a.name}
                      </button>
                    ))}
                </div>
                <div className="mx-row" style={{ gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                  <label className="mx-sm" htmlFor="ix-add" style={{ fontWeight: 600 }}>
                    {t('ixAdd')}
                  </label>
                  <select id="ix-add" className="cx-select" value={choice} onChange={(e) => setChoice(e.target.value)}>
                    <option value="">{t('ixAddPlaceholder')}</option>
                    {(['drug', 'nutraceutical', 'food'] as const).map((kind) => (
                      <optgroup key={kind} label={t(`kind_${kind}`)}>
                        {addable
                          .filter((a) => a.kind === kind)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} — {a.group}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                  <Button variant="primary" size="sm" icon="plus" onClick={add} disabled={!choice}>
                    {t('ixAddButton')}
                  </Button>
                </div>
                {candidates.length ? (
                  <div className="cx-wrap" style={{ marginTop: 10 }}>
                    <span className="mx-caption mx-muted">{t('ixCandidates')}:</span>
                    {candidates.map((id) => {
                      const name = agents.data?.agents.find((a) => a.id === id)?.name ?? id;
                      return (
                        <button
                          key={id}
                          type="button"
                          className="cx-pill-toggle"
                          data-candidate="true"
                          aria-label={t('ixRemove', { name })}
                          onClick={() => setCandidates((xs) => xs.filter((x) => x !== id))}
                        >
                          {name} ✕
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </Card>

              <StatTiles
                items={[
                  { label: t('ixMajor'), value: data.counts.major },
                  { label: t('ixModerate'), value: data.counts.moderate },
                  { label: t('ixMinor'), value: data.counts.minor },
                  { label: t('ixAlerts'), value: data.alerts.length },
                ]}
              />

              {data.alerts.length ? (
                <Card dense title={t('ixAlerts')}>
                  {data.alerts.map((a) => (
                    <div key={`${a.agent}-${a.title}`} className="cx-ref" style={{ gridTemplateColumns: '90px minmax(0,1fr)' }}>
                      <span className={`cx-sev cx-sev--${a.severity}`}>{t(SEV_LABEL[a.severity])}</span>
                      <span>
                        <b>
                          {a.agent_name}: {a.title}
                        </b>
                        <span className="mx-sm" style={{ display: 'block' }}>
                          {a.detail}
                        </span>
                        <span className="mx-caption mx-muted">{a.references.map((r) => `${r.authors.split(',')[0]} ${r.year}`).join(' · ')}</span>
                      </span>
                    </div>
                  ))}
                </Card>
              ) : null}

              <Card dense title={t('ixPairs')}>
                {data.pairs.length === 0 ? (
                  <p className="mx-muted" style={{ margin: 0 }}>
                    {t('ixNone')}
                  </p>
                ) : (
                  data.pairs.map((x) => <PairRow key={x.id} pair={x} open={open === x.id} onToggle={() => setOpen(open === x.id ? null : x.id)} />)
                )}
              </Card>
            </>
          );
        }}
      </QueryState>
    </div>
  );
}

function PairRow({ pair, open, onToggle }: { pair: InteractionPair; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation(NS);
  const typeKey = `type_${pair.type.replace(/-/g, '')}` as 'type_drugdrug';
  return (
    <div style={{ borderBottom: '1px solid var(--line)', paddingBlock: 10 }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        style={{
          all: 'unset',
          cursor: 'pointer',
          display: 'grid',
          gridTemplateColumns: '90px minmax(0,1fr) auto',
          gap: 12,
          alignItems: 'center',
          width: '100%',
        }}
      >
        <span className={`cx-sev cx-sev--${pair.severity}`}>{t(SEV_LABEL[pair.severity])}</span>
        <span style={{ minWidth: 0 }}>
          <b style={{ fontSize: 14 }}>
            {pair.a.name} + {pair.b.name}
          </b>{' '}
          {pair.involves_candidate ? <Badge tone="brand">{t('ixCandidate')}</Badge> : null}
          <span className="mx-sm mx-muted" style={{ display: 'block' }}>
            {t(typeKey)} · {pair.effect}
          </span>
        </span>
        <Icon name={open ? 'chevron-down' : 'chevron-right'} size={18} />
      </button>
      {open ? (
        <div style={{ padding: '10px 0 0 102px' }} className="cx-stack--sm">
          <p className="mx-sm" style={{ margin: 0 }}>
            <b>{t('ixMechanism')}:</b> {pair.mechanism}
          </p>
          <p className="mx-sm" style={{ margin: 0 }}>
            <b>{t('ixManagement')}:</b> {pair.management}
          </p>
          <div>
            {pair.references.map((r, i) => (
              <ReferenceRow key={r.id} n={i + 1} r={r} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
