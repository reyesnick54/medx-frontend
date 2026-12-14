import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import systemStatusFixture from './__fixtures__/system-status.json';
import { inferenceUnsafe, knowledgeLiveUnsafe, safetyGatesForStatus, syntheticOnlyUnsafe } from './gates';
import { parseSystemStatus } from './systemStatus';
import { strings } from './strings';

describe('console overview gates', () => {
  const status = parseSystemStatus(systemStatusFixture);

  it('marks inference on as unsafe in synthetic_demo', () => {
    expect(inferenceUnsafe(true, 'synthetic_demo')).toBe(true);
    expect(inferenceUnsafe(false, 'synthetic_demo')).toBe(false);
    expect(inferenceUnsafe(true, 'production')).toBe(false);
  });

  it('builds critical gate when profile forbids inference', () => {
    const gates = safetyGatesForStatus(status);
    const inference = gates.find((g) => g.id === 'inference');
    expect(inference?.unsafe).toBe(true);
    expect(inference?.tone).toBe('critical');
  });

  it('flags knowledge live and missing synthetic-only in demo profile', () => {
    expect(knowledgeLiveUnsafe({ ...status, knowledge_live: true }, 'synthetic_demo')).toBe(true);
    expect(syntheticOnlyUnsafe({ ...status, synthetic_only: false }, 'synthetic_demo')).toBe(true);
  });

  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});