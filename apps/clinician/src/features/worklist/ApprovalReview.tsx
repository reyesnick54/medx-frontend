import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DemoBanner, HeaderControls, QueryState } from '@medx/app-kit';
import { ApprovalActions, BasisPanel, DraftBanner } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, LinkButton, PageHeader } from '@medx/ui';
import {
  useRejectReview,
  useReviewQueueItem,
  useSubmitReview,
  type ReviewQueueItem,
} from './reviewQueueSource';
import { NS } from './strings';
import './strings';

function ReviewBody({ item }: { item: ReviewQueueItem }) {
  const { t } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const navigate = useNavigate();
  const submit = useSubmitReview();
  const reject = useRejectReview();
  const [approved, setApproved] = useState(false);
  const [conflict, setConflict] = useState(false);

  const busy = submit.isPending || reject.isPending;

  const approveLabel =
    item.kind === 'route_decision' ? tw('approveRoute') : item.kind === 'finding' ? tw('approveFinding') : tw('approveTask');

  const run = async (which: 'approve' | 'reject') => {
    setConflict(false);
    const mutation = which === 'approve' ? submit : reject;
    const result = await mutation.mutateAsync(item);
    if (!result.ok && result.conflict) {
      setConflict(true);
      return;
    }
    if (result.ok) {
      setApproved(which === 'approve');
      navigate('/approvals');
    }
  };

  const basis = item.basis;
  const hasBasis =
    basis &&
    (basis.inputs ||
      basis.logic ||
      basis.regulatory ||
      basis.model_path ||
      (basis.evidence && basis.evidence.length > 0));

  return (
    <>
      {approved ? (
        <Badge tone="normal" icon="check">
          {approveLabel}
        </Badge>
      ) : (
        <DraftBanner meta={item.draft_meta} />
      )}
      {conflict ? (
        <div role="alert" className="mx-badge mx-badge--critical">
          {tw('conflictReload')}
        </div>
      ) : null}
      <Card dense title={item.title}>
        <p className="mx-sm" style={{ marginBlockStart: 0 }}>
          <span className="mx-muted">{item.patient.display_name}</span>
          {item.summary ? (
            <>
              <br />
              {item.summary}
            </>
          ) : null}
        </p>
        {item.body ? <p className="mx-sm">{item.body}</p> : null}
      </Card>
      {hasBasis ? (
        <BasisPanel
          defaultOpen
          basis={{
            inputs: basis.inputs ?? '—',
            logic: basis.logic ?? '—',
            uncertainty: basis.uncertainty,
            regulatory: basis.regulatory ?? '—',
            modelPath: basis.model_path,
            evidence: basis.evidence ?? [],
          }}
        />
      ) : (
        <BasisPanel
          defaultOpen
          basis={{
            inputs: '—',
            logic: '—',
            regulatory: '—',
            evidence: [],
          }}
        />
      )}
      <Card dense title={t('clin.approvals')}>
        <ApprovalActions
          approveLabel={approveLabel}
          busy={busy}
          onApprove={() => void run('approve')}
          onDiscard={() => void run('reject')}
        />
      </Card>
      <LinkButton href="/approvals">{t('cnav.approvals')}</LinkButton>
    </>
  );
}

export function ApprovalReview() {
  const { itemId = '' } = useParams();
  const { t } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const itemQuery = useReviewQueueItem(itemId);

  return (
    <>
      <DemoBanner />
      <PageHeader title={tw('reviewDetailTitle')} actions={<HeaderControls />} />
      <QueryState
        query={itemQuery}
        isEmpty={() => false}
        label={tw('reviewDetailTitle')}
      >
        {() => {
          if (!itemQuery.item) {
            return (
              <div className="mx-card mx-card--dense" role="alert">
                <Badge tone="critical">{t('state.notFound')}</Badge>
              </div>
            );
          }
          return <ReviewBody item={itemQuery.item} />;
        }}
      </QueryState>
    </>
  );
}