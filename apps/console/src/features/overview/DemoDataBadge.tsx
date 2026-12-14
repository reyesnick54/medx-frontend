import { useTranslation } from '@medx/i18n';
import { Badge } from '@medx/ui';
import { NS } from './strings';

export function DemoDataBadge() {
  const { t } = useTranslation(NS);
  return (
    <Badge tone="info" icon="book">
      {t('demoDataBadge')}
    </Badge>
  );
}