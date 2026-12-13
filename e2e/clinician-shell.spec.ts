import { expect, test } from '@playwright/test';
import { expectAccessible, setLocale } from './helpers';

// Shell-level checks that every feature relies on. Owned by the platform, not by feature agents.
test.describe('clinician shell', () => {
  test.beforeEach(async ({ page }) => setLocale(page, 'en'));

  test('chart route renders its tab slots', async ({ page }) => {
    await page.goto('/patients/demo-patient');
    for (const name of ['Summary', 'Medications', 'Follow-ups and imaging']) await expect(page.getByRole('tab', { name })).toBeVisible();
    await page.getByRole('tab', { name: 'Medications' }).click();
    await expect(page.getByRole('region', { name: 'Medications' })).toBeVisible();
    await expectAccessible(page);
  });

  test('unknown routes show the not-built message, not a crash', async ({ page }) => {
    await page.goto('/telehealth');
    await expect(page.getByText(/doesn't exist yet/)).toBeVisible();
  });
});
