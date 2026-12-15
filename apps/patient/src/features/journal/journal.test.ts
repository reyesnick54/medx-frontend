import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { buildEntry } from './JournalPage';
import { strings } from './strings';

const t = ((k: string) => k) as never;

describe('patient log', () => {
  it('has Arabic for every key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
  it('builds entries per category and rejects incomplete forms', () => {
    expect(buildEntry('sleep', {}, t)).toBeNull();
    expect(buildEntry('sleep', { hours: '7.5', quality: '4' }, t)).toEqual({ category: 'sleep', title: '7.5 h sleep', detail: '', values: { hours: 7.5, quality: 4 } });
    expect(buildEntry('food', { what: 'Kabsa', kcal: '900', meal: 'lunch' }, t)).toMatchObject({ category: 'food', title: 'lunch', values: { meal: 'lunch', kcal: 900 } });
    expect(buildEntry('wellness', { stress: '4' }, t)).toMatchObject({ title: 'stress 4/5', values: { stress: 4 } });
    expect(buildEntry('symptom', { symptom: 'Headache', severity: '6' }, t)).toMatchObject({ title: 'Headache, 6/10' });
    expect(buildEntry('fitness', { minutes: 'abc' }, t)).toBeNull();
  });
});
