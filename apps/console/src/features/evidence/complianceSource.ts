import { unwrap, useApp } from '@medx/app-kit';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import fixture from './__fixtures__/compliance-evidence.json';
import {
  groupControlsByFramework,
  isComplianceEvidenceResponse,
  type ComplianceEvidenceResponse,
  type EvidenceFramework,
} from './types';

/** Flip to live GET when MX-55 lands in openapi/medx-openapi.json. */
const USE_LIVE_COMPLIANCE_EVIDENCE = false;

// TODO(MX-55): replace body with unwrap(api.GET('/api/medical/compliance/evidence')) when typed.
export async function fetchComplianceEvidenceLive(api: ReturnType<typeof useApp>['api']): Promise<ComplianceEvidenceResponse> {
  const raw = await unwrap(
    // @ts-expect-error MX-55 path not in OpenAPI snapshot yet
    api.GET('/api/medical/compliance/evidence'),
  );
  if (!isComplianceEvidenceResponse(raw)) throw new Error('invalid_compliance_evidence_response');
  return raw;
}

export async function fetchComplianceEvidence(api: ReturnType<typeof useApp>['api']): Promise<ComplianceEvidenceResponse> {
  if (USE_LIVE_COMPLIANCE_EVIDENCE) {
    return fetchComplianceEvidenceLive(api);
  }
  if (!isComplianceEvidenceResponse(fixture)) throw new Error('invalid_fixture');
  return fixture;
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
    mutationFn: async (framework: EvidenceFramework) => {
      try {
        return await unwrap(
          // @ts-expect-error MX-55 path not in OpenAPI snapshot yet
          api.POST('/api/medical/compliance/evidence/packs', { body: { framework } }),
        );
      } catch (err) {
        if (!USE_LIVE_COMPLIANCE_EVIDENCE) {
          const id = `pack-${framework.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}`;
          return {
            pack_id: id,
            framework,
            created_at: new Date().toISOString(),
            size_bytes: 4096,
          };
        }
        throw err;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['console', 'compliance', 'evidence'] });
    },
  });
}

export async function downloadEvidencePack(_api: ReturnType<typeof useApp>['api'], pack_id: string): Promise<Blob> {
  // TODO(MX-55): switch to typed api.GET when the download path is in OpenAPI.
  const res = await fetch(`/api/medical/compliance/evidence/packs/${encodeURIComponent(pack_id)}/download`, {
    credentials: 'include',
  });
  if (res.ok) return res.blob();
  if (!USE_LIVE_COMPLIANCE_EVIDENCE) {
    return new Blob([`synthetic evidence pack ${pack_id}`], { type: 'application/zip' });
  }
  throw new Error('download_failed');
}

export { groupControlsByFramework };
export const complianceUsesDemoFixture = !USE_LIVE_COMPLIANCE_EVIDENCE;