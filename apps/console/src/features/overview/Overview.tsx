import type React from 'react';
import { DemoBanner, HeaderControls } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, Chip, LinkButton, PageHeader, RailSection, StatTiles, Timeline } from '@medx/ui';

// Synthetic demo data. Wired to identity, audit and gateway monitoring APIs in Wave F2.
const breakGlass = [
  { id: 'bg1', when: '12 Dec 23:14', who: 'Dr. Ahmed Saleh', role: 'ED physician', mrn: 'MRN 0051177', reason: 'Unconscious patient, no consent on file', open: true },
  { id: 'bg2', when: '11 Dec 03:40', who: 'Nurse K. Ibrahim', role: 'ICU nurse', mrn: 'MRN 0027716', reason: 'Medication history in emergency', open: true },
  { id: 'bg3', when: '08 Dec 14:02', who: 'Dr. Layla Haddad', role: 'Endocrinology', mrn: 'MRN 0039920', reason: 'Covering colleague, urgent result', open: false },
];
const models = [
  { id: 'm1', name: 'Local clinical model', use: 'Summaries, differentials', p95: '1.8 s', cite: 99, drift: { tone: 'normal' as const, text: 'Stable' } },
  { id: 'm2', name: 'Scoring engine R1–R6', use: 'Deterministic, no LLM', p95: '0.2 s', cite: 100, drift: { tone: 'normal' as const, text: 'Stable' } },
  { id: 'm3', name: 'Hosted model (EU region)', use: 'Patient education drafts', p95: '3.1 s', cite: 97, drift: { tone: 'warning' as const, text: 'Watch: tone shift' } },
];

export function Overview() {
  const { t } = useTranslation();
  return (
    <>
      <DemoBanner />
      <PageHeader
        overline="Operations console"
        title={t('console.title')}
        actions={<HeaderControls extra={<Chip icon="shield">Profile: synthetic_demo</Chip>} />}
      />
      <StatTiles
        large
        items={[
          { label: 'Active sessions', value: 38 },
          { label: 'Break-glass (7 days)', value: 2 },
          { label: 'Model calls (24 h)', value: '1,284' },
          { label: 'Citation mismatches blocked', value: 3 },
        ]}
      />
      <Card dense title={t('console.breakGlass')} actions={<Badge tone="warning" icon="alert">2 open</Badge>}>
        <div className="mx-scroll">
          <table className="mx-table">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">User</th>
                <th scope="col">Patient</th>
                <th scope="col">Stated reason</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="mx-visually-hidden">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {breakGlass.map((b) => (
                <tr key={b.id}>
                  <td className="mx-num" style={{ whiteSpace: 'nowrap' }}>{b.when}</td>
                  <td><b>{b.who}</b><br /><span className="mx-muted">{b.role}</span></td>
                  <td><span className="mx-code" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{b.mrn}</span></td>
                  <td>{b.reason}</td>
                  <td>{b.open ? <Badge tone="warning">Awaiting review</Badge> : <Badge tone="normal">Justified</Badge>}</td>
                  <td style={{ textAlign: 'end' }}><LinkButton size="sm" href={`break-glass/${b.id}`}>Review</LinkButton></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card dense title={t('console.models')} actions={<span className="mx-sm mx-muted">Last 24 hours · all calls via the MEDX gateway</span>}>
        <div className="mx-scroll">
          <table className="mx-table">
            <thead>
              <tr><th scope="col">Model</th><th scope="col">p95 latency</th><th scope="col">Citation check passed</th><th scope="col">Drift</th></tr>
            </thead>
            <tbody>
              {models.map((m) => (
                <tr key={m.id}>
                  <td><b>{m.name}</b><br /><span className="mx-muted">{m.use}</span></td>
                  <td className="mx-num">{m.p95}</td>
                  <td style={{ width: 180 }}>
                    <span className="mx-row" style={{ gap: 8 }}>
                      <span className="mx-bar" style={{ flex: 1 }} role="img" aria-label={`${m.cite}% passed`}><i style={{ width: `${m.cite}%` }} /></span>
                      <b className="mx-num">{m.cite}%</b>
                    </span>
                  </td>
                  <td><Badge tone={m.drift.tone}>{m.drift.text}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

export function OverviewRail() {
  const { t } = useTranslation();
  const row = (label: string, badge: React.ReactNode) => (
    <div className="mx-kv"><span>{label}</span>{badge}</div>
  );
  return (
    <>
      <RailSection title={t('console.gates')}>
        <div className="mx-card mx-card--dense">
          {row('Real-patient inference', <Badge>Off</Badge>)}
          {row('Live knowledge egress', <Badge>Off</Badge>)}
          {row('Synthetic data only', <Badge tone="normal" icon="check">On</Badge>)}
          {row('DeepSeek models', <Badge tone="critical">Blocked</Badge>)}
        </div>
      </RailSection>
      <RailSection title="Compliance evidence" action={<a className="mx-sm" href="evidence">Export pack</a>}>
        <div className="mx-card mx-card--dense">
          {row('IEC 62304 · software lifecycle', <Badge tone="info">In progress</Badge>)}
          {row('ISO 14971 · risk file', <Badge tone="info">In progress</Badge>)}
          {row('HIPAA audit trail', <Badge tone="normal">Collecting</Badge>)}
          {row('KSA PDPL · data residency', <Badge>Not started</Badge>)}
        </div>
      </RailSection>
      <RailSection title="Recent audit events">
        <div className="mx-card mx-card--dense">
          <Timeline
            items={[
              { id: 'e1', tone: 'info', category: 'Approval', title: <b>Visit summary signed</b>, date: '09:52' },
              { id: 'e2', category: 'Consent', title: <b>Research opt-out recorded</b>, date: '09:31' },
              { id: 'e3', tone: 'warning', category: 'Gateway', title: <b>Citation mismatch blocked</b>, date: '08:47' },
            ]}
          />
        </div>
      </RailSection>
    </>
  );
}
