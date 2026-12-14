import { useTranslation } from '@medx/i18n';
import { Badge, LinkButton } from '@medx/ui';
import { dueDateTone, isDueOverdue } from './dueDate';
import { formatDueDate, shortPatientRef } from './format';
import type { FollowUpInboxItem, ObligationStatus, TeamWorkItem } from './guards';
import { NS } from './strings';

function statusLabel(status: ObligationStatus, tw: (k: string) => string): string {
  const map: Record<ObligationStatus, string> = {
    open: tw('statusOpen'),
    pending_transfer: tw('statusPendingTransfer'),
    closed: tw('statusClosed'),
  };
  return map[status];
}

function statusTone(status: ObligationStatus): 'normal' | 'warning' | 'neutral' {
  if (status === 'pending_transfer') return 'warning';
  if (status === 'closed') return 'neutral';
  return 'normal';
}

type Row = {
  obligation_id: string;
  patient_id: string;
  why_open: string;
  due_at: string;
  accountable_owner_id: string;
  status: ObligationStatus;
  is_overdue?: boolean;
};

export function inboxRowsFromMine(items: FollowUpInboxItem[]): Row[] {
  return items;
}

export function inboxRowsFromTeam(items: TeamWorkItem[]): Row[] {
  return items.map((i) => ({
    obligation_id: i.obligation_id,
    patient_id: i.patient_id,
    why_open: i.why_open,
    due_at: i.due_at,
    accountable_owner_id: i.accountable_owner_id,
    status: i.obligation_status,
    is_overdue: isDueOverdue(i.due_at),
  }));
}

export function FollowUpInboxTable({ rows, locale }: { rows: Row[]; locale: string }) {
  const { t: tw } = useTranslation(NS);

  if (!rows.length) {
    return <p className="mx-sm mx-muted">{tw('emptyInbox')}</p>;
  }

  return (
    <table className="mx-table">
      <thead>
        <tr>
          <th scope="col">{tw('colPatient')}</th>
          <th scope="col">{tw('colObligation')}</th>
          <th scope="col">{tw('colDue')}</th>
          <th scope="col">{tw('colOwner')}</th>
          <th scope="col">{tw('colStatus')}</th>
          <th scope="col">
            <span className="mx-visually-hidden">{tw('colAction')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const overdue = row.is_overdue ?? isDueOverdue(row.due_at);
          const tone = overdue ? dueDateTone(row.due_at) : 'normal';
          return (
            <tr key={row.obligation_id}>
              <td>
                <span className="mx-code" title={row.patient_id}>
                  {shortPatientRef(row.patient_id)}
                </span>
              </td>
              <td>{row.why_open}</td>
              <td className="mx-num" style={{ whiteSpace: 'nowrap' }}>
                <span className="mx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  {formatDueDate(row.due_at, locale)}
                  {overdue ? (
                    <Badge tone={tone === 'critical' ? 'critical' : 'warning'}>{tw('overdueWord')}</Badge>
                  ) : null}
                </span>
              </td>
              <td>
                <span className="mx-code" style={{ fontSize: 12 }}>
                  {row.accountable_owner_id}
                </span>
              </td>
              <td>
                <Badge tone={statusTone(row.status)}>{statusLabel(row.status, tw)}</Badge>
              </td>
              <td>
                <LinkButton size="sm" href={`/follow-ups/${row.obligation_id}`}>
                  {tw('openObligation')}
                </LinkButton>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}