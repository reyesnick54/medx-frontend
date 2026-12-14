import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { DemoBanner, HeaderControls, QueryState, useApp, useSession } from '@medx/app-kit';
import { ApprovalActions, BasisPanel, DraftBanner } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, LinkButton, PageHeader, Tabs } from '@medx/ui';
import { DeviceCheck, VideoRoom } from '@medx/video';
import { messageFromApiError } from './apiDetail';
import { silentWavBlob } from './format';
import {
  briefBasis,
  noteBasis,
  type SoapSection,
  type VisitNote,
} from './guards';
import {
  useAmbientNote,
  useAmbientTranscribe,
  useAvsRelease,
  useAvsSignOff,
  useComplianceCheck,
  useCompleteVisit,
  useJoinToken,
  useNoteEdit,
  useNoteSignOff,
  useStartRecording,
  useTelehealthVisit,
  useVisitBrief,
} from './queries';
import {
  canCompleteTelehealthVisit,
  canReleaseAfterVisitSummary,
  canSignAfterVisitSummary,
  canStartAmbientRecording,
} from './stepGating';
import { NS } from './strings';

type Phase = 'before' | 'during' | 'after';

function sectionTitle(section: SoapSection['section'], tw: (k: string) => string): string {
  const map: Record<SoapSection['section'], string> = {
    subjective: tw('sectionSubjective'),
    objective: tw('sectionObjective'),
    assessment: tw('sectionAssessment'),
    plan: tw('sectionPlan'),
  };
  return map[section];
}

function sectionText(note: VisitNote, section: SoapSection['section']): string {
  const edited = note.clinician_edits[section];
  if (edited) return edited;
  const block = note.sections.find((s) => s.section === section);
  return block?.statements.map((s) => s.text).join('\n') ?? '';
}

export function TelehealthRoom() {
  const { visitId } = useParams<{ visitId: string }>();
  const { i18n } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const { demo } = useApp();
  const session = useSession();
  const clinicianId = session.data?.user.id;
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const patientPreviewLocale = 'ar';

  const [phase, setPhase] = useState<Phase>('before');
  const [deviceReady, setDeviceReady] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editedSections, setEditedSections] = useState<Partial<Record<SoapSection['section'], string>>>({});
  const [trackedEdits, setTrackedEdits] = useState<Record<string, string>>({});
  const [avsSigned, setAvsSigned] = useState(false);
  const [avsReleased, setAvsReleased] = useState(false);
  const [avsPreview, setAvsPreview] = useState<string | null>(null);
  const [visitCompleted, setVisitCompleted] = useState(false);

  const visitQuery = useTelehealthVisit(visitId);
  const briefQuery = useVisitBrief(visitId);
  const evaluationDate = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const complianceQuery = useComplianceCheck(visitQuery.data, evaluationDate);
  const joinQuery = useJoinToken(visitId, inCall);
  const noteQuery = useAmbientNote(visitId, phase === 'after');
  const transcribe = useAmbientTranscribe();
  const noteEdit = useNoteEdit();
  const noteSignOff = useNoteSignOff();
  const startRecording = useStartRecording();
  const avsSignOff = useAvsSignOff();
  const avsRelease = useAvsRelease();
  const completeVisit = useCompleteVisit();

  useEffect(() => {
    setActionError(null);
  }, [phase]);

  const run = async (fn: () => Promise<unknown>) => {
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError(messageFromApiError(e, tw('actionError')));
    }
  };

  return (
    <>
      <HeaderControls />
      {demo ? <DemoBanner /> : null}
      <PageHeader
        title={tw('pageTitle')}
        overline={visitId ?? ''}
        actions={
          <LinkButton href="/telehealth" size="sm">
            {tw('backToList')}
          </LinkButton>
        }
      />
      <Tabs
        label={tw('pageTitle')}
        selected={phase}
        onSelect={(id) => setPhase(id as Phase)}
        items={[
          { id: 'before', label: tw('phaseBefore') },
          { id: 'during', label: tw('phaseDuring') },
          { id: 'after', label: tw('phaseAfter') },
        ]}
      />
      {actionError ? (
        <div className="mx-card mx-card--dense" role="alert">
          <Badge tone="critical">{actionError}</Badge>
        </div>
      ) : null}
      <QueryState query={visitQuery} label={tw('visitDetails')}>
        {(visit) => {
          const recordingConsent = visit.consents.recording_treatment;
          const mayRecord = canStartAmbientRecording(recordingConsent);

          if (phase === 'before') {
            return (
              <div style={{ display: 'grid', gap: 16 }}>
                <Card dense title={tw('visitDetails')}>
                  <p className="mx-sm" style={{ marginBlockStart: 0 }}>
                    <strong>{tw('patientRef')}:</strong> {visit.patient_id}
                  </p>
                  <p className="mx-sm">
                    <strong>{tw('visitType')}:</strong> {visit.visit_type}
                  </p>
                  <p className="mx-sm">
                    <strong>{tw('scheduled')}:</strong>{' '}
                    {visit.scheduled_at
                      ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(visit.scheduled_at))
                      : '—'}
                  </p>
                </Card>
                <QueryState query={briefQuery} label={tw('preVisitBrief')}>
                  {(brief) => (
                    <Card dense title={tw('preVisitBrief')}>
                      <DraftBanner />
                      <p className="mx-sm" style={{ whiteSpace: 'pre-wrap', marginBlockStart: 8 }}>
                        {brief.summary}
                      </p>
                      <BasisPanel title={tw('basisBrief')} basis={briefBasis(brief, visit)} defaultOpen />
                    </Card>
                  )}
                </QueryState>
                <QueryState query={complianceQuery} label={tw('complianceTitle')}>
                  {(compliance) => (
                    <Card dense title={tw('complianceTitle')}>
                      <ul className="mx-list">
                        {compliance.results.map((r) => (
                          <li key={r.rule_id}>
                            <Badge tone={r.outcome === 'ok' ? 'normal' : 'warning'}>
                              {r.outcome === 'ok' ? tw('compliancePass') : tw('complianceAttention')}
                            </Badge>{' '}
                            <span className="mx-sm">{r.message}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  )}
                </QueryState>
                <DeviceCheck onReady={() => setDeviceReady(true)} />
                <label className="mx-row mx-sm" style={{ gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={deviceReady}
                    onChange={(e) => setDeviceReady(e.target.checked)}
                  />
                  {tw('deviceManualConfirm')}
                </label>
                <div>
                  <Button
                    variant="primary"
                    icon="video"
                    disabled={!deviceReady}
                    title={!deviceReady ? tw('joinBlocked') : undefined}
                    onClick={() => {
                      setInCall(true);
                      setPhase('during');
                    }}
                  >
                    {tw('joinVisit')}
                  </Button>
                </div>
              </div>
            );
          }

          if (phase === 'during') {
            return (
              <div style={{ display: 'grid', gap: 16 }}>
                <QueryState query={joinQuery} label={tw('videoSection')}>
                  {({ token, demoContract }) => (
                    <>
                      {demoContract ? <Badge tone="info">{tw('demoBadge')}</Badge> : null}
                      <VideoRoom token={token} displayName={session.data?.user.display_name} />
                    </>
                  )}
                </QueryState>
                <Card dense title={tw('recordingTitle')}>
                  <p className="mx-sm mx-muted" style={{ marginBlockStart: 0 }}>
                    {visit.recording_enabled ? tw('recordingActive') : mayRecord ? null : tw('recordingBlocked')}
                  </p>
                  <Button
                    icon="activity"
                    disabled={!mayRecord || startRecording.isPending || visit.recording_enabled}
                    onClick={() =>
                      void run(() =>
                        startRecording.mutateAsync({
                          visitId: visit.visit_id,
                          tenantId: visit.tenant_id,
                          patientId: visit.patient_id,
                        }),
                      )
                    }
                  >
                    {tw('startRecording')}
                  </Button>
                </Card>
                <Button
                  onClick={() => {
                    setInCall(false);
                    setPhase('after');
                  }}
                >
                  {tw('phaseAfter')}
                </Button>
              </div>
            );
          }

          return (
            <div style={{ display: 'grid', gap: 16 }}>
              <Card dense title={tw('draftNote')}>
                {noteQuery.data === null && !noteQuery.isPending ? (
                  <Button
                    onClick={() =>
                      void run(async () => {
                        await transcribe.mutateAsync({
                          visitId: visit.visit_id,
                          tenantId: visit.tenant_id,
                          patientId: visit.patient_id,
                          audio: silentWavBlob(),
                        });
                        await noteQuery.refetch();
                      })
                    }
                    disabled={transcribe.isPending}
                  >
                    {tw('generateNote')}
                  </Button>
                ) : null}
                <QueryState
                  query={noteQuery}
                  label={tw('draftNote')}
                  isEmpty={(note) => note === null}
                  empty={null}
                >
                  {(note) =>
                    note ? (
                    <>
                      <DraftBanner />
                      {note.sections.map((section) => (
                        <div key={section.section} style={{ marginBlockEnd: 12 }}>
                          <h3 className="mx-h4">{sectionTitle(section.section, tw)}</h3>
                          <textarea
                            rows={3}
                            aria-label={sectionTitle(section.section, tw)}
                            style={{
                              width: '100%',
                              borderRadius: 12,
                              border: '1px solid var(--line-strong)',
                              padding: 12,
                              font: 'inherit',
                              background: 'var(--surface-solid)',
                            }}
                            value={editedSections[section.section] ?? sectionText(note, section.section)}
                            onChange={(e) => {
                              const value = e.target.value;
                              setEditedSections((prev) => ({ ...prev, [section.section]: value }));
                              setTrackedEdits((prev) => ({ ...prev, [section.section]: value }));
                            }}
                          />
                        </div>
                      ))}
                      <BasisPanel title={tw('basisNote')} basis={noteBasis(note, visit)} />
                      <div className="mx-row" style={{ gap: 8, flexWrap: 'wrap', marginBlockEnd: 12 }}>
                        <Button
                          size="sm"
                          disabled={!Object.keys(trackedEdits).length || noteEdit.isPending}
                          onClick={() =>
                            void run(() => noteEdit.mutateAsync({ visitId: visit.visit_id, edits: trackedEdits }))
                          }
                        >
                          {tw('saveEdits')}
                        </Button>
                      </div>
                      {note.clinician_signed_off ? (
                        <Badge tone="normal" icon="check">
                          {tw('signedNote')}
                        </Badge>
                      ) : (
                        <ApprovalActions
                          approveLabel={tw('signNote')}
                          attestation={tw('attestationNote')}
                          busy={noteSignOff.isPending}
                          onApprove={() => {
                            if (!clinicianId) {
                              setActionError(tw('actionError'));
                              return;
                            }
                            void run(() => noteSignOff.mutateAsync({ visitId: visit.visit_id, clinicianId }));
                          }}
                        />
                      )}
                    </>
                    ) : null
                  }
                </QueryState>
              </Card>

              <Card dense title={tw('afterVisitSummary')}>
                <DraftBanner />
                {avsPreview ? (
                  <Card dense title={tw('previewPatientLocale')}>
                    <pre className="mx-sm mx-code" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
                      {avsPreview}
                    </pre>
                  </Card>
                ) : null}
                {!avsSigned ? (
                  noteQuery.data?.clinician_signed_off ? (
                    <ApprovalActions
                      approveLabel={tw('signAvs')}
                      attestation={tw('attestationAvs')}
                      busy={avsSignOff.isPending}
                      onApprove={() => {
                        if (!clinicianId) {
                          setActionError(tw('actionError'));
                          return;
                        }
                        void run(async () => {
                          const signed = await avsSignOff.mutateAsync({
                            visitId: visit.visit_id,
                            clinicianId,
                            locale: 'en',
                          });
                          setAvsSigned(true);
                          setAvsPreview(null);
                          setAvsReleased(!!signed.released_at);
                        });
                      }}
                    />
                  ) : (
                    <p className="mx-sm mx-muted">{tw('completeBlocked')}</p>
                  )
                ) : (
                  <Badge tone="normal" icon="check">
                    {tw('signAvs')}
                  </Badge>
                )}
                <div className="mx-row" style={{ gap: 8, flexWrap: 'wrap', marginBlockStart: 12 }}>
                  <Button
                    size="sm"
                    disabled={!avsSigned}
                    onClick={() => {
                      if (!canReleaseAfterVisitSummary(avsSigned, avsReleased)) return;
                      setAvsPreview('بعد زيارتك عن بُعد\nمعاينة تجريبية بلغة المريض قبل الإصدار.');
                    }}
                  >
                    {tw('previewPatientLocale')}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!canReleaseAfterVisitSummary(avsSigned, avsReleased) || avsRelease.isPending}
                    title={!avsSigned ? tw('releaseBlocked') : undefined}
                    onClick={() =>
                      void run(async () => {
                        await avsRelease.mutateAsync({ visitId: visit.visit_id, locale: patientPreviewLocale });
                        setAvsReleased(true);
                      })
                    }
                  >
                    {tw('releaseAvs')}
                  </Button>
                </div>
                {avsReleased ? (
                  <Badge tone="normal" icon="check">
                    {tw('releaseDone')}
                  </Badge>
                ) : null}
              </Card>

              <div>
                <Button
                  variant="primary"
                  disabled={
                    !canCompleteTelehealthVisit(!!noteQuery.data?.clinician_signed_off, visitCompleted) ||
                    completeVisit.isPending
                  }
                  title={!noteQuery.data?.clinician_signed_off ? tw('completeBlocked') : undefined}
                  onClick={() =>
                    void run(async () => {
                      await completeVisit.mutateAsync(visit.visit_id);
                      setVisitCompleted(true);
                    })
                  }
                >
                  {tw('completeVisit')}
                </Button>
                {visitCompleted || visit.status === 'completed' ? (
                  <span style={{ marginInlineStart: 8 }}>
                    <Badge tone="normal">{tw('completeDone')}</Badge>
                  </span>
                ) : null}
              </div>
            </div>
          );
        }}
      </QueryState>
    </>
  );
}