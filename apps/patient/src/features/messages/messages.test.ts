import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { commandKeyForScope, clearCommandKeyScope } from './commandKey';
import { formatDueDateWords } from './dueDate';
import { parseMessageInbox } from './guards';
import { strings } from './strings';
import inbox from './__fixtures__/inbox.json';

describe('patient messages utils', () => {
  it('reuses command key per scope until cleared', () => {
    clearCommandKeyScope('a');
    const k1 = commandKeyForScope('a');
    const k2 = commandKeyForScope('a');
    expect(k1).toBe(k2);
    clearCommandKeyScope('a');
    const k3 = commandKeyForScope('a');
    expect(k3).not.toBe(k1);
  });

  it('formats due dates in words', () => {
    const now = new Date('2026-12-14T12:00:00Z');
    expect(formatDueDateWords('2026-12-15T09:00:00+00:00', 'en', now)).toBe('Due tomorrow');
    expect(formatDueDateWords('2026-12-15T09:00:00+00:00', 'ar', now)).toBe('مستحق غداً');
  });

  it('hides undelivered care messages', () => {
    const parsed = parseMessageInbox(inbox);
    expect(parsed.care_messages).toHaveLength(1);
    expect(parsed.care_messages[0]?.message_id).toBe('msg-synth-001');
  });

  it('has Arabic strings', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});