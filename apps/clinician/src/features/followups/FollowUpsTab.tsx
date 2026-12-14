import { ImagingSection } from './ImagingSection';
import { FollowUpsInbox } from './FollowUpsInbox';
import { useTranslation } from '@medx/i18n';
import { NS } from './strings';
import './strings';

export function FollowUpsTabView({ patientId }: { patientId: string }) {
  const { t: tw } = useTranslation(NS);
  return (
    <section className="mx-stack" style={{ gap: 16 }} aria-label={tw('chartTabLabel')} data-patient={patientId}>
      <FollowUpsInbox patientId={patientId} compact />
      <ImagingSection patientId={patientId} />
    </section>
  );
}
