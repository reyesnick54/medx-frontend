import { DemoBanner, QueryState, useApp } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, LinkButton, PageHeader } from '@medx/ui';
import { useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { DemoDataBadge } from './DemoDataBadge';
import { formatAppointmentWhen } from './format';
import { useCancelAppointment, useMeAppointments, useSchedulingAppointment } from './queries';
import { NS } from './strings';

export function VisitDetails() {
  const { appointmentId = '' } = useParams();
  const { t } = useTranslation(NS);
  const { locale } = useApp();
  const loc = locale === 'ar' ? 'ar' : 'en';
  const detail = useSchedulingAppointment(appointmentId);
  const upcoming = useMeAppointments('upcoming');
  const listItem = useMemo(
    () => upcoming.data?.items.find((i) => i.appointment_id === appointmentId) ?? null,
    [upcoming.data, appointmentId],
  );
  const cancel = useCancelAppointment();
  const [confirm, setConfirm] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  if (confirm && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  if (!confirm && dialogRef.current?.open) dialogRef.current.close();

  return (
    <>
      <DemoBanner />
      <PageHeader title={t('detailsTitle')} actions={<DemoDataBadge />} />
      <p className="mx-sm" style={{ marginBlockEnd: 16 }}>
        <LinkButton variant="ghost" size="sm" href="visits">
          {t('backToVisits')}
        </LinkButton>
      </p>
      <QueryState query={detail} label={t('loadingDetails')}>
        {(appt) => {
          const telehealth = Boolean(appt.telehealth_visit_id || listItem?.channel === 'telehealth');
          return (
            <div className="mx-card" style={{ display: 'grid', gap: 16 }}>
              <Badge tone="info">{formatAppointmentWhen(appt.start, loc)}</Badge>
              {listItem ? (
                <>
                  <b>{listItem.clinician.display_name}</b>
                  <span className="mx-sm mx-muted">{listItem.clinician.specialty}</span>
                </>
              ) : null}
              <section aria-labelledby="bring-heading">
                <h2 id="bring-heading" className="mx-h3">
                  {t('whatToBring')}
                </h2>
                <p className="mx-sm mx-muted" style={{ margin: 0 }}>
                  {telehealth ? t('whatToBringTelehealth') : t('whatToBringClinic')}
                </p>
              </section>
              {telehealth ? (
                <section aria-labelledby="join-heading">
                  <h2 id="join-heading" className="mx-h3">
                    {t('howToJoin')}
                  </h2>
                  <p className="mx-sm mx-muted" style={{ margin: 0 }}>
                    {t('howToJoinBody')}
                  </p>
                  {listItem?.can_join && appt.telehealth_visit_id ? (
                    <LinkButton variant="primary" size="sm" icon="video" href={`visits/${appointmentId}/join`} style={{ marginTop: 12 }}>
                      {t('join')}
                    </LinkButton>
                  ) : null}
                </section>
              ) : null}
              {listItem?.can_cancel ? (
                <Button variant="danger" onClick={() => setConfirm(true)}>
                  {t('cancel')}
                </Button>
              ) : null}
            </div>
          );
        }}
      </QueryState>
      <dialog ref={dialogRef} className="mx-card" onClose={() => setConfirm(false)} style={{ maxWidth: 420, border: 'none', padding: 20 }}>
        <form method="dialog" style={{ display: 'grid', gap: 12 }}>
          <h2 className="mx-h3">{t('cancelTitle')}</h2>
          <p className="mx-sm mx-muted">{t('cancelBody')}</p>
          <span className="mx-row" style={{ gap: 8 }}>
            <Button type="submit" variant="ghost">
              {t('cancelKeep')}
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={cancel.isPending}
              onClick={() => void cancel.mutateAsync(appointmentId).then(() => setConfirm(false))}
            >
              {t('cancelConfirm')}
            </Button>
          </span>
        </form>
      </dialog>
    </>
  );
}