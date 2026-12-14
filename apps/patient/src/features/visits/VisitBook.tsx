import { DemoBanner, QueryState, useApp } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, LinkButton, PageHeader } from '@medx/ui';
import { useState } from 'react';
import { DemoDataBadge } from './DemoDataBadge';
import { formatAppointmentWhen } from './format';
import { useBookAppointment, useJoinWaitlist, useSearchSlots } from './queries';
import { NS } from './strings';

function BookedNotice({ title, body }: { title: string; body: string }) {
  const { t } = useTranslation(NS);
  return (
    <div className="mx-card" role="status" style={{ marginTop: 16, display: 'grid', gap: 8 }}>
      <h2 className="mx-h3">{title}</h2>
      <p className="mx-sm mx-muted" style={{ margin: 0 }}>
        {body}
      </p>
      <LinkButton href="visits" variant="primary" size="sm">
        {t('backToVisits')}
      </LinkButton>
    </div>
  );
}

export function VisitBook() {
  const { t } = useTranslation(NS);
  const { locale } = useApp();
  const loc = locale === 'ar' ? 'ar' : 'en';
  const slots = useSearchSlots(true);
  const book = useBookAppointment();
  const waitlist = useJoinWaitlist();
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState<'book' | 'waitlist' | null>(null);

  const showWaitlistOnly = slots.isSuccess && (slots.data?.length ?? 0) === 0 && !done;

  return (
    <>
      <DemoBanner />
      <PageHeader
        title={t('bookTitle')}
        actions={
          <span className="mx-row" style={{ gap: 8 }}>
            <DemoDataBadge />
            <LinkButton variant="ghost" size="sm" href="visits">
              {t('backToVisits')}
            </LinkButton>
          </span>
        }
      />
      <p className="mx-sm mx-muted">{t('bookIntro')}</p>
      {done === 'book' ? <BookedNotice title={t('bookConfirmTitle')} body={t('bookConfirmBody')} /> : null}
      {done === 'waitlist' ? <BookedNotice title={t('waitlistConfirmTitle')} body={t('waitlistConfirmBody')} /> : null}
      {!done && !showWaitlistOnly ? (
        <QueryState query={slots} label={t('loadingSlots')}>
          {(list) => (
            <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
              {list.length === 0 ? <p className="mx-sm mx-muted">{t('bookNoSlots')}</p> : null}
              {list.map((slot) => (
                <label key={slot.slot_id} className="mx-card mx-card--dense" style={{ display: 'grid', gap: 8, cursor: 'pointer', minHeight: 44 }}>
                  <span className="mx-row" style={{ gap: 8, alignItems: 'center' }}>
                    <input
                      type="radio"
                      name="slot"
                      value={slot.slot_id}
                      checked={picked === slot.slot_id}
                      onChange={() => setPicked(slot.slot_id)}
                      style={{ width: 22, height: 22 }}
                      aria-label={formatAppointmentWhen(slot.start, loc)}
                    />
                    <Badge tone="brand">{formatAppointmentWhen(slot.start, loc)}</Badge>
                  </span>
                </label>
              ))}
              {list.length > 0 ? (
                <Button
                  variant="primary"
                  icon="calendar"
                  disabled={!picked || book.isPending}
                  onClick={() => picked && void book.mutateAsync(picked).then(() => setDone('book'))}
                >
                  {t('bookSubmit')}
                </Button>
              ) : (
                <Button variant="primary" disabled={waitlist.isPending} onClick={() => void waitlist.mutateAsync().then(() => setDone('waitlist'))}>
                  {t('bookWaitlist')}
                </Button>
              )}
            </div>
          )}
        </QueryState>
      ) : null}
      {showWaitlistOnly ? (
        <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
          <p className="mx-sm mx-muted">{t('bookNoSlots')}</p>
          <Button variant="primary" disabled={waitlist.isPending} onClick={() => void waitlist.mutateAsync().then(() => setDone('waitlist'))}>
            {t('bookWaitlist')}
          </Button>
        </div>
      ) : null}
    </>
  );
}