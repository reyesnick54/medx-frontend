import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { expectAccessible, mockApi, setLocale } from './helpers';
import { CHART_PATIENT_ID, chartHandlers } from './mocks/chart';

const fx = (name: string) => JSON.parse(readFileSync(join(process.cwd(), 'apps/clinician/src/features/medications/__fixtures__', name), 'utf8'));

// The chart only opens patients it can load, so use the chart's synthetic patient and its mocks.
const patientId = CHART_PATIENT_ID;

test.describe('clinician medications tab', () => {
  test.beforeEach(async ({ page }) => setLocale(page, 'en'));

  test('reconciliation, interactions, isolated failures, and reconcile action', async ({ page }) => {
    let reconciliation = fx('reconciliation.json');
    const interactions = fx('interactions.json');
    const pgxProfile = fx('pgx-profile.json');
    const pgxPhenotypes = fx('pgx-phenotypes.json');
    const integrative = fx('integrative.json');

    const { unmatched } = await mockApi(page, {
      ...chartHandlers(),
      'GET /api/medical/med_rec/patients/:patientId/reconciliation': { json: reconciliation },
      'GET /api/medical/pgx/patients/:patientRef/interaction-phenotypes': { json: pgxPhenotypes },
      'POST /api/medical/interactions/screen': { json: interactions },
      'GET /api/medical/pgx/patients/:patientRef/profile': { json: pgxProfile },
      'GET /api/medical/integrative/assessments/:patientRef': { json: integrative },
      'POST /api/medical/med_rec/patients/:patientId/reconcile': (url, req) => {
        const body = req.postDataJSON() as { action: string; discrepancy_id?: string };
        expect(body.action).toBe('resolve_discrepancy');
        expect(body.discrepancy_id).toBe('disc-001');
        reconciliation = { ...reconciliation, discrepancies: [] };
        return { json: reconciliation };
      },
    });

    await page.goto(`/patients/${patientId}`);
    await page.getByRole('tab', { name: 'Medications' }).click();
    await expect(page.getByRole('table', { name: 'Canonical medication list' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Metformin' })).toBeVisible();
    await expect(page.getByText('Dose text differs across sources')).toBeVisible();
    await expect(page.getByText('Additive bleeding risk')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Interaction screen' }).locator('..').getByText('Major')).toBeVisible();

    const checkbox = page.getByRole('checkbox', { name: /reviewed each source version/i }).first();
    await checkbox.check();
    await page.getByRole('button', { name: 'Resolve discrepancy' }).click();
    await expect(page.getByText('Dose text differs across sources')).toHaveCount(0);

    await expectAccessible(page);
    expect(unmatched).toEqual([]);
  });

  test('one failing service shows error card while others render', async ({ page }) => {
    const reconciliation = fx('reconciliation.json');
    const interactions = fx('interactions.json');
    const pgxPhenotypes = fx('pgx-phenotypes.json');
    const integrative = fx('integrative.json');

    const { unmatched } = await mockApi(page, {
      ...chartHandlers(),
      'GET /api/medical/med_rec/patients/:patientId/reconciliation': { json: reconciliation },
      'GET /api/medical/pgx/patients/:patientRef/interaction-phenotypes': { json: pgxPhenotypes },
      'POST /api/medical/interactions/screen': { json: interactions },
      'GET /api/medical/pgx/patients/:patientRef/profile': { status: 503, json: { detail: 'pgx unavailable' } },
      'GET /api/medical/integrative/assessments/:patientRef': { json: integrative },
    });

    await page.goto(`/patients/${patientId}`);
    await page.getByRole('tab', { name: 'Medications' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText('Medication reconciliation')).toBeVisible();
    await expect(page.getByText('Integrative therapies')).toBeVisible();
    expect(unmatched).toEqual([]);
  });

  test('medications tab in Arabic is accessible', async ({ page }) => {
    await setLocale(page, 'ar');
    const reconciliation = fx('reconciliation.json');
    const interactions = fx('interactions.json');
    const pgxProfile = fx('pgx-profile.json');
    const pgxPhenotypes = fx('pgx-phenotypes.json');
    const integrative = fx('integrative.json');

    const { unmatched } = await mockApi(page, {
      ...chartHandlers(),
      'GET /api/medical/med_rec/patients/:patientId/reconciliation': { json: reconciliation },
      'GET /api/medical/pgx/patients/:patientRef/interaction-phenotypes': { json: pgxPhenotypes },
      'POST /api/medical/interactions/screen': { json: interactions },
      'GET /api/medical/pgx/patients/:patientRef/profile': { json: pgxProfile },
      'GET /api/medical/integrative/assessments/:patientRef': { json: integrative },
    });

    // The chart translates its tab labels, so open the tab by deep link rather than by its English name.
    await page.goto(`/patients/${patientId}?tab=medications`);
    await expect(page.getByRole('tab', { name: 'الأدوية', selected: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'مطابقة الأدوية' })).toBeVisible();
    await expectAccessible(page);
    expect(unmatched).toEqual([]);
  });
});