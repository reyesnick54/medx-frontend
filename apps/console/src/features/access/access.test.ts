import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import auditBroken from './__fixtures__/audit-events-broken-chain.json';
import { auditEventsToCsv, escapeCsvCell } from './auditCsv';
import { chainBadgeState } from './chainBadge';
import { parseAuditEventsPage } from './guards';
import { strings } from './strings';

describe('audit chain badge', () => {
  it('reports verified state', () => {
    const page = parseAuditEventsPage(auditBroken);
    const ok = chainBadgeState({ verified: true, verified_through_seq: 10, break_at_seq: null });
    expect(ok.tone).toBe('normal');
    expect(ok.labelKey).toBe('chainVerified');
  });

  it('reports broken chain as critical', () => {
    const page = parseAuditEventsPage(auditBroken);
    const bad = chainBadgeState(page.chain);
    expect(bad.tone).toBe('critical');
    expect(bad.labelKey).toBe('chainBroken');
    expect(bad.values.breakAt).toBe(99);
  });
});

describe('audit CSV export', () => {
  it('escapes commas and quotes', () => {
    expect(escapeCsvCell('plain')).toBe('plain');
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
  });

  it('builds a header row and data rows', () => {
    const page = parseAuditEventsPage(auditBroken);
    const csv = auditEventsToCsv(page.items);
    expect(csv.split('\n')).toHaveLength(2);
    expect(csv).toContain('seq,recorded_at');
  });
});

describe('console access strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});