import './strings';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@medx/i18n';
import { Badge, Button } from '@medx/ui';
import { NS } from './strings';

/**
 * Join token from POST /api/medx/workflow/telehealth/visits/{visit_id}/join-token.
 * `media_url` and `provider` are added by S3M-Core MX-54; without them the room runs in simulated mode.
 */
export interface JoinToken {
  token: string;
  room_name: string;
  expires_at: number;
  ttl_seconds: number;
  media_url?: string | null;
  provider?: string | null;
}

/** Simulated unless the server says LiveKit and gives a secure (wss) media URL. */
export function isLiveMedia(t: Pick<JoinToken, 'provider' | 'media_url'>): boolean {
  return t.provider === 'livekit' && typeof t.media_url === 'string' && t.media_url.startsWith('wss://');
}

type DeviceState = 'idle' | 'asking' | 'ready' | 'blocked' | 'unavailable';

/** Camera and microphone check before joining. Calls onReady once both work. */
export function DeviceCheck({ onReady }: { onReady?: () => void }) {
  const { t } = useTranslation(NS);
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<DeviceState>('idle');
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => streamRef.current?.getTracks().forEach((tr) => tr.stop()), []);

  const ask = async () => {
    setState('asking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (video.current) video.current.srcObject = stream;
      setState('ready');
      onReady?.();
    } catch (e) {
      const name = (e as { name?: string }).name;
      setState(name === 'NotFoundError' || name === 'OverconstrainedError' ? 'unavailable' : 'blocked');
    }
  };

  return (
    <section className="mx-card mx-card--dense" aria-label={t('checkTitle')} style={{ display: 'grid', gap: 12 }}>
      <h2 className="mx-h3">{t('checkTitle')}</h2>
      <video ref={video} autoPlay playsInline muted aria-label={t('preview')} style={{ width: '100%', maxWidth: 420, aspectRatio: '4 / 3', borderRadius: 16, background: 'var(--surface-sunken)' }} />
      <div aria-live="polite">
        {state === 'ready' ? <Badge tone="normal" icon="check">{t('ready')}</Badge> : null}
        {state === 'blocked' ? <Badge tone="warning">{t('blocked')}</Badge> : null}
        {state === 'unavailable' ? <Badge tone="warning">{t('unavailable')}</Badge> : null}
      </div>
      {state !== 'ready' ? (
        <Button icon="video" onClick={() => void ask()} disabled={state === 'asking'}>
          {t('allow')}
        </Button>
      ) : null}
    </section>
  );
}

type CallState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected' | 'failed' | 'simulated';

/**
 * A two-party video room. With a LiveKit token it connects (livekit-client, loaded on demand);
 * otherwise it shows the local camera only and says plainly that no call is connected.
 */
export function VideoRoom({ token, onLeave, displayName }: { token: JoinToken; onLeave?: () => void; displayName?: string }) {
  const { t } = useTranslation(NS);
  const live = isLiveMedia(token);
  const [state, setState] = useState<CallState>(live ? 'connecting' : 'simulated');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [remoteCount, setRemoteCount] = useState(0);
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<import('livekit-client').Room | null>(null);
  const simStream = useRef<MediaStream | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!live) {
      navigator.mediaDevices
        ?.getUserMedia({ video: true, audio: false })
        .then((s) => {
          if (cancelled) return s.getTracks().forEach((tr) => tr.stop());
          simStream.current = s;
          if (localRef.current) localRef.current.srcObject = s;
        })
        .catch(() => undefined);
      return () => {
        cancelled = true;
        simStream.current?.getTracks().forEach((tr) => tr.stop());
      };
    }
    (async () => {
      try {
        const lk = await import('livekit-client');
        const room = new lk.Room({ adaptiveStream: true, dynacast: true });
        roomRef.current = room;
        const syncRemote = () => setRemoteCount(room.remoteParticipants.size);
        room
          .on(lk.RoomEvent.Reconnecting, () => setState('reconnecting'))
          .on(lk.RoomEvent.Reconnected, () => setState('connected'))
          .on(lk.RoomEvent.Disconnected, () => setState('disconnected'))
          .on(lk.RoomEvent.ParticipantConnected, syncRemote)
          .on(lk.RoomEvent.ParticipantDisconnected, syncRemote)
          .on(lk.RoomEvent.TrackSubscribed, (track) => {
            const el = track.attach();
            el.setAttribute('playsinline', '');
            if (track.kind === 'video') Object.assign(el.style, { width: '100%', borderRadius: '16px' });
            remoteRef.current?.appendChild(el);
          })
          .on(lk.RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()));
        await room.connect(token.media_url as string, token.token);
        if (cancelled) return void room.disconnect();
        await room.localParticipant.enableCameraAndMicrophone();
        const cam = room.localParticipant.getTrackPublication(lk.Track.Source.Camera)?.videoTrack;
        if (cam && localRef.current) cam.attach(localRef.current);
        syncRemote();
        setState('connected');
      } catch {
        if (!cancelled) setState('failed');
      }
    })();
    return () => {
      cancelled = true;
      void roomRef.current?.disconnect();
    };
  }, [live, token.media_url, token.token]);

  const toggleMic = async () => {
    const next = !micOn;
    setMicOn(next);
    await roomRef.current?.localParticipant.setMicrophoneEnabled(next);
  };
  const toggleCam = async () => {
    const next = !camOn;
    setCamOn(next);
    if (roomRef.current) await roomRef.current.localParticipant.setCameraEnabled(next);
    else simStream.current?.getVideoTracks().forEach((tr) => (tr.enabled = next));
  };
  const leave = () => {
    void roomRef.current?.disconnect();
    simStream.current?.getTracks().forEach((tr) => tr.stop());
    setState('disconnected');
    onLeave?.();
  };

  const status =
    state === 'simulated' ? <Badge tone="info">{t('simulated')}</Badge>
    : state === 'connected' ? <Badge tone="normal">{t('connected')}</Badge>
    : state === 'failed' ? <Badge tone="critical">{t('failed')}</Badge>
    : <Badge>{t(state)}</Badge>;

  return (
    <section className="mx-card" aria-label={token.room_name} style={{ display: 'grid', gap: 12 }}>
      <div aria-live="polite">{status}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
        <div ref={remoteRef} aria-label={t('waiting')} style={{ minHeight: 220, borderRadius: 16, background: 'var(--surface-sunken)', display: 'grid', placeItems: 'center' }}>
          {remoteCount === 0 ? <span className="mx-sm mx-muted">{t('waiting')}</span> : null}
        </div>
        <figure style={{ margin: 0 }}>
          <video ref={localRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: 16, background: 'var(--surface-sunken)', aspectRatio: '4 / 3' }} />
          <figcaption className="mx-caption mx-muted">{displayName ?? t('you')}</figcaption>
        </figure>
      </div>
      <div className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <Button onClick={() => void toggleMic()} aria-pressed={!micOn} disabled={!live || state !== 'connected'}>
          {micOn ? t('mute') : t('unmute')}
        </Button>
        <Button onClick={() => void toggleCam()} aria-pressed={!camOn}>
          {camOn ? t('cameraOff') : t('cameraOn')}
        </Button>
        <Button variant="danger" onClick={leave} disabled={state === 'disconnected'}>
          {t('leave')}
        </Button>
      </div>
    </section>
  );
}
