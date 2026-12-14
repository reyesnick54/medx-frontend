import { useTranslation } from '@medx/i18n';
import { Badge } from '@medx/ui';
import type { SafetyGate } from './gates';
import { NS } from './strings';

export function GateBadge({ gate }: { gate: SafetyGate }) {
  const { t } = useTranslation(NS);
  const badgeText = gate.detail ?? t(gate.badgeKey);
  const label = gate.unsafe ? `${badgeText}${t('gateUnsafeSuffix')}` : badgeText;
  return (
    <Badge tone={gate.tone} icon={gate.unsafe ? 'alert' : gate.tone === 'normal' ? 'check' : undefined}>
      {label}
    </Badge>
  );
}