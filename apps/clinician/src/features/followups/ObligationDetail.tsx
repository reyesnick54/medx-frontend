import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { HeaderControls, QueryState } from '@medx/app-kit';
import { ApprovalActions, BasisPanel, DraftBanner } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, LinkButton, PageHeader } from '@medx/ui';
import { buildFollowUpActionPayload, newCommandKey } from './actions';
import { dueDateTone, isDueOverdue } from './dueDate';
import { formatDueDate, shortPatientRef } from './format';
import { basisEvidenceFromObligation, closureCandidateFromHistory, isRecord, type ObligationDetail } from './guards';
import {
  useFollowUpAction,
  useObligation,
  useSummaryDraftApprove,
  useSummaryDraftCreate,
  useSummaryDraftPreview,
} from './queries';
import { NS } from './strings';

function statusTone(status: ObligationDetail['status']) {
  if (status === 'pending_transfer') return 'warning';
  if (status === 'closed') return 'neutral';
  return 'normal';
}

function SummaryExportPanel({ detail }: { detail: ObligationDetail }) {
  const { t: tw } = useTranslation(NS);
  const create = useSummaryDraftCreate();
  const approve = useSummaryDraftApprove();
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftVersion, setDraftVersion] = useState<number | null>(null);
  const [meta, setMeta] = useState<{ destination_id: string; case_checkpoint_id: string; case_id: string } | null>(null);
  const [approved, setApproved] = useState(false);
  const previewQuery = useSummaryDraftPreview(draftId ?? undefined, draftVersion ?? undefined);

  const hints = detail.export_hints;

  const startDraft = async () => {
    if (!hints) return;
    const out = await create.mutateAsync({
      case_id: hints.case_id,
      obligation_id: detail.obligation_id,
      destination_id: hints.destination_id,
      checkpoint_id: hints.case_checkpoint_id,
    });
    const draft = isRecord(out) && isRecord(out.draft) ? out.draft : isRecord(out) ? out : null;
    const id = draft && typeof draft.draft_id === 'string' ? draft.draft_id : null;
    const ver = draft && typeof draft.draft_version === 'number' ? draft.draft_version : 1;
    if (!id) return;
    setDraftId(id);
    setDraftVersion(ver);
    setMeta({
      case_id: hints.case_id,
      case_checkpoint_id: hints.case_checkpoint_id,
      destination_id: hints.destination_id,
    });
  };

  const onApprove = async () => {
    if (!draftId || !draftVersion || !meta) return;
    await approve.mutateAsync({
      draftId,
      draft_version: draftVersion,
      destination_id: meta.destination_id,
      case_checkpoint_id: meta.case_checkpoint_id,
      case_id: meta.case_id,
    });
    setApproved(true);
  };

  return (
    <Card dense title={tw('summaryDraftAction')}>
      {!draftId ? (
        <p className="mx-sm" style={{ marginBlockStart: 0 }}>
          <LinkButton
            href="#"
            onClick={(e) => {
              e.preventDefault();
              if (hints) void startDraft();
            }}
            size="sm"
          >
            {tw('summaryDraftAction')}
          </LinkButton>
          {!hints ? <span className="mx-muted"> — export metadata not returned for this obligation</span> : null}
        </p>
      ) : (
        <>
          <DraftBanner />
          <QueryState query={previewQuery}>
            {(preview) => (
              <Card dense title={tw('summaryPreviewTitle')}>
                <pre className="mx-sm mx-code" style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: 12 }}>
                  {JSON.stringify(preview, null, 2)}
                </pre>
              </Card>
            )}
          </QueryState>
          {approved ? (
            <Badge tone="normal" icon="check">
              {tw('summaryApprove')}
            </Badge>
          ) : (
            <ApprovalActions
              approveLabel={tw('summaryApprove')}
              attestation={tw('summaryApproveAttestation')}
              busy={approve.isPending}
              onApprove={() => void onApprove()}
            />
          )}
          <p className="mx-sm mx-muted">
            <button type="button" className="mx-btn mx-btn--sm" disabled title={tw('summarySendDisabled')}>
              {tw('summarySendDisabled')}
            </button>
          </p>
        </>
      )}
    </Card>
  );
}

function ObligationBody({ detail }: { detail: ObligationDetail }) {
  const { i18n } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const navigate = useNavigate();
  const action = useFollowUpAction();
  const [conflict, setConflict] = useState(false);

  const closure = useMemo(() => closureCandidateFromHistory(detail), [detail]);
  const overdue = detail.is_overdue ?? isDueOverdue(detail.due_at);

  const runAcknowledge = async () => {
    setConflict(false);
    const payload = buildFollowUpActionPayload('acknowledge', {
      obligationId: detail.obligation_id,
      expectedRevision: detail.revision,
      commandKey: newCommandKey(),
    });
    const result = await action.mutateAsync(payload);
    if (!result.ok && result.conflict) {
      setConflict(true);
      return;
    }
    if (result.ok) navigate('/follow-ups');
  };

  const runClose = async () => {
    if (!closure) return;
    setConflict(false);
    const payload = buildFollowUpActionPayload('close', {
      obligationId: detail.obligation_id,
      expectedRevision: detail.revision,
      resultId: closure.result_id,
      resultVersion: closure.result_version,
      reviewId: closure.review_id,
      commandKey: newCommandKey(),
    });
    const result = await action.mutateAsync(payload);
    if (!result.ok && result.conflict) {
      setConflict(true);
      return;
    }
    if (result.ok) navigate('/follow-ups');
  };

  const busy = action.isPending;

  return (
    <>
      {conflict ? (
        <div role="alert" className="mx-badge mx-badge--critical">
          {tw('conflictReload')}
        </div>
      ) : null}
      <Card dense title={detail.why_open}>
        <p className="mx-sm" style={{ marginBlockStart: 0 }}>
          <span className="mx-muted">{shortPatientRef(detail.patient_id)}</span>
          <br />
          <span className="mx-num">{formatDueDate(detail.due_at, locale)}</span>
          {overdue ? (
            <>
              {' '}
              <Badge tone={dueDateTone(detail.due_at) === 'critical' ? 'critical' : 'warning'}>{tw('overdueWord')}</Badge>
            </>
          ) : null}
        </p>
        <p className="mx-sm">
          <Badge tone={statusTone(detail.status)}>{detail.status}</Badge>
        </p>
      </Card>
      <BasisPanel
        defaultOpen
        basis={{
          inputs: detail.why_open,
          logic: detail.evidence_required_to_close
            ? `Eligible result kinds: ${detail.evidence_required_to_close.eligible_result_kinds.join(', ') || '—'}`
            : '—',
          regulatory: `Finding ${detail.finding_id} · synthetic follow-up policy`,
          evidence: basisEvidenceFromObligation(detail),
        }}
      />
      {detail.status !== 'closed' ? (
        <Card dense title={tw('closeObligation')}>
          {!detail.acknowledged_at ? (
            <p className="mx-sm">
              <LinkButton
                href="#"
                size="sm"
                onClick={(e) => {
                  e.preventDefault();
                  void runAcknowledge();
                }}
              >
                {tw('acknowledge')}
              </LinkButton>
            </p>
          ) : null}
          {closure ? (
            <ApprovalActions
              approveLabel={tw('closeObligation')}
              attestation={tw('closeAttestation')}
              busy={busy}
              onApprove={() => void runClose()}
            />
          ) : (
            <p className="mx-sm mx-muted" role="status">
              Closure evidence (result review) not available yet.
            </p>
          )}
        </Card>
      ) : null}
      <SummaryExportPanel detail={detail} />
      <LinkButton href="/follow-ups">{tw('backToInbox')}</LinkButton>
    </>
  );
}

export function ObligationDetailPage() {
  const { obligationId = '' } = useParams();
  const { t: tw } = useTranslation(NS);
  const query = useObligation(obligationId);

  return (
    <>
      <HeaderControls />
      <PageHeader title={tw('obligationTitle')} overline={obligationId} />
      <QueryState query={query}>{(detail) => <ObligationBody detail={detail} />}</QueryState>
    </>
  );
}