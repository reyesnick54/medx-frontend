import { useTranslation } from '@medx/i18n';
import { Badge } from '@medx/ui';
import { meEndpointsUseDemoData } from './patientMe';
import { NS } from './strings';

export function DemoDataBadge() {
  const { t } = useTranslation(NS);
  if (!meEndpointsUseDemoData()) return null;
  return (
    <Badge tone="info" icon="help">
      {t('demoData')}
    </Badge>
  );
}