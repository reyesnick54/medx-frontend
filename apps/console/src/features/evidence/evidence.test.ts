import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { groupControlsByFramework } from './types';
import { strings } from './strings';

describe('framework grouping', () => {
  it('lists missing controls first within each framework and orders frameworks by missing count', () => {
    const groups = groupControlsByFramework([
      {
        control_id: 'a',
        framework: 'HIPAA',
        title: 'A',
        status: 'collected',
        evidence: [],
        updated_at: null,
      },
      {
        control_id: 'b',
        framework: 'ISO 14971',
        title: 'B',
        status: 'missing',
        evidence: [],
        updated_at: null,
      },
      {
        control_id: 'c',
        framework: 'HIPAA',
        title: 'C',
        status: 'missing',
        evidence: [],
        updated_at: null,
      },
    ]);
    expect(groups[0]!.framework).toBe('HIPAA');
    expect(groups[0]!.controls[0]!.status).toBe('missing');
    expect(groups[0]!.missingCount).toBe(1);
  });
});

describe('console-evidence strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});