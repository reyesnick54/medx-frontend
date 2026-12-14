import { useMemo, useState } from 'react';
import { DemoBanner, HeaderControls, QueryState } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, PageHeader } from '@medx/ui';
import { DemoDataBadge } from '../overview/DemoDataBadge';
import { formatDateTime } from '../overview/format';
import type { AuditQueryFilters } from './auditEvents';
import { auditEventsToCsv } from './auditCsv';
import { chainBadgeState } from './chainBadge';
import { useSession } from '@medx/app-kit';
import { useAuditEventsQuery, useHasAuditRead } from './queries';
import { NS } from './strings';

export function AuditLogPage() {
  const { t } = useTranslation(NS);
  const { i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const session = useSession();
  const canAudit = useHasAuditRead();
  const [filters, setFilters] = useState<AuditQueryFilters>({ limit: 50 });
  const [cursorStack, setCursorStack] = useState<string[]>([]);
  const [form, setForm] = useState({ domain: '', event: '', actor_id: '', patient_ref: '', from: '', to: '' });
  const auditQuery = useAuditEventsQuery(filters, canAudit);

  const exportCsv = useMemo(() => {
    const events = auditQuery.data?.page.items ?? [];
    return () => {
      const blob = new Blob([auditEventsToCsv(events)], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-page-${events[0]?.seq ?? 'empty'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    };
  }, [auditQuery.data]);

  if (session.isPending) {
    return (
      <>
        <DemoBanner />
        <HeaderControls />
        <PageHeader title={t('auditTitle')} overline={t('auditOverline')} />
        <Card dense>
          <p className="mx-muted" role="status">
            …
          </p>
        </Card>
      </>
    );
  }

  if (!canAudit) {
    return (
      <>
        <DemoBanner />
        <HeaderControls />
        <PageHeader title={t('auditTitle')} overline={t('auditOverline')} />
        <Card dense>
          <p className="mx-muted">{t('noAuditRead')}</p>
        </Card>
      </>
    );
  }

  return (
    <>
      <DemoBanner />
      <HeaderControls />
      <PageHeader title={t('auditTitle')} overline={t('auditOverline')} />
      <Card dense>
        <form
          className="mx-grid"
          style={{ gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}
          onSubmit={(e) => {
            e.preventDefault();
            setCursorStack([]);
            setFilters({
              limit: 50,
              domain: form.domain || undefined,
              event: form.event || undefined,
              actor_id: form.actor_id || undefined,
              patient_ref: form.patient_ref || undefined,
              from: form.from || undefined,
              to: form.to || undefined,
            });
          }}
        >
          {(
            [
              ['filterDomain', 'domain'],
              ['filterEvent', 'event'],
              ['filterActor', 'actor_id'],
              ['filterPatient', 'patient_ref'],
              ['filterFrom', 'from'],
              ['filterTo', 'to'],
            ] as const
          ).map(([labelKey, field]) => (
            <label className="mx-field" key={field}>
              <span className="mx-sm">{t(labelKey)}</span>
              <input
                className="mx-input"
                value={form[field]}
                onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
              />
            </label>
          ))}
          <div className="mx-row" style={{ alignItems: 'end', gap: 8 }}>
            <Button type="submit">{t('applyFilters')}</Button>
          </div>
        </form>
      </Card>
      <QueryState query={auditQuery} label={t('auditTitle')}>
        {(result) => {
          const chain = chainBadgeState(result.page.chain);
          return (
            <>
              {result.fromFixture ? <DemoDataBadge /> : null}
              <div className="mx-row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <Badge tone={chain.tone} icon={chain.tone === 'critical' ? 'alert' : 'check'}>
                  {t(chain.labelKey, chain.values as Record<string, number>)}
                </Badge>
                <Button size="sm" type="button" onClick={exportCsv}>
                  {t('exportCsv')}
                </Button>
              </div>
              <Card dense title={t('auditTitle')}>
                <div className="mx-scroll">
                  <table className="mx-table">
                    <thead>
                      <tr>
                        <th scope="col">{t('colSeq')}</th>
                        <th scope="col">{t('colRecorded')}</th>
                        <th scope="col">{t('colDomain')}</th>
                        <th scope="col">{t('colEvent')}</th>
                        <th scope="col">{t('colActor')}</th>
                        <th scope="col">{t('colSummary')}</th>
                        <th scope="col">{t('colHashes')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.page.items.map((e) => (
                        <tr key={e.seq}>
                          <td className="mx-num">{e.seq}</td>
                          <td className="mx-num">{formatDateTime(e.recorded_at, locale)}</td>
                          <td>{e.domain}</td>
                          <td>{e.event}</td>
                          <td>{e.actor_id}</td>
                          <td>{e.summary}</td>
                          <td className="mx-code" style={{ fontSize: 11, maxWidth: 220 }}>
                            {t('hashDetails', { hash: e.entry_hash.slice(0, 12), prev: e.prev_hash.slice(0, 12) })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
              <div className="mx-row" style={{ gap: 8 }}>
                <Button
                  size="sm"
                  type="button"
                  disabled={cursorStack.length === 0}
                  onClick={() => {
                    setCursorStack((stack) => {
                      const next = [...stack];
                      const prevCursor = next.pop();
                      setFilters((f) => ({ ...f, cursor: prevCursor }));
                      return next;
                    });
                  }}
                >
                  {t('prevPage')}
                </Button>
                <Button
                  size="sm"
                  type="button"
                  disabled={!result.page.next_cursor}
                  onClick={() => {
                    if (!result.page.next_cursor) return;
                    setCursorStack((stack) => [...stack, filters.cursor ?? '']);
                    setFilters((f) => ({ ...f, cursor: result.page.next_cursor ?? undefined }));
                  }}
                >
                  {t('nextPage')}
                </Button>
              </div>
            </>
          );
        }}
      </QueryState>
    </>
  );
}