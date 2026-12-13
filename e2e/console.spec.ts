import { expect, test } from '@playwright/test';
import { expectAccessible, setLocale } from './helpers';

test('console overview shows safety gates and is accessible', async ({ page }) => {
  await setLocale(page, 'en');
  await page.goto('/console/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('System overview');
  await expect(page.getByRole('region', { name: 'Safety gates' })).toContainText('Real-patient inference');
  await expectAccessible(page);
});
