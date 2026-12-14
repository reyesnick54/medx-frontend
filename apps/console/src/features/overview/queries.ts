import { useQuery } from '@tanstack/react-query';
import { unwrap, useApp, useSession } from '@medx/app-kit';
import { parseBreakGlassQueue } from '../access/guards';
import { fetchAuditEvents } from '../access/auditEvents';
import { fetchSystemStatus } from './systemStatus';
import { CAP_POLICY_ADMIN } from './capabilities';

export function useSystemStatusQuery() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['console', 'system', 'status'],
    queryFn: () => fetchSystemStatus(api).then((r) => r),
    staleTime: 30_000,
  });
}

export function useModelDashboardQuery() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['console', 'model', 'dashboard'],
    queryFn: () => unwrap(api.GET('/api/medical/model_monitoring/dashboard')),
    staleTime: 60_000,
  });
}

export function useBreakGlassPreviewQuery() {
  const { api } = useApp();
  const session = useSession();
  const tenantId = session.data?.user.tenant ?? 'synthetic-tenant-a';
  const enabled = !!session.data?.user.capabilities.includes(CAP_POLICY_ADMIN);
  return useQuery({
    queryKey: ['console', 'break-glass', 'preview', tenantId],
    enabled,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medical/identity/access-review/break-glass-queue', { params: { query: { tenant_id: tenantId } } }),
      );
      return parseBreakGlassQueue(raw);
    },
    staleTime: 30_000,
  });
}

export function useActiveDirectoryCountQuery() {
  const { api } = useApp();
  const session = useSession();
  const tenantId = session.data?.user.tenant ?? 'synthetic-tenant-a';
  const enabled = !!session.data?.user.capabilities.includes(CAP_POLICY_ADMIN);
  return useQuery({
    queryKey: ['console', 'identity', 'grants', 'count', tenantId],
    enabled,
    queryFn: async () => {
      const raw = await unwrap(
        api.GET('/api/medical/identity/access-review/grants', { params: { query: { tenant_id: tenantId } } }),
      );
      const grants = (raw as { active_grants?: unknown[] }).active_grants;
      if (!Array.isArray(grants)) return 0;
      return grants.filter((g) => g && typeof g === 'object' && (g as { active?: boolean }).active).length;
    },
    staleTime: 60_000,
  });
}

export function useRecentAuditQuery() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['console', 'audit', 'recent'],
    queryFn: () => fetchAuditEvents(api, { limit: 5 }).then((r) => r),
    staleTime: 30_000,
  });
}