import type { UseQueryResult } from '@tanstack/react-query';
import { QueryState } from '@medx/app-kit';
import { BasisPanel, DraftBanner } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Badge, Card } from '@medx/ui';
import { cdsBasisToPanel, findingBasis } from './cdsBasis';
import type { FindingResponse, InteractionScreenResponse, ReconciliationView } from './guards';
import { normalizeSeverity, severityLabelKey, severityShowsAlert, severityTone } from './severity';
import { NS } from './strings';

export function InteractionsSection({
  reconciliation,
  screenQuery,
}: {
  reconciliation: ReconciliationView | undefined;
  screenQuery: UseQueryResult<InteractionScreenResponse>;
}) {
  const { t } = useTranslation(NS);
  const items = reconciliation?.interaction_screen_items ?? [];

  if (!items.length) {
    return (
      <Card dense title={t('interactionsTitle')}>
        <p className="mx-sm mx-muted" style={{ margin: 0 }}>{t('findingsEmpty')}</p>
      </Card>
    );
  }

  return (
    <QueryState query={screenQuery} label={t('interactionsTitle')}>
      {(data) => {
        const maxSeverity = normalizeSeverity(data.max_severity);
        const sharedBasis = cdsBasisToPanel(data.basis, 'Non-device CDS — unified interaction screen');
        return (
          <Card
            dense
            title={t('interactionsTitle')}
            actions={
              <Badge tone={severityTone(maxSeverity)} icon={severityShowsAlert(maxSeverity) ? 'alert' : undefined}>
                {t(severityLabelKey(maxSeverity))}
              </Badge>
            }
          >
            <DraftBanner meta={data.draft_notice} />
            {!data.findings.length ? (
              <p className="mx-sm mx-muted" style={{ margin: 0 }}>{t('findingsEmpty')}</p>
            ) : (
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {data.findings.map((finding: FindingResponse, idx: number) => {
                  const sev = normalizeSeverity(finding.severity);
                  return (
                    <li key={`${finding.source_id}-${idx}`} className="mx-card mx-card--dense">
                      <div className="mx-row" style={{ justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <span className="mx-sm">{finding.items.join(' + ')}</span>
                        <Badge tone={severityTone(sev)} icon={severityShowsAlert(sev) ? 'alert' : undefined}>
                          {t(severityLabelKey(sev))}
                        </Badge>
                      </div>
                      <dl className="mx-sm" style={{ margin: '8px 0' }}>
                        <dt>{t('mechanism')}</dt>
                        <dd style={{ marginInlineStart: 0 }}>{finding.mechanism}</dd>
                        <dt>{t('management')}</dt>
                        <dd style={{ marginInlineStart: 0 }}>{finding.message}</dd>
                      </dl>
                      <BasisPanel title={t('interactionsTitle')} basis={findingBasis(finding, data.basis)} />
                    </li>
                  );
                })}
              </ul>
            )}
            {data.findings.length ? <BasisPanel title="Screen basis" basis={sharedBasis} /> : null}
          </Card>
        );
      }}
    </QueryState>
  );
}