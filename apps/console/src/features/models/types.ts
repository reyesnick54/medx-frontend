export interface ModelMetrics {
  model_id: string;
  task_id?: string;
  sample_count?: number;
  abstention_rate?: number;
  citation_failure_rate?: number;
  clinician_reject_rate?: number;
  latency_p95_ms?: number;
  population_stability_index?: number;
  thresholds_breached?: string[];
  suspended?: boolean;
}

export interface RouteSuspension {
  model_id: string;
  suspended: boolean;
  reason?: string;
  suspended_at?: string;
  reenabled_at?: string;
  reenable_reason?: string;
  reenabled_by?: string;
}

export interface MonitoringDashboard {
  draft_notice?: string;
  models?: ModelMetrics[];
  suspensions?: RouteSuspension[];
}

export interface ChangeRequestView {
  change_id: string;
  kind: 'model_version' | 'prompt_template' | 'monitoring_threshold';
  target_ref: string;
  description: string;
  status: string;
  evaluation_ref?: string;
  approval_record?: Record<string, unknown>;
}

export interface ChangeRequestCreate {
  kind: 'model_version' | 'prompt_template' | 'monitoring_threshold';
  target_ref: string;
  description: string;
  manifest_path?: string | null;
  prompt_template_id?: string | null;
}

export interface RegistryModel {
  model_id: string;
  provider: string;
  hub: string;
  upstream_repo: string;
  revision: string;
  version_lock: string;
  allowed_uses: string;
  status: string;
  inference_enabled: boolean;
  denylisted: boolean;
}

export interface SourceAdapter {
  name: string;
  url: string;
  target: string;
  purpose: string;
  upstream_commit: string;
  license_review: string;
}

export interface RegistrySnapshot {
  models: RegistryModel[];
  source_adapters: SourceAdapter[];
  inference_any_enabled: boolean;
}

export interface OversightRow {
  oversight_id: string;
  request_id: string;
  patient_ref: string;
  model_id: string;
  model_version_id: string;
  gateway_decision: string;
  clinician_action: string;
  recorded_at: string;
}

export function parseRegistryModel(raw: Record<string, unknown>): RegistryModel | null {
  const model_id = typeof raw.model_id === 'string' ? raw.model_id : '';
  if (!model_id) return null;
  const hub = typeof raw.hub === 'string' ? raw.hub : '';
  const upstream = typeof raw.upstream_repo === 'string' ? raw.upstream_repo : '';
  const provider = hub || upstream.split('/')[0] || '—';
  const denylisted = isDenylistedProvider(provider, hub, upstream);
  const inference = Boolean(raw.inference_enabled);
  const status = typeof raw.status === 'string' ? raw.status : 'unknown';
  let allowed_uses = 'Reference only';
  if (inference && status === 'admitted') allowed_uses = 'Gateway inference (audited)';
  else if (inference) allowed_uses = 'Inference enabled (review status)';
  else if (status === 'admitted') allowed_uses = 'Catalog only — inference off';
  const locked = raw as { locked_version_id?: string };
  const version_lock =
    typeof locked.locked_version_id === 'string'
      ? locked.locked_version_id
      : typeof raw.revision === 'string'
        ? raw.revision
        : '—';
  return {
    model_id,
    provider,
    hub,
    upstream_repo: upstream,
    revision: typeof raw.revision === 'string' ? raw.revision : '—',
    version_lock,
    allowed_uses,
    status,
    inference_enabled: inference,
    denylisted,
  };
}

const DENYLISTED_MARKERS = ['deepseek'];

export function isDenylistedProvider(provider: string, hub = '', upstream = ''): boolean {
  const blob = `${provider} ${hub} ${upstream}`.toLowerCase();
  return DENYLISTED_MARKERS.some((m) => blob.includes(m));
}

export function parseSourceAdapter(raw: Record<string, unknown>): SourceAdapter | null {
  const name = typeof raw.name === 'string' ? raw.name : '';
  if (!name) return null;
  return {
    name,
    url: typeof raw.url === 'string' ? raw.url : '—',
    target: typeof raw.target === 'string' ? raw.target : '—',
    purpose: typeof raw.purpose === 'string' ? raw.purpose : '—',
    upstream_commit: typeof raw.upstream_commit === 'string' ? raw.upstream_commit : '—',
    license_review: typeof raw.license_review === 'string' ? raw.license_review : '—',
  };
}

export function parseOversightRow(raw: Record<string, unknown>): OversightRow | null {
  const oversight_id = typeof raw.oversight_id === 'string' ? raw.oversight_id : '';
  if (!oversight_id) return null;
  return {
    oversight_id,
    request_id: typeof raw.request_id === 'string' ? raw.request_id : '—',
    patient_ref: typeof raw.patient_ref === 'string' ? raw.patient_ref : '—',
    model_id: typeof raw.model_id === 'string' ? raw.model_id : '—',
    model_version_id: typeof raw.model_version_id === 'string' ? raw.model_version_id : '—',
    gateway_decision: typeof raw.gateway_decision === 'string' ? raw.gateway_decision : '—',
    clinician_action: typeof raw.clinician_action === 'string' ? raw.clinician_action : '—',
    recorded_at: typeof raw.recorded_at === 'string' ? raw.recorded_at : '—',
  };
}

export function citationPassPercent(m: ModelMetrics): number {
  const fail = m.citation_failure_rate ?? 0;
  return Math.round(Math.max(0, Math.min(1, 1 - fail)) * 100);
}

export function driftLabel(m: ModelMetrics): { tone: 'normal' | 'warning' | 'critical'; text: string } {
  const breached = m.thresholds_breached ?? [];
  if (m.suspended || breached.length > 2) return { tone: 'critical', text: 'Suspended / threshold breach' };
  if (breached.length > 0 || (m.population_stability_index ?? 0) > 0.2) {
    return { tone: 'warning', text: breached[0] ?? 'Drift watch' };
  }
  return { tone: 'normal', text: 'Stable' };
}