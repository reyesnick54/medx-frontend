import { DemoBanner, QueryState } from '@medx/app-kit';
import { DeviceCheck, VideoRoom, type JoinToken } from '@medx/video';
import { useTranslation } from '@medx/i18n';
import { Button, LinkButton, PageHeader } from '@medx/ui';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { DemoDataBadge } from './DemoDataBadge';
import { useGrantTelehealthConsent, useJoinToken, useMeAppointments, useSavePrevisit } from './queries';
import { NS } from './strings';

type Step = 'previsit' | 'consent' | 'devices' | 'room';

const PREVISIT_KEYS = ['chief_concern', 'symptoms', 'meds_today'] as const;

export function VisitJoin() {
  const { appointmentId = '' } = useParams();
  const { t } = useTranslation(NS);
  const upcoming = useMeAppointments('upcoming');
  const appt = useMemo(() => upcoming.data?.items.find((i) => i.appointment_id === appointmentId) ?? null, [upcoming.data, appointmentId]);
  const visitId = appt?.visit_id ?? '';
  const previsit = useSavePrevisit(visitId);
  const consent = useGrantTelehealthConsent();
  const tokenMut = useJoinToken(visitId);
  const [step, setStep] = useState<Step>('previsit');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [consented, setConsented] = useState(false);
  const [devicesReady, setDevicesReady] = useState(false);
  const [roomToken, setRoomToken] = useState<JoinToken | null>(null);

  const questionLabels: Record<(typeof PREVISIT_KEYS)[number], string> = {
    chief_concern: t('qConcern'),
    symptoms: t('qSymptoms'),
    meds_today: t('qMeds'),
  };

  return (
    <>
      <DemoBanner />
      <PageHeader
        title={t('joinTitle')}
        actions={
          <span className="mx-row" style={{ gap: 8 }}>
            <DemoDataBadge />
            <LinkButton variant="ghost" size="sm" href={`visits/${appointmentId}`}>
              {t('backToVisits')}
            </LinkButton>
          </span>
        }
      />
      <QueryState query={upcoming} label={t('loadingAppointments')}>
        {() => {
          if (!appt?.visit_id) {
            return <p className="mx-card mx-sm mx-muted">{t('emptyUpcoming')}</p>;
          }
          return (
            <JoinSteps
              step={step}
              questionLabels={questionLabels}
              answers={answers}
              setAnswers={setAnswers}
              consented={consented}
              setConsented={setConsented}
              devicesReady={devicesReady}
              setDevicesReady={setDevicesReady}
              roomToken={roomToken}
              onPrevisit={() =>
                void previsit.mutateAsync(answers).then(() => setStep('consent'))
              }
              onConsent={() =>
                void consent.mutateAsync().then(() => setStep('devices'))
              }
              onDevices={() => {
                if (devicesReady) setStep('room');
              }}
              onEnterRoom={() =>
                void tokenMut.mutateAsync().then((tok) => {
                  setRoomToken({
                    token: tok.token,
                    room_name: tok.room_name,
                    expires_at: tok.expires_at,
                    ttl_seconds: tok.ttl_seconds,
                    media_url: tok.media_url,
                    provider: tok.provider,
                  });
                })
              }
              previsitBusy={previsit.isPending}
              consentBusy={consent.isPending}
              tokenBusy={tokenMut.isPending}
              t={t}
            />
          );
        }}
      </QueryState>
    </>
  );
}

function JoinSteps(props: {
  step: Step;
  questionLabels: Record<string, string>;
  answers: Record<string, string>;
  setAnswers: (v: Record<string, string>) => void;
  consented: boolean;
  setConsented: (v: boolean) => void;
  devicesReady: boolean;
  setDevicesReady: (v: boolean) => void;
  roomToken: JoinToken | null;
  onPrevisit: () => void;
  onConsent: () => void;
  onDevices: () => void;
  onEnterRoom: () => void;
  previsitBusy: boolean;
  consentBusy: boolean;
  tokenBusy: boolean;
  t: (k: string) => string;
}) {
  const {
    step,
    questionLabels,
    answers,
    setAnswers,
    consented,
    setConsented,
    devicesReady,
    setDevicesReady,
    roomToken,
    onPrevisit,
    onConsent,
    onDevices,
    onEnterRoom,
    previsitBusy,
    consentBusy,
    tokenBusy,
    t,
  } = props;

  if (step === 'previsit') {
    return (
      <section className="mx-card" aria-labelledby="previsit-h" style={{ display: 'grid', gap: 12 }}>
        <h2 id="previsit-h" className="mx-h3">
          {t('stepPrevisit')}
        </h2>
        <p className="mx-sm mx-muted">{t('previsitIntro')}</p>
        {PREVISIT_KEYS.map((key) => (
          <label key={key} className="mx-field" htmlFor={`previsit-${key}`} style={{ display: 'grid', gap: 6 }}>
            <span className="mx-sm">{questionLabels[key]}</span>
            <textarea
              id={`previsit-${key}`}
              className="mx-input"
              rows={3}
              value={answers[key] ?? ''}
              onChange={(e) => setAnswers({ ...answers, [key]: e.target.value })}
              style={{ minHeight: 44 }}
            />
          </label>
        ))}
        <Button variant="primary" disabled={previsitBusy} onClick={onPrevisit}>
          {t('continue')}
        </Button>
      </section>
    );
  }

  if (step === 'consent') {
    return (
      <section className="mx-card" aria-labelledby="consent-h" style={{ display: 'grid', gap: 12 }}>
        <h2 id="consent-h" className="mx-h3">
          {t('stepConsent')}
        </h2>
        <p className="mx-sm" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
          {t('consentFull')}
        </p>
        <label className="mx-row" style={{ gap: 8, alignItems: 'flex-start', minHeight: 44 }}>
          <input type="checkbox" checked={consented} onChange={(e) => setConsented(e.target.checked)} style={{ width: 22, height: 22, marginTop: 4 }} />
          <span>{t('consentAgree')}</span>
        </label>
        <Button variant="primary" disabled={!consented || consentBusy} onClick={onConsent}>
          {t('continue')}
        </Button>
      </section>
    );
  }

  if (step === 'devices') {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <DeviceCheck onReady={() => setDevicesReady(true)} />
        <Button variant="primary" disabled={!devicesReady} onClick={onDevices}>
          {t('continue')}
        </Button>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <h2 className="mx-h3">{t('stepRoom')}</h2>
      {!roomToken ? (
        <Button variant="primary" icon="video" disabled={tokenBusy} onClick={onEnterRoom}>
          {t('enterRoom')}
        </Button>
      ) : (
        <VideoRoom token={roomToken} onLeave={() => undefined} />
      )}
    </div>
  );
}