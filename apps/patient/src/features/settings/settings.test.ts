import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { summarizeConsentChange } from './consentSummary';
import { parseAccessLog } from './guards';
import { strings } from './strings';
import accessLog from './__fixtures__/access-log.json';

describe('patient settings utils', () => {
  it('summarizes consent grant changes', () => {
    const summary = summarizeConsentChange({
      action: 'grant',
      granteeRef: 'Riverdale clinic',
      categories: ['clinical'],
      purposes: ['treatment'],
      locale: 'en',
      labelCategory: (id) => id,
      labelPurpose: (id) => id,
    });
    expect(summary).toContain('Riverdale clinic');
    expect(summary).toContain('clinical');
  });

  it('marks break-glass access log entries', () => {
    const log = parseAccessLog(accessLog);
    expect(log.entries.find((e) => e.entry_id === 'log-synth-002')?.break_glass).toBe(true);
  });

  it('has Arabic strings', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});