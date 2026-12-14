import { unwrap, useApp } from '@medx/app-kit';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  groupControlsByFramework,
  isComplianceEvidenceResponse,
  type ComplianceEvidenceResponse,
  type EvidenceFramework,
} from './types';

/** GET /api/medical/compliance/evidence (S3M-Core MX-55). */
export async function fetchComplianceEvidenceLive(api: ReturnType<typeof useApp>['api']): Promise<ComplianceEvidenceResponse> {
  const raw = await unwrap(api.GET('/api/medical/compliance/evidence'));
  if (!isComplianceEvidenceResponse(raw)) throw new Error('invalid_compliance_evidence_response');
  return raw;
}

export async function fetchComplianceEvidence(api: ReturnType<typeof useApp>['api']): Promise<ComplianceEvidenceResponse> {
  return fetchComplianceEvidenceLive(api);
}

export function useComplianceEvidenceQuery() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['console', 'compliance', 'evidence'],
    queryFn: () => fetchComplianceEvidence(api),
  });
}

export function useBuildPackMutation() {
  const { api } = useApp();
  const qc = useQueryClient();
  return useMutation({
    // Build failures surface as errors; a pack is never reported as built unless the server built it.
    mutationFn: (framework: EvidenceFramework) => unwrap(api.POST('/api/medical/compliance/evidence/packs', { body: { framework } })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['console', 'compliance', 'evidence'] });
    },
  });
}

/** Downloads a built pack (zip). Fails loudly; never substitutes a placeholder file. */
export async function downloadEvidencePack(api: ReturnType<typeof useApp>['api'], pack_id: string): Promise<Blob> {
  const { data, error, response } = await api.GET('/api/medical/compliance/evidence/packs/{pack_id}/download', {
    params: { path: { pack_id } },
    parseAs: 'blob',
  });
  if (error !== undefined || !response.ok || !(data instanceof Blob)) throw new Error(`download_failed (HTTP ${response.status})`);
  return data;
}

export { groupControlsByFramework };
/** Live since MX-55. */
export const complianceUsesDemoFixture = false;