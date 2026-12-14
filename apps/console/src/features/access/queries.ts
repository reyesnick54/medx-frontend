import { useQuery } from '@tanstack/react-query';
import { unwrap, useApp, useSession } from '@medx/app-kit';
import { fetchAuditEvents, type AuditQueryFilters } from './auditEvents';
import {
  parseAccessGrants,
  parseBreakGlassQueue,
  parseConsentAccessLog,
  parseConsentGrants,
  parseInactiveAccounts,
  parseScimList,
} from './guards';
import { CAP_AUDIT_READ, CAP_POLICY_ADMIN } from '../overview/capabilities';

export function useTenantId(): string {
  const session = useSession();
  return session.data?.user.tenant ?? 'synthetic-tenant-a';
}

export function useAccessGrantsQuery() {
  const { api } = useApp();
  const tenantId = useTenantId();
  const enabled = useHasPolicyAdmin();
  return useQuery({
    queryKey: ['console', 'identity', 'grants', tenantId],
    enabled,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medical/identity/access-review/grants', { params: { query: { tenant_id: tenantId } } }),
      );
      return parseAccessGrants(raw);
    },
  });
}

export function useInactiveAccountsQuery() {
  const { api } = useApp();
  const tenantId = useTenantId();
  const enabled = useHasPolicyAdmin();
  return useQuery({
    queryKey: ['console', 'identity', 'inactive', tenantId],
    enabled,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medical/identity/access-review/inactive-accounts', { params: { query: { tenant_id: tenantId } } }),
      );
      return parseInactiveAccounts(raw);
    },
  });
}

export function useScimUsersQuery() {
  const { api } = useApp();
  const tenantId = useTenantId();
  const enabled = useHasPolicyAdmin();
  return useQuery({
    queryKey: ['console', 'identity', 'scim', tenantId],
    enabled,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medical/identity/scim/v2/Users', {
          params: { query: { filter: `tenantId eq "${tenantId}"` } },
        }),
      );
      return parseScimList(raw);
    },
  });
}

export function useBreakGlassQueueQuery() {
  const { api } = useApp();
  const tenantId = useTenantId();
  const enabled = useHasPolicyAdmin();
  return useQuery({
    queryKey: ['console', 'break-glass', 'queue', tenantId],
    enabled,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medical/identity/access-review/break-glass-queue', { params: { query: { tenant_id: tenantId } } }),
      );
      return parseBreakGlassQueue(raw);
    },
  });
}

export function useConsentLookup(patientId: string | undefined) {
  const { api } = useApp();
  const enabled = useHasPolicyAdmin() && !!patientId?.trim();
  const pid = patientId?.trim() ?? '';
  const grantsQuery = useQuery({
    queryKey: ['console', 'consent', 'grants', pid],
    enabled,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patient-companion/consent/grants', { params: { query: { patient_id: pid } } }),
      );
      return parseConsentGrants(raw);
    },
  });
  const logQuery = useQuery({
    queryKey: ['console', 'consent', 'access-log', pid],
    enabled,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medx/workflow/patient-companion/consent/access-log', { params: { query: { patient_id: pid } } }),
      );
      return parseConsentAccessLog(raw);
    },
  });
  return { grantsQuery, logQuery, enabled };
}

export function useAuditEventsQuery(filters: AuditQueryFilters, enabled: boolean) {
  const { api } = useApp();
  return useQuery({
    queryKey: ['console', 'audit', 'events', filters],
    enabled,
    queryFn: () => fetchAuditEvents(api, filters),
    staleTime: 10_000,
  });
}

export function useHasPolicyAdmin(): boolean {
  const session = useSession();
  return !!session.data?.user.capabilities.includes(CAP_POLICY_ADMIN);
}

export function useHasAuditRead(): boolean {
  const session = useSession();
  const caps = session.data?.user.capabilities ?? [];
  return caps.includes(CAP_AUDIT_READ) || caps.includes(CAP_POLICY_ADMIN);
}