import type { AuditChain } from './guards';

export type ChainBadgeTone = 'normal' | 'critical';

export interface ChainBadgeState {
  tone: ChainBadgeTone;
  labelKey: 'chainVerified' | 'chainBroken';
  /** Interpolation values for i18n. */
  values: { through?: number; breakAt?: number };
}

export function chainBadgeState(chain: AuditChain): ChainBadgeState {
  if (chain.verified) {
    return {
      tone: 'normal',
      labelKey: 'chainVerified',
      values: { through: chain.verified_through_seq },
    };
  }
  return {
    tone: 'critical',
    labelKey: 'chainBroken',
    values: { breakAt: chain.break_at_seq ?? chain.verified_through_seq + 1 },
  };
}