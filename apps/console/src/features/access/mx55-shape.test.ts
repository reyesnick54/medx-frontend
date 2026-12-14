// Audit page captured from S3M-Core 6ea9af3f (synthetic_demo): system events have actor_id null.
import { describe, expect, it } from 'vitest';
import shapes from '../../../../../fixtures/s3m-live/6ea9af3f.json';
import { parseAuditEventsPage } from './guards';

describe('MX-55 live audit shape', () => {
  it('reads events whose system actor is null', () => {
    const page = parseAuditEventsPage(shapes.audit);
    expect(page.items).toHaveLength(3);
    expect(page.items[0]?.actor_id).toBe('system');
    expect(page.chain.verified).toBe(true);
  });
});
