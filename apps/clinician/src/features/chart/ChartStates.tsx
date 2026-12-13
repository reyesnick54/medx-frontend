import { useTranslation } from '@medx/i18n';
import { Badge, Button, Icon } from '@medx/ui';
import { NS } from './strings';

export function ForbiddenState({ detail }: { detail?: string }) {
  const { t } = useTranslation(NS);
  return (
    <div className="mx-card mx-card--dense" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
      <Badge tone="critical">{t('forbidden')}</Badge>
      <h2 className="mx-h2" style={{ margin: 0 }}>
        {t('roleDeniedTitle')}
      </h2>
      <p className="mx-muted mx-sm" style={{ margin: 0 }}>
        {detail ?? t('roleDeniedDetail')}
      </p>
    </div>
  );
}

export function ChartErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="mx-card mx-card--dense" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
      <Badge tone="critical">Error</Badge>
      <span className="mx-sm mx-muted">{message}</span>
      {onRetry ? (
        <Button size="sm" onClick={onRetry}>
          <Icon name="activity" />
          Retry
        </Button>
      ) : null}
    </div>
  );
}