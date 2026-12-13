import { expect, test } from '@playwright/test';
import { expectAccessible, setLocale } from './helpers';

test.describe('clinician precision engine', () => {
  test.beforeEach(async ({ page }) => setLocale(page, 'en'));

  test('precision engine: draft banner until a deliberate approval', async ({ page }) => {
    await page.goto('/precision');
    await expect(page.getByRole('status')).toContainText('DRAFT — clinician review required');
    await expect(page.getByText('Other / not listed')).toBeVisible();
    const approve = page.getByRole('button', { name: 'Approve route' });
    await expect(approve).toBeDisabled();
    await page.getByRole('checkbox', { name: /I have reviewed/ }).check();
    await approve.click();
    await expect(page.getByText(/Route approved by/)).toBeVisible();
    await expect(page.getByText('DRAFT — clinician review required')).toHaveCount(0);
    await expectAccessible(page);
  });
});
