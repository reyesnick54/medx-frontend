import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { groupDiscrepanciesByKind, sortDiscrepancyKinds } from './discrepancies';
import type { MedRecDiscrepancy } from './guards';
import { normalizeSeverity, severityLabelKey, severityTone } from './severity';
import { strings } from './strings';

describe('severity mapping', () => {
  it('maps known severities to tones and labels', () => {
    expect(severityTone('contraindicated')).toBe('critical');
    expect(severityTone('major')).toBe('warning');
    expect(severityLabelKey('info')).toBe('severityInfo');
    expect(severityLabelKey('odd')).toBe('unknown');
    expect(normalizeSeverity(' Major ')).toBe('major');
  });
});

describe('discrepancy grouping', () => {
  const sample: MedRecDiscrepancy[] = [
    { discrepancy_id: 'a', kind: 'dose_mismatch', message: 'm1' },
    { discrepancy_id: 'b', kind: 'dose_mismatch', message: 'm2' },
    { discrepancy_id: 'c', kind: 'missing_ehr_order', message: 'm3' },
  ];

  it('groups by kind', () => {
    const groups = groupDiscrepanciesByKind(sample);
    expect(groups.dose_mismatch).toHaveLength(2);
    expect(groups.missing_ehr_order).toHaveLength(1);
    expect(sortDiscrepancyKinds(Object.keys(groups))).toEqual(['dose_mismatch', 'missing_ehr_order']);
  });
});

describe('strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});