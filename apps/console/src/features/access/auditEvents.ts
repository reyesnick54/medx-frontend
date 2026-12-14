import type { useApp } from '@medx/app-kit';

type MedxApi = ReturnType<typeof useApp>['api'];
import { ApiError, unwrap } from '@medx/app-kit';
import auditDemoFixture from './__fixtures__/audit-events.json';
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

/** TODO(MX-55): set to false once GET /api/medical/audit/events is deployed on every target. */
const AUDIT_EVENTS_FIXTURE_FALLBACK = true;

// TODO(MX-55): replace fixture fallback with live-only once openapi/client pin includes the route.
export async function fetchAuditEvents(api: MedxApi, filters: AuditQueryFilters): Promise<AuditEventsResult> {
  try {
    const request = (
      api.GET as (path: string, init?: { params?: { query?: AuditQueryFilters } }) => ReturnType<MedxApi['GET']>
    )('/api/medical/audit/events', { params: { query: filters } });
    const raw = await unwrap(request);
    return { page: parseAuditEventsPage(raw), fromFixture: false };
  } catch (e) {
    if (AUDIT_EVENTS_FIXTURE_FALLBACK && e instanceof ApiError) {
      const page = filterAuditFixture(parseAuditEventsPage(auditDemoFixture), filters);
      return { page, fromFixture: true };
    }
    throw e;
  }
}

function filterAuditFixture(page: AuditEventsPage, filters: AuditQueryFilters): AuditEventsPage {
  let items = [...page.items];
  if (filters.domain?.trim()) items = items.filter((i) => i.domain === filters.domain?.trim());
  if (filters.event?.trim()) items = items.filter((i) => i.event === filters.event?.trim());
  if (filters.actor_id?.trim()) items = items.filter((i) => i.actor_id.includes(filters.actor_id!.trim()));
  if (filters.patient_ref?.trim()) items = items.filter((i) => (i.patient_ref ?? '').includes(filters.patient_ref!.trim()));
  if (filters.cursor) {
    return { ...page, items: [], next_cursor: null };
  }
  const limit = filters.limit ?? 50;
  return { ...page, items: items.slice(0, limit), next_cursor: page.next_cursor };
}