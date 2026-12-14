import { describe, expect, it, vi } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import releasedFixture from './__fixtures__/released.json';
import timelineFixture from './__fixtures__/timeline.json';
import { parseReleased, parseTimeline } from './guards';
import { strings } from './strings';
import { filterPatientEvidence, flagMessageKey, groupResultsByDate, groupTimelineByDay } from './utils';

describe('patient-health utils', () => {
  it('maps result flags to string keys', () => {
    expect(flagMessageKey('high')).toBe('flagHigh');
    expect(flagMessageKey('low')).toBe('flagLow');
    expect(flagMessageKey('normal')).toBe('flagNormal');
    expect(flagMessageKey(null)).toBe('flagUnknown');
  });

  it('groups released results by date newest first', () => {
    const data = parseReleased(releasedFixture);
    const groups = groupResultsByDate(data.items);
    expect(groups[0]?.dateKey).toBe('2026-12-01');
    expect(groups[0]?.items[0]?.result?.display).toBe('HbA1c');
  });

  it('filters tier-5 evidence and logs a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const item = dataItemWithEvidence();
    const visible = filterPatientEvidence(item);
    expect(visible.map((e) => e.tier)).not.toContain(5);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('groups timeline events by day', () => {
    const tl = parseTimeline(timelineFixture);
    const groups = groupTimelineByDay(tl.events);
    expect(groups[0]?.day).toBe('2026-12-13');
    expect(groups.length).toBeGreaterThan(1);
  });
});

describe('patient-health strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});

function dataItemWithEvidence() {
  const data = parseReleased(releasedFixture);
  const plan = data.items.find((i) => i.kind === 'care_plan');
  return plan?.evidence ?? [];
}