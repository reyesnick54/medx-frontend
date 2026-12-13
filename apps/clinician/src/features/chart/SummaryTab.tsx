import { BasisPanel, DraftBanner, type EvidenceRef } from '@medx/clinical';
import { QueryState, useApp } from '@medx/app-kit';
import { formatDate, formatNumber, useTranslation } from '@medx/i18n';
import { Badge, Button, Card, StatTiles, Timeline, type Tone } from '@medx/ui';
import { sortChangeGroups, latestEventSeq } from './changes';
import { useCarePlans, useMarkChangesRead, usePatientChanges, usePersonalBaseline } from './hooks';
import { labBadgeTone, labRangeForCode, labRangeLabel } from './labRange';
import { NS } from './strings';
import type { Patient360View } from './types';
import { BaselineSparkline } from './BaselineSparkline';

const BASELINE_CODES = ['4548-4', '2160-0'];

function mapTimeline(chart: Patient360View, locale: 'en' | 'ar') {
  return chart.patient_timeline.map((e, i) => {
    const tone: Tone | undefined =
      e.type === 'laboratory' ? 'info' : e.type === 'condition' ? 'warning' : e.type === 'allergy' ? 'critical' : 'normal';
    return {
      id: e.reference ?? `tl-${i}`,
      tone,
      category: e.type ?? 'event',
      title: e.label ?? '—',
      date: e.occurred_at ? formatDate(new Date(e.occurred_at), locale) : '—',
    };
  });
}

function insightBasis(chart: Patient360View): { basis: Parameters<typeof BasisPanel>[0]['basis']; meta: string } {
  const ai = chart.ai_insights;
  const prov = chart.provenance;
  const evidence: EvidenceRef[] = (ai.citations ?? []).map((c, i) => ({
    id: `cite-${i}`,
    tier: 4 as const,
    title: `${c.type ?? 'source'}: ${c.reference ?? 'synthetic'}`,
  }));
  return {
    meta: String((prov.model_version as string) ?? ai.model_provenance?.engine ?? 'synthetic'),
    basis: {
      inputs: (ai.insights ?? []).join(' ') || 'Structured synthetic labs, conditions, radiology text.',
      logic: 'Deterministic template insights from synthetic Patient 360 fields (no model execution).',
      regulatory: String(prov.source ?? 'Clinical decision support — draft until clinician attestation.'),
      modelPath: String(ai.model_provenance?.engine ?? prov.model_version ?? 'deterministic_baseline_v1'),
      evidence: evidence.length ? evidence : [{ id: 'synthetic', tier: 5, title: 'Synthetic fixture only' }],
    },
  };
}

function BaselineRow({ patientId, code }: { patientId: string; code: string }) {
  const { t } = useTranslation(NS);
  const { locale } = useApp();
  const q = usePersonalBaseline(patientId, code);
  return (
    <QueryState query={q} label={code}>
      {(data) => {
        const pts = data.chart?.points ?? [];
        const latest = pts.length ? pts[pts.length - 1]!.value : null;
        const unit = data.chart?.unit ?? '';
        const drift = data.change_explanation?.drift_flag;
        return (
          <div className="mx-row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div>
              <b className="mx-sm">{data.chart?.display ?? code}</b>
              <p className="mx-caption mx-muted" style={{ margin: '4px 0 0' }}>
                {data.chart?.accessible_summary}
              </p>
              <div className="mx-row" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                {data.chart?.baseline_median !== null && data.chart?.baseline_median !== undefined ? (
                  <Badge tone="neutral">
                    Baseline {formatNumber(data.chart.baseline_median, locale)} {unit}
                  </Badge>
                ) : null}
                {latest !== null ? (
                  <Badge tone={drift ? 'warning' : 'normal'}>
                    Latest {formatNumber(latest, locale)} {unit}
                  </Badge>
                ) : null}
                {drift ? <Badge tone="warning">{t('baselineDrift')}</Badge> : <Badge tone="normal">{t('baselineStable')}</Badge>}
              </div>
            </div>
            <BaselineSparkline points={pts} baseline={data.chart?.baseline_median} />
          </div>
        );
      }}
    </QueryState>
  );
}

export function SummaryTab({ chart }: { chart: Patient360View }) {
  const { t } = useTranslation(NS);
  const { locale } = useApp();
  const changesQ = usePatientChanges(chart.patient_id);
  const careQ = useCarePlans(chart.patient_id);
  const markRead = useMarkChangesRead(chart.patient_id);

  const labStats = chart.laboratory_results.map((lab) => {
    const val = typeof lab.value === 'number' ? lab.value : Number(lab.value);
    const range = labRangeForCode(lab.code);
    const tone = labBadgeTone(val, range);
    const unit = lab.unit ?? '';
    return {
      label: lab.display ?? lab.code ?? 'Lab',
      value: (
        <>
          {formatNumber(val, locale)} {unit}
        </>
      ),
      badge: range ? (
        <Badge tone={tone}>
          {t('rangeLabel')}: {labRangeLabel(range, unit)}
        </Badge>
      ) : null,
    };
  });

  const insight = insightBasis(chart);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {labStats.length ? (
        <Card dense title={t('summaryLabs')}>
          <StatTiles items={labStats} />
        </Card>
      ) : null}

      <Card
        dense
        title={t('summaryChanges')}
        actions={
          <Button
            size="sm"
            variant="primary"
            disabled={markRead.isPending}
            onClick={() => {
              const groups = changesQ.data?.groups ?? [];
              const seq = latestEventSeq(groups);
              if (seq > 0) markRead.mutate(seq);
            }}
          >
            {t('markRead')}
          </Button>
        }
      >
        <QueryState query={changesQ} isEmpty={(d) => !d.groups?.length} empty={t('noChanges')}>
          {(data) => (
            <ul className="mx-list">
              {sortChangeGroups(data.groups ?? []).map((g) => (
                <li key={g.event_seq}>
                  <i className="mx-dot mx-dot--info" aria-hidden="true" />
                  <span>
                    <span className="mx-sm mx-muted">
                      {g.committed_at ? formatDate(new Date(g.committed_at), locale) : `#${g.event_seq}`}
                    </span>
                    <br />
                    {(g.impacts ?? []).map((imp, i) => (
                      <span key={imp.impact_id ?? i} className="mx-sm" style={{ display: 'block' }}>
                        {imp.finding_summary ?? imp.reason_code ?? 'Change'}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>

      <Card dense title={t('baselineTitle')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {BASELINE_CODES.map((code) => (
            <BaselineRow key={code} patientId={chart.patient_id} code={code} />
          ))}
        </div>
      </Card>

      <Card dense title={t('aiInsights')}>
        <DraftBanner meta={insight.meta} />
        <ul className="mx-sm" style={{ margin: '12px 0' }}>
          {(chart.ai_insights.insights ?? []).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
        <BasisPanel title={t('aiInsights')} basis={insight.basis} defaultOpen />
      </Card>

      <QueryState query={careQ} isEmpty={(d) => !d.care_plans?.length} empty={t('noCarePlans')}>
        {(data) => (
          <Card dense title={t('carePlans')}>
            <ul className="mx-list">
              {data.care_plans.map((cp) => (
                <li key={cp.care_plan_id}>
                  <i className="mx-dot mx-dot--brand" aria-hidden="true" />
                  <span>
                    <b>{cp.condition_label}</b>
                    <br />
                    <span className="mx-sm mx-muted">{cp.status}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </QueryState>

      <Card dense title={t('timeline')}>
        <Timeline items={mapTimeline(chart, locale)} />
      </Card>
    </div>
  );
}