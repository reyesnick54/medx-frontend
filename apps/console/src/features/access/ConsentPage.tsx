import { useState } from 'react';
import { DemoBanner, HeaderControls, QueryState } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, PageHeader } from '@medx/ui';
import { formatDateTime } from '../overview/format';
import { useConsentLookup, useHasPolicyAdmin } from './queries';
import { NS } from './strings';

export function ConsentPage() {
  const { t } = useTranslation(NS);
  const { i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const canPolicy = useHasPolicyAdmin();
  const [input, setInput] = useState('');
  const [patientId, setPatientId] = useState<string | undefined>();
  const { grantsQuery, logQuery } = useConsentLookup(patientId);

  if (!canPolicy) {
    return (
      <>
        <DemoBanner />
        <HeaderControls />
        <PageHeader title={t('consentTitle')} overline={t('consentOverline')} />
        <Card dense>
          <p className="mx-muted">{t('noPolicyAdmin')}</p>
        </Card>
      </>
    );
  }

  return (
    <>
      <DemoBanner />
      <HeaderControls />
      <PageHeader title={t('consentTitle')} overline={t('consentOverline')} />
      <p className="mx-sm mx-muted">{t('consentAuditedNote')}</p>
      <Card dense>
        <form
          className="mx-row"
          style={{ gap: 12, flexWrap: 'wrap', alignItems: 'end' }}
          onSubmit={(e) => {
            e.preventDefault();
            setPatientId(input.trim());
          }}
        >
          <label className="mx-field" style={{ flex: '1 1 240px' }}>
            <span className="mx-sm">{t('patientIdLabel')}</span>
            <input
              className="mx-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoComplete="off"
            />
          </label>
          <Button type="submit">{t('lookup')}</Button>
        </form>
      </Card>
      {patientId ? (
        <>
          <QueryState query={grantsQuery} label={t('grantsTitle')}>
            {(grants) => (
              <Card dense title={t('grantsTitle')}>
                <GrantsTable
                  headers={[t('category'), t('purpose'), t('grantedAt'), t('grantStatus')]}
                  rows={grants.grants.map((g) => [
                    g.category,
                    g.purpose,
                    formatDateTime(g.granted_at, locale),
                    g.status,
                  ])}
                />
              </Card>
            )}
          </QueryState>
          <QueryState query={logQuery} label={t('accessLogTitle')}>
            {(log) => (
              <Card dense title={t('accessLogTitle')}>
                <div className="mx-scroll">
                  <table className="mx-table">
                    <thead>
                      <tr>
                        <th scope="col">{t('accessedAt')}</th>
                        <th scope="col">{t('colActor')}</th>
                        <th scope="col">{t('category')}</th>
                        <th scope="col">{t('purpose')}</th>
                        <th scope="col">{t('colStatus')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {log.entries.map((e, idx) => (
                        <tr key={`${e.accessed_at}-${idx}`}>
                          <td className="mx-num">{formatDateTime(e.accessed_at, locale)}</td>
                          <td>{e.actor_id}</td>
                          <td>{e.category}</td>
                          <td>{e.purpose}</td>
                          <td>
                            {e.via_break_glass ? <Badge tone="warning">{t('breakGlassFlag')}</Badge> : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </QueryState>
        </>
      ) : null}
    </>
  );
}

function GrantsTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="mx-scroll">
      <table className="mx-table">
        <thead>
          <tr>
            {headers.map((h) => (
              <th scope="col" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}