export type EvidenceFramework = 'IEC 62304' | 'ISO 14971' | 'HIPAA' | 'PDPL' | string;

export type ControlStatus = 'collected' | 'in_progress' | 'missing' | 'not_applicable';

export interface EvidenceFileRef {
  path: string;
  sha256: string;
}

export interface ComplianceControl {
  control_id: string;
  framework: EvidenceFramework;
  title: string;
  status: ControlStatus;
  evidence: EvidenceFileRef[];
  updated_at: string | null;
}

export interface EvidencePack {
  pack_id: string;
  framework: EvidenceFramework;
  created_at: string;
  size_bytes: number;
}

export interface ComplianceEvidenceResponse {
  generated_at: string;
  items: ComplianceControl[];
  packs: EvidencePack[];
}

export function isComplianceEvidenceResponse(v: unknown): v is ComplianceEvidenceResponse {
  if (!v || typeof v !== 'object') return false;
  const o = v as ComplianceEvidenceResponse;
  return typeof o.generated_at === 'string' && Array.isArray(o.items) && Array.isArray(o.packs);
}

const STATUS_ORDER: Record<ControlStatus, number> = {
  missing: 0,
  in_progress: 1,
  collected: 2,
  not_applicable: 3,
};

export function sortControlsForDisplay(controls: ComplianceControl[]): ComplianceControl[] {
  return [...controls].sort((a, b) => {
    const sa = STATUS_ORDER[a.status] ?? 9;
    const sb = STATUS_ORDER[b.status] ?? 9;
    if (sa !== sb) return sa - sb;
    return a.control_id.localeCompare(b.control_id);
  });
}

export interface FrameworkGroup {
  framework: EvidenceFramework;
  controls: ComplianceControl[];
  missingCount: number;
}

export function groupControlsByFramework(controls: ComplianceControl[]): FrameworkGroup[] {
  const map = new Map<string, ComplianceControl[]>();
  for (const c of controls) {
    const list = map.get(c.framework) ?? [];
    list.push(c);
    map.set(c.framework, list);
  }
  return [...map.entries()]
    .map(([framework, list]) => ({
      framework,
      controls: sortControlsForDisplay(list),
      missingCount: list.filter((c) => c.status === 'missing').length,
    }))
    .sort((a, b) => b.missingCount - a.missingCount || a.framework.localeCompare(b.framework));
}