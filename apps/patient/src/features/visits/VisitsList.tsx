import { DemoBanner, QueryState, useApp } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, LinkButton, PageHeader, Tabs } from '@medx/ui';
import { useMemo, useRef, useState } from 'react';
import { sortAppointments } from './appointmentLogic';
import { DemoDataBadge } from './DemoDataBadge';
import { channelKey, formatAppointmentWhen, statusKey } from './format';
import type { MeAppointment } from './guards';
import { useCancelAppointment, useMeAppointments } from './queries';
import { NS } from './strings';

function CancelDialog({
  open,
  appt,
  onClose,
  onConfirm,
  busy,
}: {
  open: boolean;
  appt: MeAppointment | null;
  onClose: () => void;
  onConfirm: () => void;
  busy: boolean;
}) {
  const { t } = useTranslation(NS);
  const { locale } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  if (open && ref.current && !ref.current.open) ref.current.showModal();
  if (!open && ref.current?.open) ref.current.close();
  const loc = locale === 'ar' ? 'ar' : 'en';
  return (
    <dialog ref={ref} className="mx-card" onClose={onClose} style={{ maxWidth: 420, border: 'none', padding: 20 }}>
      <form method="dialog" style={{ display: 'grid', gap: 12 }}>
        <h2 className="mx-h3">{t('cancelTitle')}</h2>
        <p className="mx-sm mx-muted" style={{ margin: 0 }}>
          {t('cancelBody')}
        </p>
        {appt ? (
          <p className="mx-sm">
            <b>{appt.clinician.display_name}</b>
            <br />
            <span className="mx-muted">{formatAppointmentWhen(appt.start, loc)}</span>
          </p>
        ) : null}
        <span className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <Button type="submit" variant="ghost">
            {t('cancelKeep')}
          </Button>
          <Button type="button" variant="danger" disabled={busy} onClick={onConfirm}>
            {t('cancelConfirm')}
          </Button>
        </span>
      </form>
    </dialog>
  );
}

function AppointmentRow({ appt }: { appt: MeAppointment }) {
  const { t } = useTranslation(NS);
  const { locale } = useApp();
  const cancel = useCancelAppointment();
  const [confirm, setConfirm] = useState(false);
  const loc = locale === 'ar' ? 'ar' : 'en';
  return (
    <li className="mx-card mx-card--dense" style={{ listStyle: 'none', display: 'grid', gap: 8 }}>
      <span className="mx-sm mx-muted">{formatAppointmentWhen(appt.start, loc)}</span>
      <b>{appt.clinician.display_name}</b>
      <span className="mx-sm mx-muted">{appt.clinician.specialty}</span>
      <span className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <Badge tone="neutral">{t(channelKey(appt.channel))}</Badge>
        <Badge tone="info">{t(statusKey(appt.status))}</Badge>
        {appt.location ? <span className="mx-sm">{appt.location}</span> : null}
      </span>
      <span className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
        {appt.can_join && appt.visit_id ? (
          <LinkButton variant="primary" size="sm" icon="video" href={`visits/${appt.appointment_id}/join`}>
            {t('join')}
          </LinkButton>
        ) : null}
        {appt.can_cancel ? (
          <Button variant="ghost" size="sm" disabled={cancel.isPending} onClick={() => setConfirm(true)}>
            {t('cancel')}
          </Button>
        ) : null}
        <LinkButton variant="ghost" size="sm" href={`visits/${appt.appointment_id}`}>
          {t('details')}
        </LinkButton>
      </span>
      <CancelDialog
        open={confirm}
        appt={appt}
        busy={cancel.isPending}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          void cancel.mutateAsync(appt.appointment_id).then(() => setConfirm(false));
        }}
      />
    </li>
  );
}

export function VisitsList() {
  const { t } = useTranslation(NS);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const when = tab === 'past' ? 'past' : 'upcoming';
  const query = useMeAppointments(when);
  const sorted = useMemo(
    () => (query.data ? sortAppointments(query.data.items, when === 'upcoming' ? 'asc' : 'desc') : []),
    [query.data, when],
  );

  return (
    <>
      <DemoBanner />
      <PageHeader
        title={t('title')}
        actions={
          <span className="mx-row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <DemoDataBadge />
            <LinkButton variant="primary" size="sm" icon="calendar" href="visits/book">
              {t('bookLink')}
            </LinkButton>
          </span>
        }
      />
      <Tabs
        label={t('tabsLabel')}
        items={[
          { id: 'upcoming', label: t('tabUpcoming') },
          { id: 'past', label: t('tabPast') },
        ]}
        selected={tab}
        onSelect={(id) => setTab(id as 'upcoming' | 'past')}
      />
      <QueryState
        query={query}
        label={t('loadingAppointments')}
        isEmpty={(d) => d.items.length === 0}
        empty={tab === 'upcoming' ? t('emptyUpcoming') : t('emptyPast')}
      >
        {() => (
          <ul style={{ display: 'grid', gap: 12, padding: 0, margin: '16px 0 0' }}>
            {sorted.map((appt) => (
              <AppointmentRow key={appt.appointment_id} appt={appt} />
            ))}
          </ul>
        )}
      </QueryState>
    </>
  );
}