import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Icon } from '@medx/ui';

/** An API error with the HTTP status and the server's detail, for honest error states. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly detail: unknown,
  ) {
    super(typeof detail === 'object' && detail && 'detail' in detail ? String((detail as { detail: unknown }).detail) : `HTTP ${status}`);
  }
}

/**
 * Turns an openapi-fetch result into data or a thrown ApiError, for use inside TanStack Query:
 *   useQuery({ queryKey: [...], queryFn: () => unwrap(api.GET('/api/...', { params })) })
 */
export async function unwrap<T>(p: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await p;
  if (error !== undefined || !response.ok) throw new ApiError(response.status, error);
  return data as T;
}

/**
 * Standard loading / error / empty handling. Every screen that reads the API renders through this,
 * so failures are never silent and never show stale or invented data.
 */
export function QueryState<T>({
  query,
  isEmpty,
  empty,
  children,
  label,
}: {
  query: UseQueryResult<T>;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
  label?: string;
}) {
  const { t } = useTranslation();
  if (query.isPending) {
    return (
      <div className="mx-card mx-card--dense" role="status" aria-live="polite" aria-busy="true">
        <span className="mx-sm mx-muted">{label ? `${t('state.loading')} · ${label}` : t('state.loading')}</span>
      </div>
    );
  }
  if (query.isError) {
    const err = query.error;
    const status = err instanceof ApiError ? err.status : undefined;
    return (
      <div className="mx-card mx-card--dense" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
        <Badge tone="critical">{status === 403 ? t('state.forbidden') : status === 404 ? t('state.notFound') : t('state.error')}</Badge>
        <span className="mx-sm mx-muted">{err.message}</span>
        <Button size="sm" onClick={() => void query.refetch()}>
          <Icon name="activity" />
          {t('state.retry')}
        </Button>
      </div>
    );
  }
  const data = query.data as T;
  if (isEmpty?.(data)) {
    return <div className="mx-card mx-card--dense mx-sm mx-muted">{empty ?? t('state.empty')}</div>;
  }
  return <>{children(data)}</>;
}
