import { useTranslation } from '@medx/i18n';
import { Badge } from '@medx/ui';
import { NS } from './strings';

export function DemoDataBadge({ show }: { show: boolean }) {
  const { t } = useTranslation(NS);
  if (!show) return null;
  return (
    <Badge tone="info" icon="help">
      {t('demoData')}
    </Badge>
  );
}