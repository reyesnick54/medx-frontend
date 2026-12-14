import { expect, test } from '@playwright/test';
import accessGrants from '../apps/console/src/features/access/__fixtures__/access-grants.json';
import auditBroken from '../apps/console/src/features/access/__fixtures__/audit-events-broken-chain.json';
import auditEvents from '../apps/console/src/features/access/__fixtures__/audit-events.json';
import breakGlassQueue from '../apps/console/src/features/access/__fixtures__/break-glass-queue.json';
import consentAccessLog from '../apps/console/src/features/access/__fixtures__/consent-access-log.json';
import consentGrants from '../apps/console/src/features/access/__fixtures__/consent-grants.json';
import inactiveAccounts from '../apps/console/src/features/access/__fixtures__/inactive-accounts.json';
import scimUsers from '../apps/console/src/features/access/__fixtures__/scim-users.json';
import modelDashboard from '../apps/console/src/features/overview/__fixtures__/model-dashboard.json';
import systemStatusUnsafe from '../apps/console/src/features/overview/__fixtures__/system-status.json';
import { expectAccessible, mockApi, setLocale } from './helpers';

const adminSession = {
  user: {
    id: 'admin-1',
    display_name: 'Synthetic Compliance',
    roles: ['compliance_officer'],
    capabilities: ['medx:policy_admin', 'medx:audit_read'],
    tenant: 'synthetic-tenant-a',
  },
};

const noCapSession = {
  user: {
    id: 'viewer-1',
    display_name: 'Synthetic Viewer',
    roles: ['viewer'],
    capabilities: [],
    tenant: 'synthetic-tenant-a',
  },
};

function consoleHandlers(extra: Record<string, { status?: number; json: unknown }> = {}) {
  return {
    'GET /api/medical/identity/session': { json: adminSession },
    'GET /api/medical/system/status': { json: systemStatusUnsafe },
    'GET /api/medical/model_monitoring/dashboard': { json: modelDashboard },
    'GET /api/medical/identity/access-review/break-glass-queue': { json: breakGlassQueue },
    'GET /api/medical/identity/access-review/grants': { json: accessGrants },
    'GET /api/medical/identity/access-review/inactive-accounts': { json: inactiveAccounts },
    'GET /api/medical/identity/scim/v2/Users': { json: scimUsers },
    'GET /api/medical/audit/events': { json: auditEvents },
    'GET /api/medx/workflow/patient-companion/consent/grants': { json: consentGrants },
    'GET /api/medx/workflow/patient-companion/consent/access-log': { json: consentAccessLog },
    ...extra,
  };
}

test.describe('console operations (FE-25)', () => {
  test('overview gates reflect unsafe mocked status', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, consoleHandlers());
    await page.goto('/console/');
    await expect(page.getByRole('region', { name: 'Safety gates' }).first()).toContainText('unsafe for profile');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('System overview');
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('identity lists grants, inactive accounts, and SCIM users', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, consoleHandlers());
    await page.goto('/console/identity');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Identity and access');
    await expect(page.getByRole('table').getByText('Elevated', { exact: true })).toBeVisible();
    await expect(page.getByText('former.clinician@synthetic').first()).toBeVisible();
    await expect(page.getByText('dr.ahmed@synthetic').first()).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('break-glass queue is read-only', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, consoleHandlers());
    await page.goto('/console/break-glass');
    await expect(page.getByText('read-only')).toBeVisible();
    await expect(page.getByText('syn-0051177')).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('consent lookup shows grants and break-glass access log', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, consoleHandlers());
    await page.goto('/console/consent');
    await page.getByLabel('Patient identifier').fill('syn-0051177');
    await page.getByRole('button', { name: 'Look up' }).click();
    await expect(page.getByRole('heading', { name: 'Consent grants' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Access log' })).toBeVisible();
    await expect(page.getByText('care_coordination').first()).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Break-glass' })).toBeVisible();
    await expect(page.getByText('recorded in the audit trail')).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('audit log filters, paging, and broken chain', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      ...consoleHandlers(),
      'GET /api/medical/audit/events': (url) => {
        if (url.searchParams.get('cursor')) {
          return { json: { ...auditEvents, items: [], next_cursor: null } };
        }
        if (url.searchParams.get('domain') === 'identity') {
          return { json: auditBroken };
        }
        return { json: auditEvents };
      },
    });
    await page.goto('/console/audit');
    await expect(page.getByRole('button', { name: 'Export this page as CSV' })).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('button', { name: 'Previous' })).toBeEnabled();
    await page.getByLabel('Domain').fill('identity');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText('Chain break at seq 99')).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('hides identity actions without capability', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      ...consoleHandlers(),
      'GET /api/medical/identity/session': { json: noCapSession },
    });
    await page.goto('/console/identity');
    await expect(page.getByText('do not have permission')).toBeVisible();
    expect(unmatched).toEqual([]);
  });

  test('overview in Arabic is accessible', async ({ page }) => {
    await setLocale(page, 'ar');
    const { unmatched } = await mockApi(page, consoleHandlers());
    await page.goto('/console/');
    await expectAccessible(page);
    expect(unmatched).toEqual([]);
  });
});