import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { commanderPayloadLeaks, isCommanderSafePayload } from './commanderSafe';
import commanderFixture from './__fixtures__/commander-summary.json';
import { strings } from './strings';

describe('commander-safe field filter', () => {
  it('accepts commander summary fixture', () => {
    expect(isCommanderSafePayload(commanderFixture)).toBe(true);
  });

  it('flags diagnosis-bearing clinician packets', () => {
    const leaks = commanderPayloadLeaks({
      conditions: [{ condition_id: 'c1', display: 'Asthma', code: 'J45' }],
    });
    expect(leaks.some((l) => l.includes('conditions'))).toBe(true);
  });
});

describe('console-readiness strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});