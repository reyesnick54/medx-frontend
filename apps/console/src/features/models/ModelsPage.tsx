import { useMemo, useState } from 'react';
import { DemoBanner, HeaderControls, QueryState } from '@medx/app-kit';
import { ApprovalActions, BasisPanel, DraftBanner } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, PageHeader, Tabs } from '@medx/ui';
import { canRunChangeStep, changeStatusLabel, nextChangeStep } from './changeControl';
import { NS } from './strings';
import {
  citationPassPercent,
  driftLabel,
  type ChangeRequestCreate,
  type ChangeRequestView,
  type ModelMetrics,
  type RouteSuspension,
} from './types';
import {
  changeErrorMessage,
  useChangeStepMutation,
  useMonitoringDashboardQuery,
  useOversightQuery,
  useProposeChangeMutation,
  useReenableRouteMutation,
  useRegistryQuery,
} from './useModelsApi';

import './strings';

type TabId = 'registry' | 'monitoring' | 'change';

export function ModelsPage() {
  const { t } = useTranslation(NS);
  const [tab, setTab] = useState<TabId>('registry');
  const items = useMemo(
    () => [
      { id: 'registry', label: t('tabRegistry') },
      { id: 'monitoring', label: t('tabMonitoring') },
      { id: 'change', label: t('tabChange') },
    ],
    [t],
  );

  return (
    <>
      <DemoBanner />
      <PageHeader overline={t('overline')} title={t('title')} actions={<HeaderControls />} />
      <Tabs items={items} selected={tab} onSelect={(id) => setTab(id as TabId)} label={t('title')} />
      {tab === 'registry' ? <RegistrySection /> : null}
      {tab === 'monitoring' ? <MonitoringSection /> : null}
      {tab === 'change' ? <ChangeControlSection /> : null}
    </>
  );
}

function RegistrySection() {
  const { t } = useTranslation(NS);
  const registry = useRegistryQuery();
  return (
    <QueryState query={registry} label={t('loadingRegistry')}>
      {(data) => (
        <>
          <Card dense title={t('inferenceGate')}>
            <Badge tone={data.inference_any_enabled ? 'warning' : 'normal'}>
              {data.inference_any_enabled ? t('inferenceOn') : t('inferenceOff')}
            </Badge>
          </Card>
          <Card dense title={t('tabRegistry')}>
            <div className="mx-scroll">
              <table className="mx-table">
                <thead>
                  <tr>
                    <th scope="col">{t('colModel')}</th>
                    <th scope="col">{t('colProvider')}</th>
                    <th scope="col">{t('colVersion')}</th>
                    <th scope="col">{t('colUses')}</th>
                    <th scope="col">{t('colStatus')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.models.map((m) => (
                    <tr key={m.model_id}>
                      <td>
                        <b>{m.model_id}</b>
                        {m.denylisted ? (
                          <>
                            <br />
                            <Badge tone="critical">{t('denylisted')}</Badge>
                          </>
                        ) : null}
                      </td>
                      <td>{m.provider}</td>
                      <td className="mx-code mx-num">{m.version_lock}</td>
                      <td>{m.allowed_uses}</td>
                      <td>
                        <Badge tone={m.inference_enabled ? 'info' : 'normal'}>{m.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card dense title={t('adaptersTitle')}>
            <div className="mx-scroll">
              <table className="mx-table">
                <thead>
                  <tr>
                    <th scope="col">{t('colAdapter')}</th>
                    <th scope="col">{t('colPurpose')}</th>
                    <th scope="col">{t('colLicense')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.source_adapters.map((a) => (
                    <tr key={a.name}>
                      <td>
                        <b>{a.name}</b>
                        <br />
                        <span className="mx-muted mx-sm">{a.target}</span>
                      </td>
                      <td>{a.purpose}</td>
                      <td>{a.license_review}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </QueryState>
  );
}

function MonitoringSection() {
  const { t } = useTranslation(NS);
  const dashboard = useMonitoringDashboardQuery();
  const [selectedModel, setSelectedModel] = useState<string | undefined>();
  const oversight = useOversightQuery(selectedModel);
  const reenable = useReenableRouteMutation();
  const [reenableModel, setReenableModel] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [reenableError, setReenableError] = useState<string | null>(null);

  return (
    <QueryState query={dashboard} label={t('loadingDashboard')}>
      {(data) => (
        <>
          <DraftBanner meta={data.draft_notice} />
          <Card dense title={t('monitoringTitle')}>
            <MetricsTable models={data.models ?? []} onSelect={setSelectedModel} selected={selectedModel} />
          </Card>
          <SuspensionsCard
            suspensions={data.suspensions ?? []}
            onReenable={(model_id) => {
              setReenableModel(model_id);
              setReason('');
              setReenableError(null);
            }}
          />
          {reenableModel ? (
            <Card dense title={t('reenable')}>
              <p className="mx-sm mx-muted" style={{ marginBlockStart: 0 }}>
                {reenableModel}
              </p>
              <label className="mx-sm" htmlFor="reenable-reason">
                {t('reenableReason')}
              </label>
              <textarea
                id="reenable-reason"
                className="mx-input"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                style={{ width: '100%', marginBlock: 8 }}
              />
              {reenableError ? (
                <div role="alert" className="mx-badge mx-badge--critical">
                  {reenableError}
                </div>
              ) : null}
              <ApprovalActions
                approveLabel={t('reenableSubmit')}
                attestation={t('reenableAttest')}
                busy={reenable.isPending}
                onApprove={() => {
                  if (!reason.trim()) {
                    setReenableError(t('reenableReason'));
                    return;
                  }
                  setReenableError(null);
                  reenable.mutate(
                    { model_id: reenableModel, reason: reason.trim() },
                    {
                      onSuccess: () => setReenableModel(null),
                      onError: (err) => setReenableError(changeErrorMessage(err)),
                    },
                  );
                }}
              />
            </Card>
          ) : null}
          <Card dense title={t('oversightTitle')}>
            {!selectedModel ? (
              <p className="mx-sm mx-muted">{t('selectModel')}</p>
            ) : (
              <QueryState query={oversight} label={t('loadingOversight')}>
                {(rows) => (
                  <div className="mx-scroll">
                    <table className="mx-table">
                      <thead>
                        <tr>
                          <th scope="col">{t('colRecorded')}</th>
                          <th scope="col">{t('colPatient')}</th>
                          <th scope="col">{t('colDecision')}</th>
                          <th scope="col">{t('colClinician')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.oversight_id}>
                            <td className="mx-num">{r.recorded_at}</td>
                            <td className="mx-code">{r.patient_ref}</td>
                            <td>{r.gateway_decision}</td>
                            <td>{r.clinician_action}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </QueryState>
            )}
          </Card>
        </>
      )}
    </QueryState>
  );
}

function MetricsTable({
  models,
  selected,
  onSelect,
}: {
  models: ModelMetrics[];
  selected?: string;
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation(NS);
  return (
    <div className="mx-scroll">
      <table className="mx-table">
        <thead>
          <tr>
            <th scope="col">{t('colModel')}</th>
            <th scope="col">{t('colLatency')}</th>
            <th scope="col">{t('colCitation')}</th>
            <th scope="col">{t('colDrift')}</th>
          </tr>
        </thead>
        <tbody>
          {models.map((m) => {
            const cite = citationPassPercent(m);
            const drift = driftLabel(m);
            const active = selected === m.model_id;
            return (
              <tr
                key={m.model_id}
                onClick={() => onSelect(m.model_id)}
                style={{ cursor: 'pointer', outline: active ? '2px solid var(--mx-accent)' : undefined }}
              >
                <td>
                  <b>{m.model_id}</b>
                  {m.suspended ? (
                    <>
                      <br />
                      <Badge tone="critical">suspended</Badge>
                    </>
                  ) : null}
                </td>
                <td className="mx-num">{((m.latency_p95_ms ?? 0) / 1000).toFixed(1)} s</td>
                <td style={{ width: 180 }}>
                  <span className="mx-row" style={{ gap: 8 }}>
                    <span className="mx-bar" style={{ flex: 1 }} role="img" aria-label={`${cite}%`}>
                      <i style={{ width: `${cite}%` }} />
                    </span>
                    <b className="mx-num">{cite}%</b>
                  </span>
                </td>
                <td>
                  <Badge tone={drift.tone}>{drift.text}</Badge>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SuspensionsCard({
  suspensions,
  onReenable,
}: {
  suspensions: RouteSuspension[];
  onReenable: (model_id: string) => void;
}) {
  const { t } = useTranslation(NS);
  const active = suspensions.filter((s) => s.suspended);
  if (!active.length) return null;
  return (
    <Card dense title={t('suspensionsTitle')}>
      <div className="mx-scroll">
        <table className="mx-table">
          <thead>
            <tr>
              <th scope="col">{t('colModel')}</th>
              <th scope="col">{t('colReason')}</th>
              <th scope="col">{t('colSuspendedAt')}</th>
              <th scope="col">
                <span className="mx-visually-hidden">{t('reenable')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {active.map((s) => (
              <tr key={s.model_id}>
                <td>{s.model_id}</td>
                <td>{s.reason}</td>
                <td className="mx-num">{s.suspended_at}</td>
                <td style={{ textAlign: 'end' }}>
                  <Button size="sm" onClick={() => onReenable(s.model_id)}>
                    {t('reenable')}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ChangeControlSection() {
  const { t } = useTranslation(NS);
  const propose = useProposeChangeMutation();
  const stepMut = useChangeStepMutation();
  const [change, setChange] = useState<ChangeRequestView | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [form, setForm] = useState<ChangeRequestCreate>({
    kind: 'model_version',
    target_ref: 'synthetic-clinical-llm',
    description: 'Bump synthetic manifest lock for rehearsal',
    manifest_path: 'configs/medical/models/synthetic-clinical-llm.yaml',
    prompt_template_id: null,
  });

  const step = change ? nextChangeStep(change.status) : null;

  const runStep = (which: 'evaluate' | 'approve' | 'apply') => {
    if (!change || !canRunChangeStep(change.status, which)) return;
    setStepError(null);
    stepMut.mutate(
      { change_id: change.change_id, step: which },
      {
        onSuccess: (view) => setChange(view),
        onError: (err) => setStepError(changeErrorMessage(err)),
      },
    );
  };

  return (
    <>
      <BasisPanel
        defaultOpen
        basis={{
          inputs: t('basisInputs'),
          logic: t('basisLogic'),
          regulatory: t('basisRegulatory'),
          modelPath: t('modelPath'),
          evidence: [{ id: 'mx45', tier: 2, title: 'MX-45 model monitoring change control' }],
        }}
      />
      <Card dense title={t('changeTitle')}>
        <div className="mx-row" style={{ flexWrap: 'wrap', gap: 12 }}>
          <label className="mx-sm">
            {t('changeKind')}
            <select
              className="mx-input"
              value={form.kind}
              onChange={(e) =>
                setForm((f: ChangeRequestCreate) => ({ ...f, kind: e.target.value as ChangeRequestCreate['kind'] }))
              }
            >
              <option value="model_version">model_version</option>
              <option value="prompt_template">prompt_template</option>
              <option value="monitoring_threshold">monitoring_threshold</option>
            </select>
          </label>
          <label className="mx-sm" style={{ flex: 1, minWidth: 200 }}>
            {t('changeTarget')}
            <input
              className="mx-input"
              value={form.target_ref}
              onChange={(e) => setForm((f: ChangeRequestCreate) => ({ ...f, target_ref: e.target.value }))}
              style={{ width: '100%' }}
            />
          </label>
        </div>
        <label className="mx-sm" style={{ display: 'block', marginBlockStart: 8 }}>
          {t('changeDescription')}
          <textarea
            className="mx-input"
            rows={2}
            value={form.description}
            onChange={(e) => setForm((f: ChangeRequestCreate) => ({ ...f, description: e.target.value }))}
            style={{ width: '100%' }}
          />
        </label>
        <Button
          style={{ marginBlockStart: 8 }}
          disabled={propose.isPending || !!change}
          onClick={() =>
            propose.mutate(form, {
              onSuccess: (view) => setChange(view),
              onError: (err) => setStepError(changeErrorMessage(err)),
            })
          }
        >
          {t('propose')}
        </Button>
      </Card>
      {change ? (
        <Card dense title={t('changeStatus')}>
          <p className="mx-sm">
            <Badge tone="info">{changeStatusLabel(change.status)}</Badge>
            <span className="mx-muted"> · {change.change_id}</span>
          </p>
          <dl className="mx-kv-grid mx-sm">
            <div>
              <dt>{t('evaluationRef')}</dt>
              <dd className="mx-code">{change.evaluation_ref || '—'}</dd>
            </div>
            <div>
              <dt>{t('approvalRecord')}</dt>
              <dd>
                <code className="mx-code">{JSON.stringify(change.approval_record ?? {})}</code>
              </dd>
            </div>
          </dl>
          {stepError ? (
            <div role="alert" className="mx-badge mx-badge--critical">
              {stepError}
            </div>
          ) : null}
          {step === 'evaluate' ? (
            <ApprovalActions
              approveLabel={t('stepEvaluate')}
              attestation={t('changeAttestEvaluate')}
              busy={stepMut.isPending}
              onApprove={() => runStep('evaluate')}
            />
          ) : null}
          {step === 'approve' ? (
            <ApprovalActions
              approveLabel={t('stepApprove')}
              attestation={t('changeAttestApprove')}
              busy={stepMut.isPending}
              onApprove={() => runStep('approve')}
            />
          ) : null}
          {step === 'apply' ? (
            <ApprovalActions
              approveLabel={t('stepApply')}
              attestation={t('changeAttestApply')}
              busy={stepMut.isPending}
              onApprove={() => runStep('apply')}
            />
          ) : null}
          {change.status === 'eval_failed' ? <Badge tone="critical">{changeStatusLabel('eval_failed')}</Badge> : null}
        </Card>
      ) : null}
    </>
  );
}