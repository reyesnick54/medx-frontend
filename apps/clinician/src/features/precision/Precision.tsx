import { useState } from 'react';
import { DemoBanner, HeaderControls } from '@medx/app-kit';
import { ApprovalActions, BasisPanel, DifferentialChart, DraftBanner, RouteScoreTable, type RouteRow } from '@medx/clinical';
import { Badge, Card, Chip, PageHeader } from '@medx/ui';

// Synthetic demo output, shaped like the Precision Engine response. Wired to the API in Wave F1.
const routes: RouteRow[] = [
  { id: 'glp1', name: 'Add GLP-1 receptor agonist', detail: 'Semaglutide weekly, titrate over 16 weeks', score: 0.82, tier: 1, flags: [{ tone: 'normal', text: 'No interactions' }, { tone: 'brand', text: 'Weight benefit' }] },
  { id: 'sglt2', name: 'Add SGLT2 inhibitor', detail: 'Empagliflozin 10 mg daily', score: 0.74, tier: 1, flags: [{ tone: 'normal', text: 'eGFR 74 OK' }, { tone: 'warning', text: 'Genital infection risk' }] },
  { id: 'dpp4', name: 'Add DPP-4 inhibitor', detail: 'Sitagliptin 100 mg daily', score: 0.61, tier: 1, flags: [{ tone: 'neutral', text: 'Weight neutral' }] },
  { id: 'life', name: 'Structured lifestyle program', detail: '12-week program, dietitian-led', score: 0.58, tier: 2, flags: [{ tone: 'brand', text: 'Combine with any route' }] },
  { id: 'berb', name: 'Berberine (integrative)', detail: '500 mg three times daily', score: 0.31, tier: 4, flags: [{ tone: 'warning', text: 'Interacts with metformin' }, { tone: 'neutral', text: 'Limited evidence' }] },
];

export function Precision() {
  const [selected, setSelected] = useState('glp1');
  const [approved, setApproved] = useState(false);
  const route = routes.find((r) => r.id === selected) ?? routes[0]!;
  return (
    <>
      <DemoBanner />
      <PageHeader display={false} overline="Precision Engine" title="Treatment routes for Sara Al-Mutairi" actions={<HeaderControls extra={<Chip icon="users">46 F · T2D · HTN</Chip>} />} />
      {approved ? (
        <Badge tone="normal" icon="check">
          Route approved by Dr. Layla Haddad · audited
        </Badge>
      ) : (
        <DraftBanner meta="R3 Treatment Route Score · not visible to patient" />
      )}
      <Card dense title="Ranked routes" actions={<span className="mx-sm mx-muted">Goal: HbA1c below 7.0% in 6 months</span>}>
        <RouteScoreTable routes={routes} selectedId={selected} onSelect={setSelected} />
      </Card>
      <BasisPanel
        defaultOpen
        title={`Why "${route.name}" scores ${route.score.toFixed(2)}`}
        basis={{
          inputs: 'HbA1c 7.8% (12 Dec), BMI 31.2, eGFR 74, LDL-C 2.4, on metformin and lisinopril, no CVD history',
          logic: 'Guideline step 2 for T2D with obesity; weighted by HbA1c reduction, weight effect, CV benefit, interaction graph (R2), PGx',
          uncertainty: 'Range 0.76–0.87 across evidence weights',
          regulatory: 'Clinical decision support, non-device basis: every input and source is reviewable',
          modelPath: 'MEDX gateway · deterministic scoring · citations verified',
          evidence: [
            { id: 'ada', tier: 1, title: 'ADA Standards of Care 2026 §9' },
            { id: 'sustain6', tier: 1, title: 'SUSTAIN-6 (NEJM 2016)' },
          ],
        }}
      />
      <div className="mx-cols">
        <Card dense title="Differential: afternoon fatigue" actions={<Badge>R4 Bayesian</Badge>}>
          <DifferentialChart
            items={[
              { id: 'gv', label: 'Glycaemic variability', probability: 0.41, low: 0.28, high: 0.52 },
              { id: 'fe', label: 'Iron deficiency', probability: 0.19, low: 0.1, high: 0.28 },
              { id: 'thy', label: 'Hypothyroidism', probability: 0.12, low: 0.05, high: 0.19 },
              { id: 'osa', label: 'Obstructive sleep apnoea', probability: 0.1, low: 0.04, high: 0.18 },
            ]}
          />
        </Card>
        <Card dense title="Decision">
          {approved ? <p className="mx-sm" style={{ margin: 0 }}>Approved. A plain-language plan can now be sent to the patient.</p> : <ApprovalActions approveLabel="Approve route" onApprove={() => setApproved(true)} onEdit={() => undefined} />}
        </Card>
      </div>
    </>
  );
}
