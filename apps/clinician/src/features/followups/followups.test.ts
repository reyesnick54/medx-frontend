import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { buildFollowUpActionPayload } from './actions';
import { dueDateTone, isDueOverdue } from './dueDate';
import { strings } from './strings';
import { mayOpenViewerInNewTab } from './viewerHandoff';

describe('due date tone', () => {
  const now = Date.parse('2026-01-01T12:00:00Z');

  it('marks future due dates as normal', () => {
    expect(dueDateTone('2026-02-01T12:00:00Z', now)).toBe('normal');
    expect(isDueOverdue('2026-02-01T12:00:00Z', now)).toBe(false);
  });

  it('escalates overdue tone by lateness', () => {
    expect(dueDateTone('2025-12-28T12:00:00Z', now)).toBe('warning');
    expect(dueDateTone('2025-11-01T12:00:00Z', now)).toBe('critical');
  });
});

describe('follow-up action payload', () => {
  it('builds close payload with revision and evidence', () => {
    expect(
      buildFollowUpActionPayload('close', {
        obligationId: 'obl-1',
        expectedRevision: 4,
        resultId: 'res-1',
        resultVersion: 2,
        reviewId: 'rev-1',
        commandKey: 'cmd-1',
      }),
    ).toEqual({
      action: 'close',
      obligation_id: 'obl-1',
      expected_revision: 4,
      command_key: 'cmd-1',
      result_id: 'res-1',
      result_version: 2,
      review_id: 'rev-1',
    });
  });
});

describe('viewer handoff policy', () => {
  it('allows same-origin viewer URLs', () => {
    const handoff = { viewer_url: 'http://localhost:5173/viewer', allowed_viewer_hosts: ['localhost'] };
    expect(mayOpenViewerInNewTab('http://localhost:5173/viewer?x=1', handoff, 'http://localhost:5173')).toBe(true);
    expect(mayOpenViewerInNewTab('https://evil.example/viewer', handoff, 'http://localhost:5173')).toBe(false);
  });
});

describe('strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});