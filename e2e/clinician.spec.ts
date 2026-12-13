import { expect, test } from '@playwright/test';
import { expectAccessible, setLocale } from './helpers';

test.describe('clinician app', () => {
  test.beforeEach(async ({ page }) => setLocale(page, 'en'));

  test('worklist renders, filters, and is accessible', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good morning, Dr. Haddad');
    const table = page.getByRole('table');
    await expect(table.getByRole('row')).toHaveCount(7);
    await page.getByRole('tab', { name: /Telehealth/ }).click();
    await expect(table.getByRole('row')).toHaveCount(3);
    await expectAccessible(page);
  });

  test('worklist in night-shift theme and solid mode stays accessible', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('medx.display', JSON.stringify({ theme: 'dark', solid: true })));
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveClass(/mx-solid/);
    await expectAccessible(page);
  });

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
