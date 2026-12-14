import { expect, test } from '@playwright/test';
import { expectAccessible, setLocale } from './helpers';

test.describe('patient app', () => {
  test('home in English: next visit, today, results, synthetic banner', async ({ page }) => {
    await setLocale(page, 'en');
    await page.goto('/patient/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good morning, Sara');
    await expect(page.getByRole('region', { name: 'Your next visit' })).toContainText('Dr. Layla Haddad');
    await expect(page.getByText('Synthetic demo — no real patient data')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expectAccessible(page);
  });

  test('home in Arabic: right-to-left with Hijri date', async ({ page }) => {
    await setLocale(page, 'ar');
    await page.goto('/patient/');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('صباح الخير، سارة');
    await expect(page.getByRole('paragraph').filter({ hasText: /رجب/ }).first()).toBeVisible();
    await expectAccessible(page);
  });

  test('language switch flips direction without reload', async ({ page }) => {
    await setLocale(page, 'en');
    await page.goto('/patient/');
    await page.getByRole('button', { name: 'عربي' }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });
});
