import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { canJoinAt, sortAppointments } from './appointmentLogic';
import { strings } from './strings';

describe('patient visits logic', () => {
  it('can_join window is ten minutes before start through end', () => {
    const start = '2026-12-14T09:30:00+03:00';
    const end = '2026-12-14T09:50:00+03:00';
    expect(canJoinAt(new Date('2026-12-14T09:19:00+03:00'), start, end)).toBe(false);
    expect(canJoinAt(new Date('2026-12-14T09:20:00+03:00'), start, end)).toBe(true);
    expect(canJoinAt(new Date('2026-12-14T09:45:00+03:00'), start, end)).toBe(true);
    expect(canJoinAt(new Date('2026-12-14T09:51:00+03:00'), start, end)).toBe(false);
  });

  it('sorts appointments by start time', () => {
    const items = [
      { start: '2026-12-20T11:00:00+03:00' },
      { start: '2026-12-14T09:30:00+03:00' },
      { start: '2026-12-18T14:00:00+03:00' },
    ];
    expect(sortAppointments(items, 'asc').map((i) => i.start)).toEqual([
      '2026-12-14T09:30:00+03:00',
      '2026-12-18T14:00:00+03:00',
      '2026-12-20T11:00:00+03:00',
    ]);
    expect(sortAppointments(items, 'desc')[0]?.start).toBe('2026-12-20T11:00:00+03:00');
  });

  it('has Arabic for every English visits string', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});