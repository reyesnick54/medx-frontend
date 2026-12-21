// Wave F3: synthetic cohort — patients, user-reported data, precision workspace, interactions,
// synthesis picture, Cindy (page and dock) and settings. /api/demo/v1/* is served by the real
// synthetic demo service through mockApi.
import { expect, test } from '@playwright/test';
import { expectAccessible, mockApi, setLocale } from './helpers';

test.describe('synthetic cohort', () => {
  test('patients list shows the four fictional patients and opens a record', async ({ page }) => {
    const api = await mockApi(page, {});
    await page.goto('/patients');
    for (const name of ['Tariq Al-Hamdan', 'Eleni Papadaki', 'Robert Hale', 'Noura Al-Harbi']) {
      await expect(page.getByRole('heading', { name })).toBeVisible();
    }
    await page.getByRole('link', { name: /Robert Hale/ }).first().click();
    await expect(page).toHaveURL('/patients/p-robert');
    await expect(page.getByRole('heading', { name: 'Robert Hale', level: 2 })).toBeVisible();
    await expect(page.getByText('Persistent atrial fibrillation (CHA₂DS₂-VASc 4)')).toBeVisible();
    await expectAccessible(page);
    expect(api.unmatched).toEqual([]);
  });

  test('patient toggles switch records and keep the tab', async ({ page }) => {
    await mockApi(page, {});
    await page.goto('/patients/p-tariq?tab=labs');
    await expect(page.locator('td', { hasText: '8.1' }).first()).toBeVisible();
    await page.getByRole('link', { name: /Eleni Papadaki/ }).click();
    await expect(page).toHaveURL('/patients/p-eleni?tab=labs');
    await expect(page.getByRole('rowheader', { name: /TSH/ }).first()).toBeVisible();
  });

  test('user-reported data sub-page: charts, profiles, filters', async ({ page }) => {
    const api = await mockApi(page, {});
    await page.goto('/patients/p-tariq?tab=reported');
    await expect(page.getByRole('heading', { name: 'User-reported data', level: 2 })).toBeVisible();
    await expect(page.getByRole('img', { name: /Sleep, last 14 nights/ })).toBeVisible();
    for (const title of ['Nutrition profile', 'Lifestyle profile', 'Work and occupational', 'Sleep', 'Fitness and activity', 'Wellness and mood']) {
      await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: /^Symptoms/ }).click();
    await expect(page.getByText('Thigh muscle aches')).toBeVisible();
    await expect(page.getByText('Breakfast').first()).toBeHidden();
    await expectAccessible(page);
    expect(api.unmatched).toEqual([]);
  });

  test('precision workspace: patient sub-tabs, ranked routes and click-through literature', async ({ page }) => {
    const api = await mockApi(page, {});
    await page.goto('/precision?patient=p-noura');
    const first = page.locator('.cx-route').first();
    await expect(first).toContainText('Stop the estrogen-containing pill');
    await first.click();
    await expect(page).toHaveURL(/route=nh-contraception/);
    const detail = page.getByRole('region', { name: /Stop the estrogen-containing pill/ });
    await expect(detail.getByRole('heading', { name: 'Why it applies to Noura' })).toBeVisible();
    await expect(detail.getByRole('heading', { name: /Why it is ranked #1/ })).toBeVisible();
    await expect(detail.getByText('U.S. Medical Eligibility Criteria for Contraceptive Use, 2024')).toBeVisible();
    await page.getByRole('button', { name: /Robert Hale/ }).click();
    await expect(page.locator('.cx-route').first()).toContainText('Stop ibuprofen, ginkgo and turmeric');
    await expectAccessible(page);
    expect(api.unmatched).toEqual([]);
  });

  test('interaction checker: add a candidate and toggle a current medicine', async ({ page }) => {
    await mockApi(page, {});
    await page.goto('/precision?patient=p-eleni&view=interactions');
    await page.selectOption('#ix-add', 'st_johns_wort');
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    const pair = page.getByRole('button', { name: /Sertraline \+ St John’s wort/ });
    await expect(pair).toBeVisible();
    await expect(page.locator('.cx-sev--major').first()).toBeVisible();
    await page.getByRole('button', { name: 'Sertraline: included in check' }).click();
    await expect(pair).toBeHidden();
    await expectAccessible(page);
  });

  test('synthesis picture lists sources and links to routes', async ({ page }) => {
    await mockApi(page, {});
    await page.goto('/precision?patient=p-robert&view=synthesis');
    for (const label of ['Blood work & INR', 'DNA (pharmacogenomics)', 'Nutrition profile', 'Sleep', 'Work & occupational']) {
      await expect(page.getByRole('region', { name: label })).toBeVisible();
    }
    await page.getByRole('region', { name: 'Sleep' }).getByRole('button', { name: '#4' }).click();
    await expect(page).toHaveURL(/route=rh-osa/);
    await expectAccessible(page);
  });

  test('Cindy page answers from the record with sources', async ({ page }) => {
    const api = await mockApi(page, {});
    await page.goto('/cindy?patient=p-eleni');
    await page.getByLabel('Message Cindy').fill('Can she take St John’s wort?');
    await page.getByRole('button', { name: 'Send' }).click();
    const log = page.getByRole('log');
    await expect(log).toContainText('Sertraline + St John’s wort');
    await expect(log.getByText('Interaction checker')).toBeVisible();
    await expectAccessible(page);
    expect(api.unmatched).toEqual([]);
  });

  test('Cindy dock follows the patient on screen and minimises', async ({ page }) => {
    await mockApi(page, {});
    await page.goto('/patients/p-robert');
    await page.locator('.vx-dock-bar').click();
    const dock = page.getByRole('dialog', { name: 'Cindy' });
    await expect(dock.getByLabel('Patient context')).toHaveValue('p-robert');
    await dock.getByRole('button', { name: /Summarise Robert/ }).click();
    await expect(dock.getByRole('log')).toContainText('Robert Hale');
    await expectAccessible(page);
    await dock.getByRole('button', { name: 'Minimise Cindy' }).click();
    await expect(page.locator('.vx-dock-bar')).toBeVisible();
  });

  test('settings persist and can hide the Cindy bar', async ({ page }) => {
    await mockApi(page, {});
    await page.goto('/settings');
    await expect(page.getByText('Dr. Adel Mansour').first()).toBeVisible();
    await page.getByRole('switch', { name: 'Show the Cindy bar on every page' }).click();
    await expect(page.locator('.vx-dock-bar')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('switch', { name: 'Show the Cindy bar on every page' })).toHaveAttribute('aria-checked', 'false');
    await expectAccessible(page);
  });

  test('cohort screens are accessible in Arabic', async ({ page }) => {
    await setLocale(page, 'ar');
    await mockApi(page, {});
    await page.goto('/patients/p-noura?tab=reported');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { name: 'بيانات يُدخلها المريض', level: 2 })).toBeVisible();
    await expectAccessible(page);
    await page.goto('/precision?patient=p-noura');
    await expect(page.getByRole('heading', { name: 'مسارات الدقة' })).toBeVisible();
    await expectAccessible(page);
  });
});
