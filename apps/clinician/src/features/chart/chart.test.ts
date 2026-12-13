import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { sortChangeGroups, type ChangeGroup } from './changes';
import { labBadgeTone, labRangeForCode } from './labRange';
import { syntheticPatientIdFromSeed, DEMO_PATIENT_SEED } from './seed';
import { strings } from './strings';

describe('chart seed', () => {
  it('matches S3M-Core synthetic id for demo seed', () => {
    expect(syntheticPatientIdFromSeed(DEMO_PATIENT_SEED)).toBe('synthetic-73475cb40a56');
  });
});

describe('labBadgeTone', () => {
  it('maps in-range, borderline and critical HbA1c', () => {
    const range = labRangeForCode('4548-4')!;
    expect(labBadgeTone(5.2, range)).toBe('normal');
    expect(labBadgeTone(6.2, range)).toBe('warning');
    expect(labBadgeTone(9.5, range)).toBe('critical');
  });
});

describe('sortChangeGroups', () => {
  it('orders by event_seq descending and hides restricted impacts', () => {
    const groups: ChangeGroup[] = [
      { event_seq: 2, impacts: [{ finding_summary: 'B', restricted: false }] },
      { event_seq: 5, impacts: [{ finding_summary: 'A', restricted: false }, { finding_summary: 'hidden', restricted: true }] },
      { event_seq: 1, impacts: [] },
    ];
    const sorted = sortChangeGroups(groups);
    expect(sorted.map((g) => g.event_seq)).toEqual([5, 2, 1]);
    expect(sorted[0]!.impacts).toHaveLength(1);
    expect(sorted[0]!.impacts![0]!.finding_summary).toBe('A');
  });
});

describe('chart strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});