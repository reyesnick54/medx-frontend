import type { useApp } from '@medx/app-kit';

type MedxApi = ReturnType<typeof useApp>['api'];
import { ApiError, unwrap } from '@medx/app-kit';
import systemStatusDemoFixture from './__fixtures__/system-status-safe.json';
import systemStatusUnsafeFixture from './__fixtures__/system-status.json';

export type DeploymentProfile = 'synthetic_demo' | 'clinical_pilot' | 'production' | string;

export interface SystemStatus {
  deployment_profile: DeploymentProfile;
  synthetic_only: boolean;
  inference: { execution_enabled: boolean; medx_inference_enabled: boolean };
  knowledge_live: boolean;
  denylisted_providers: string[];
  media_provider: 'fake' | 'livekit' | string;
  build: { version: string; commit: string };
  checked_at: string;
}

export function parseSystemStatus(raw: unknown): SystemStatus {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_system_status');
  const o = raw as Record<string, unknown>;
  const inf = o.inference;
  const build = o.build;
  if (
    typeof o.deployment_profile !== 'string' ||
    typeof o.synthetic_only !== 'boolean' ||
    !inf ||
    typeof inf !== 'object' ||
    typeof (inf as { execution_enabled?: unknown }).execution_enabled !== 'boolean' ||
    typeof (inf as { medx_inference_enabled?: unknown }).medx_inference_enabled !== 'boolean' ||
    typeof o.knowledge_live !== 'boolean' ||
    !Array.isArray(o.denylisted_providers) ||
    typeof o.media_provider !== 'string' ||
    !build ||
    typeof build !== 'object' ||
    typeof (build as { version?: unknown }).version !== 'string' ||
    typeof (build as { commit?: unknown }).commit !== 'string' ||
    typeof o.checked_at !== 'string'
  ) {
    throw new Error('invalid_system_status');
  }
  return {
    deployment_profile: o.deployment_profile,
    synthetic_only: o.synthetic_only,
    inference: {
      execution_enabled: (inf as { execution_enabled: boolean }).execution_enabled,
      medx_inference_enabled: (inf as { medx_inference_enabled: boolean }).medx_inference_enabled,
    },
    knowledge_live: o.knowledge_live,
    denylisted_providers: o.denylisted_providers.map(String),
    media_provider: o.media_provider,
    build: {
      version: (build as { version: string }).version,
      commit: (build as { commit: string }).commit,
    },
    checked_at: o.checked_at,
  };
}

export interface SystemStatusResult {
  status: SystemStatus;
  fromFixture: boolean;
}

/** TODO(MX-55): set to false once GET /api/medical/system/status is deployed on every target. */
const SYSTEM_STATUS_FIXTURE_FALLBACK = true;

// TODO(MX-55): path is already stable in S3M-Core; client types land with openapi pin bump.
export async function fetchSystemStatus(api: MedxApi): Promise<SystemStatusResult> {
  try {
    const raw = await unwrap(
      api.GET('/api/medical/system/status' as '/api/medical/identity/session'),
    );
    return { status: parseSystemStatus(raw), fromFixture: false };
  } catch (e) {
    if (SYSTEM_STATUS_FIXTURE_FALLBACK && e instanceof ApiError) {
      const fixture = import.meta.env.MODE === 'test' ? systemStatusUnsafeFixture : systemStatusDemoFixture;
      return { status: parseSystemStatus(fixture), fromFixture: true };
    }
    throw e;
  }
}