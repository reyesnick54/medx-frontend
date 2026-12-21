import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { clockTime, isCohortPatientId, shortDate } from '@medx/cohort';
import { strings as cohortStrings } from './strings';
import { strings as precisionStrings } from '../precision/cohort/strings';
import { strings as cindyStrings } from '../cindy/strings';
import { strings as settingsStrings } from '../settings/strings';

describe('Wave F3 strings', () => {
  it.each([
    ['cohort', cohortStrings],
    ['pcohort', precisionStrings],
    ['cindy', cindyStrings],
    ['csettings', settingsStrings],
  ])('%s has Arabic for every key', (_ns, bundle) => {
    expect(missingArabicKeys(bundle)).toEqual([]);
  });
});

describe('cohort helpers', () => {
  it('recognises synthetic cohort ids only', () => {
    expect(isCohortPatientId('p-tariq')).toBe(true);
    expect(isCohortPatientId('synthetic-73475cb40a56')).toBe(false);
    expect(isCohortPatientId(undefined)).toBe(false);
  });
  it('formats the patient-local date and time from ISO strings', () => {
    expect(shortDate('2026-12-15T09:30:00+03:00')).toBe('15 Dec');
    expect(shortDate('2026-12-15', true)).toBe('15 Dec 2026');
    expect(clockTime('2026-12-15T09:30:00-05:00')).toBe('09:30');
  });
});
