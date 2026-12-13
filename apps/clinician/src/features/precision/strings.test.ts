import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { strings } from './strings';

describe('precision strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});