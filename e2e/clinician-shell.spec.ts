import { expect, test } from '@playwright/test';
import { expectAccessible, mockApi, setLocale } from './helpers';
import { CHART_PATIENT_ID, chartHandlers } from './mocks/chart';
import { medicationsHandlers } from './mocks/medications';

// Shell-level checks that every feature relies on. Owned by the platform, not by feature agents.
test.describe('clinician shell', () => {
  test.beforeEach(async ({ page }) => setLocale(page, 'en'));

  test('chart route renders its tab slots', async ({ page }) => {
    await mockApi(page, { ...chartHandlers(), ...medicationsHandlers() });
    await page.goto(`/patients/${CHART_PATIENT_ID}`);
    for (const name of ['Summary', 'Medications', 'Follow-ups and imaging']) await expect(page.getByRole('tab', { name })).toBeVisible();
    await page.getByRole('tab', { name: 'Medications' }).click();
    await expect(page.getByRole('table', { name: 'Canonical medication list' })).toBeVisible();
    await expectAccessible(page);
  });

  test('unknown routes show the not-built message, not a crash', async ({ page }) => {
    await page.goto('/orders');
    await expect(page.getByText(/doesn't exist yet/)).toBeVisible();
  });
});
