import type { useApp } from '@medx/app-kit';

type MedxApi = ReturnType<typeof useApp>['api'];
import { unwrap } from '@medx/app-kit';
import { parseAuditEventsPage, type AuditEventsPage } from './guards';

export interface AuditQueryFilters {
  domain?: string;
  event?: string;
  actor_id?: string;
  patient_ref?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}

export interface AuditEventsResult {
  page: AuditEventsPage;
  fromFixture: boolean;
}

/** GET /api/medical/audit/events (S3M-Core MX-55). Live only: an audit view never shows invented events. */
export async function fetchAuditEvents(api: MedxApi, filters: AuditQueryFilters): Promise<AuditEventsResult> {
  const raw = await unwrap(api.GET('/api/medical/audit/events', { params: { query: filters } }));
  return { page: parseAuditEventsPage(raw), fromFixture: false };
}
