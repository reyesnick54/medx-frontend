import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { canRunChangeStep, nextChangeStep } from './changeControl';
import { isDenylistedProvider, parseRegistryModel } from './types';
import { strings } from './strings';

describe('change control gating', () => {
  it('sequences evaluate → approve → apply', () => {
    expect(canRunChangeStep('proposed', 'evaluate')).toBe(true);
    expect(canRunChangeStep('proposed', 'approve')).toBe(false);
    expect(nextChangeStep('proposed')).toBe('evaluate');
    expect(canRunChangeStep('eval_passed', 'approve')).toBe(true);
    expect(nextChangeStep('eval_passed')).toBe('approve');
    expect(canRunChangeStep('approved', 'apply')).toBe(true);
    expect(nextChangeStep('approved')).toBe('apply');
    expect(nextChangeStep('applied')).toBeNull();
  });
});

describe('registry denylist', () => {
  it('flags deepseek providers', () => {
    const row = parseRegistryModel({
      model_id: 'x',
      hub: 'deepseek',
      upstream_repo: 'deepseek/x',
      status: 'blocked',
      inference_enabled: false,
    });
    expect(row?.denylisted).toBe(true);
    expect(isDenylistedProvider('deepseek', 'deepseek')).toBe(true);
  });
});

describe('console-models strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});