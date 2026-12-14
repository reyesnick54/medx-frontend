import { DemoBanner, HeaderControls, QueryState } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, PageHeader } from '@medx/ui';
import { formatDateTime } from '../overview/format';
import { isElevatedGrant } from './guards';
import { useAccessGrantsQuery, useHasPolicyAdmin, useInactiveAccountsQuery, useScimUsersQuery } from './queries';
import { NS } from './strings';

export function IdentityPage() {
  const { t } = useTranslation(NS);
  const { i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const canPolicy = useHasPolicyAdmin();
  const grantsQuery = useAccessGrantsQuery();
  const inactiveQuery = useInactiveAccountsQuery();
  const scimQuery = useScimUsersQuery();

  if (!canPolicy) {
    return (
      <>
        <DemoBanner />
        <HeaderControls />
        <PageHeader title={t('identityTitle')} overline={t('identityOverline')} />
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
      <PageHeader title={t('identityTitle')} overline={t('identityOverline')} />
      <QueryState query={grantsQuery} label={t('grantsSection')}>
        {(grants) => (
          <Card dense title={t('grantsSection')}>
            <div className="mx-scroll">
              <table className="mx-table">
                <thead>
                  <tr>
                    <th scope="col">{t('colUser')}</th>
                    <th scope="col">{t('colExternalId')}</th>
                    <th scope="col">{t('colGrants')}</th>
                    <th scope="col">{t('colActive')}</th>
                  </tr>
                </thead>
                <tbody>
                  {grants.active_grants.map((row) => (
                    <tr key={row.external_id} style={isElevatedGrant(row) ? { background: 'var(--mx-surface-raised)' } : undefined}>
                      <td>
                        <b>{row.user_name}</b>
                        {isElevatedGrant(row) ? (
                          <>
                            {' '}
                            <Badge tone="warning">{t('elevated')}</Badge>
                          </>
                        ) : null}
                      </td>
                      <td className="mx-code">{row.external_id}</td>
                      <td className="mx-num">{row.grant_count}</td>
                      <td>{row.active ? <Badge tone="normal">{t('colActive')}</Badge> : <Badge>{t('inactive')}</Badge>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </QueryState>
      <QueryState query={inactiveQuery} label={t('inactiveSection')}>
        {(inactive) => (
          <Card dense title={t('inactiveSection')}>
            <div className="mx-scroll">
              <table className="mx-table">
                <thead>
                  <tr>
                    <th scope="col">{t('colUser')}</th>
                    <th scope="col">{t('colLastActive')}</th>
                    <th scope="col">{t('colGroups')}</th>
                  </tr>
                </thead>
                <tbody>
                  {inactive.inactive_accounts.map((row) => (
                    <tr key={row.external_id}>
                      <td>
                        <b>{row.user_name}</b> <Badge tone="critical">{t('inactive')}</Badge>
                      </td>
                      <td className="mx-num">{formatDateTime(row.last_active_at, locale)}</td>
                      <td>{row.groups.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </QueryState>
      <QueryState query={scimQuery} label={t('scimSection')}>
        {(users) => (
          <Card dense title={t('scimSection')}>
            <div className="mx-scroll">
              <table className="mx-table">
                <thead>
                  <tr>
                    <th scope="col">{t('colUser')}</th>
                    <th scope="col">{t('colExternalId')}</th>
                    <th scope="col">{t('colActive')}</th>
                    <th scope="col">{t('colGroups')}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <b>{u.userName}</b>
                      </td>
                      <td className="mx-code">{u.externalId}</td>
                      <td>{u.active ? <Badge tone="normal">{t('colActive')}</Badge> : <Badge>{t('inactive')}</Badge>}</td>
                      <td>{u.groups.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </QueryState>
    </>
  );
}