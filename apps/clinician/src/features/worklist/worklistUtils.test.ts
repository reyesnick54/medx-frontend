import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { filterTabCount, filterWorklistItems, flagSeverityToTone } from './worklistUtils';
import { parseWorklist } from './worklistSource';
import worklistFixture from './__fixtures__/worklist.json';
import { strings } from './strings';

describe('worklist flag tones', () => {
  it('maps severity and precision kind', () => {
    expect(flagSeverityToTone({ kind: 'critical_result', label: 'K+', severity: 'critical' })).toBe('critical');
    expect(flagSeverityToTone({ kind: 'abnormal_result', label: 'HbA1c', severity: 'warning' })).toBe('warning');
    expect(flagSeverityToTone({ kind: 'precision', label: 'Precision', severity: 'info' })).toBe('brand');
  });
});

describe('worklist filters', () => {
  const worklist = parseWorklist(worklistFixture);

  it('counts telehealth and flagged tabs', () => {
    expect(filterTabCount(worklist.items, 'telehealth')).toBe(2);
    expect(filterTabCount(worklist.items, 'flagged')).toBe(4);
    expect(filterWorklistItems(worklist.items, 'telehealth')).toHaveLength(2);
  });
});

describe('worklist strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});