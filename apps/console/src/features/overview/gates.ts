import type { SystemStatus } from './systemStatus';

export type GateTone = 'normal' | 'critical' | 'warning' | 'info';

export interface SafetyGate {
  id: string;
  labelKey: string;
  badgeKey: string;
  tone: GateTone;
  unsafe: boolean;
  /** Optional literal for badges that are not simple on/off (profile, build version). */
  detail?: string;
}

/** Returns safety gate rows for the deployment profile; unsafe gates use critical tone. */
export function safetyGatesForStatus(status: SystemStatus): SafetyGate[] {
  const profile = status.deployment_profile;
  const inferOn = status.inference.execution_enabled || status.inference.medx_inference_enabled;
  const deepseekBlocked = status.denylisted_providers.map((p) => p.toLowerCase()).includes('deepseek');

  return [
    gateInference(inferOn, profile),
    {
      id: 'knowledge_live',
      labelKey: 'gateKnowledgeLive',
      badgeKey: status.knowledge_live ? 'badgeOn' : 'badgeOff',
      tone: knowledgeLiveUnsafe(status, profile) ? 'critical' : 'normal',
      unsafe: knowledgeLiveUnsafe(status, profile),
    },
    {
      id: 'synthetic_only',
      labelKey: 'gateSyntheticOnly',
      badgeKey: status.synthetic_only ? 'badgeOn' : 'badgeOff',
      tone: syntheticOnlyUnsafe(status, profile) ? 'critical' : 'normal',
      unsafe: syntheticOnlyUnsafe(status, profile),
    },
    {
      id: 'denylisted_providers',
      labelKey: 'gateDenylisted',
      badgeKey: deepseekBlocked ? 'badgeBlocked' : 'badgeAllowed',
      tone: deepseekBlocked ? 'normal' : 'critical',
      unsafe: !deepseekBlocked,
    },
    {
      id: 'media_provider',
      labelKey: 'gateMedia',
      badgeKey: status.media_provider === 'fake' ? 'badgeFakeMedia' : 'badgeLiveMedia',
      tone: mediaUnsafe(status, profile) ? 'critical' : 'normal',
      unsafe: mediaUnsafe(status, profile),
    },
    {
      id: 'deployment_profile',
      labelKey: 'gateProfile',
      badgeKey: 'badgeProfile',
      tone: 'info',
      unsafe: false,
      detail: status.deployment_profile,
    },
    {
      id: 'build',
      labelKey: 'gateBuild',
      badgeKey: 'badgeBuild',
      tone: 'info',
      unsafe: false,
      detail: `${status.build.version} (${status.build.commit.slice(0, 7)})`,
    },
  ];
}

function gateInference(inferOn: boolean, profile: string): SafetyGate {
  const unsafe = inferenceUnsafe(inferOn, profile);
  return {
    id: 'inference',
    labelKey: 'gateInference',
    badgeKey: inferOn ? 'badgeOn' : 'badgeOff',
    tone: unsafe ? 'critical' : 'normal',
    unsafe,
  };
}

/** Exported for unit tests — inference on is unsafe in synthetic_demo. */
export function inferenceUnsafe(inferOn: boolean, profile: string): boolean {
  if (!inferOn) return false;
  return profile === 'synthetic_demo';
}

export function knowledgeLiveUnsafe(status: SystemStatus, profile: string): boolean {
  if (!status.knowledge_live) return false;
  return profile === 'synthetic_demo';
}

export function syntheticOnlyUnsafe(status: SystemStatus, profile: string): boolean {
  if (status.synthetic_only) return false;
  return profile === 'synthetic_demo';
}

export function mediaUnsafe(status: SystemStatus, profile: string): boolean {
  if (status.media_provider === 'fake') return false;
  return profile === 'synthetic_demo';
}