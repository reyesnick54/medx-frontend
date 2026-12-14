import { expect, test } from '@playwright/test';
import changeAfterEvaluate from '../apps/console/src/features/models/__fixtures__/change-eval-passed.json';
import changeAfterPropose from '../apps/console/src/features/models/__fixtures__/change-proposed.json';
import changeApproved from '../apps/console/src/features/models/__fixtures__/change-approved.json';
import changeApplied from '../apps/console/src/features/models/__fixtures__/change-applied.json';
import dashboardFixture from '../apps/console/src/features/models/__fixtures__/dashboard.json';
import oversightFixture from '../apps/console/src/features/models/__fixtures__/oversight.json';
import registryFixture from '../apps/console/src/features/models/__fixtures__/registry.json';
import complianceFixture from '../apps/console/src/features/evidence/__fixtures__/compliance-evidence.json';
import commanderFixture from '../apps/console/src/features/readiness/__fixtures__/commander-summary.json';
import unitBravo from '../apps/console/src/features/readiness/__fixtures__/unit-bravo.json';
import unitCharlie from '../apps/console/src/features/readiness/__fixtures__/unit-charlie.json';
import { expectAccessible, mockApi, setLocale } from './helpers';

const session = {
  user: {
    id: 'console-admin',
    display_name: 'Admin Synthetic',
    roles: ['compliance_officer'],
    capabilities: ['compliance', 'model_monitoring_admin', 'model_monitoring_reader'],
  },
};

const regulatory = {
  functions: [{ function: 'military_readiness', module: 'military', audience: 'commander', regulatory_class: 'administrative', device_candidate_allowed: false }],
};

function governanceMocks(changeState: { step: string }) {
  return {
    'GET /api/medical/identity/session': { json: session },
    'GET /api/medical/regulatory/functions': { json: regulatory },
    'GET /api/medx/registry': { json: registryFixture },
    'GET /api/medical/model_monitoring/dashboard': { json: dashboardFixture },
    'GET /api/medical/model_monitoring/oversight/model/:modelId': { json: oversightFixture },
    'GET /api/medx/military/readiness/unit/:unitId': (url: URL) => ({
      json: url.pathname.endsWith('unit-charlie') ? unitCharlie : unitBravo,
    }),
    'GET /api/medx/military/medical-board/:packetId/commander-summary': { json: commanderFixture },
    'POST /api/medical/model_monitoring/routes/:modelId/reenable': (url: URL, req: import('@playwright/test').Request) => {
      const body = JSON.parse(req.postData() ?? '{}');
      expect(body.reason).toMatch(/justified/i);
      return { json: { model_id: url.pathname.split('/').pop(), suspended: false } };
    },
    'POST /api/medical/model_monitoring/change-requests': { json: changeAfterPropose },
    'POST /api/medical/model_monitoring/change-requests/:changeId/evaluate': { json: changeAfterEvaluate },
    'POST /api/medical/model_monitoring/change-requests/:changeId/approve': { json: changeApproved },
    'POST /api/medical/model_monitoring/change-requests/:changeId/apply': { json: changeApplied },
  };
}

test.describe('console governance', () => {
  test('models registry and monitoring', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, governanceMocks({ step: 'start' }));
    await page.goto('/console/models');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Model monitoring');
    await expect(page.getByText('deepseek-hosted-eu')).toBeVisible();
    await expect(page.getByText('Denylisted provider')).toBeVisible();
    await page.getByRole('tab', { name: 'Monitoring' }).click();
    await expect(page.getByRole('region', { name: 'Live monitoring' }).getByText('hosted-education-llm')).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('re-enable requires reason and attestation', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, governanceMocks({ step: 'start' }));
    await page.goto('/console/models');
    await page.getByRole('tab', { name: 'Monitoring' }).click();
    await page.getByRole('button', { name: 'Re-enable route' }).click();
    const submit = page.getByRole('button', { name: 'Re-enable and sign' });
    await expect(submit).toBeDisabled();
    await page.getByLabel('Reason for re-enable').fill('Synthetic rehearsal — drift resolved and justified');
    await page.getByRole('checkbox', { name: /I attest this re-enable/ }).check();
    await submit.click();
    await expect(page.getByRole('region', { name: 'Re-enable route' })).toHaveCount(0);
    expect(unmatched).toEqual([]);
  });

  test('change request workflow', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, governanceMocks({ step: 'start' }));
    await page.goto('/console/models');
    await page.getByRole('tab', { name: 'Change control' }).click();
    await page.getByRole('button', { name: 'Propose change' }).click();
    await expect(page.getByRole('region', { name: 'Workflow status' }).getByText('Proposed')).toBeVisible();
    await page.getByRole('checkbox', { name: /evaluation may run/ }).check();
    await page.getByRole('button', { name: 'Run evaluation' }).click();
    const workflow = page.getByRole('region', { name: 'Workflow status' });
    await expect(workflow.getByText('Evaluation passed')).toBeVisible();
    await page.getByRole('checkbox', { name: /not the proposer/ }).check();
    await page.getByRole('button', { name: 'Approve change' }).click();
    await expect(workflow.getByText('Approved', { exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: /production apply/ }).check();
    await page.getByRole('button', { name: 'Apply change' }).click();
    await expect(workflow.getByText('applied')).toBeVisible();
    expect(unmatched).toEqual([]);
  });

  test('evidence build and download', async ({ page }) => {
    await setLocale(page, 'en');
    let packBody: unknown;
    const { unmatched } = await mockApi(page, {
      ...governanceMocks({ step: 'start' }),
      'GET /api/medical/compliance/evidence': { json: complianceFixture },
      'POST /api/medical/compliance/evidence/packs': (url, req) => {
        packBody = JSON.parse(req.postData() ?? '{}');
        return { status: 202, json: { pack_id: 'pack-new-hipaa', framework: 'HIPAA', created_at: '2026-12-14T00:00:00Z', size_bytes: 999 } };
      },
    });
    await page.route('**/api/medical/compliance/evidence/packs/*/download', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/zip', body: 'PK synthetic zip' });
    });
    await page.goto('/console/evidence');
    await expect(page.getByText('Demo data')).toHaveCount(0);
    await page.getByRole('button', { name: 'Build pack' }).first().click();
    expect(packBody).toEqual({ framework: 'ISO 14971' });
    await page.getByRole('button', { name: 'Download' }).first().click();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('readiness never requests clinician packet', async ({ page }) => {
    await setLocale(page, 'en');
    const clinicianCalls: string[] = [];
    const { unmatched } = await mockApi(page, {
      ...governanceMocks({ step: 'start' }),
      'GET /api/medx/military/readiness/unit/:unitId': { json: unitBravo },
      'GET /api/medx/military/medical-board/:packetId': () => {
        clinicianCalls.push('clinician');
        return { status: 403, json: { detail: 'forbidden' } };
      },
    });
    await page.goto('/console/readiness');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Readiness');
    await expect(page.getByText('Commander board summary')).toBeVisible();
    expect(clinicianCalls).toEqual([]);
    expect(unmatched).toEqual([]);
  });

  test('console governance in Arabic is accessible', async ({ page }) => {
    await setLocale(page, 'ar');
    const { unmatched } = await mockApi(page, {
      ...governanceMocks({ step: 'start' }),
      'GET /api/medx/military/readiness/unit/:unitId': { json: unitBravo },
    });
    await page.goto('/console/models');
    await expectAccessible(page);
    expect(unmatched).toEqual([]);
  });
});