import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { expectAccessible, mockApi, setLocale } from './helpers';
import { CHART_PATIENT_ID, chartHandlers } from './mocks/chart';
import { medicationsHandlers } from './mocks/medications';

const fx = (name: string) => JSON.parse(readFileSync(join(process.cwd(), 'apps/clinician/src/features/chart/__fixtures__', name), 'utf8'));
const PATIENT_ID = CHART_PATIENT_ID;

test.describe('clinician chart', () => {
  test('patient header and summary from mocked patient360', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, chartHandlers());
    await page.goto(`/patients/${PATIENT_ID}`);
    await expect(page.getByRole('heading', { name: 'Sam Demo42' })).toBeVisible();
    await expect(page.getByText('Penicillin')).toBeVisible();
    await expect(page.getByText('Latest results')).toBeVisible();
    await expect(page.getByText('What changed since you last looked')).toBeVisible();
    expect(unmatched).toEqual([]);
  });

  test('role denied shows forbidden state', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(
      page,
      chartHandlers({
        'POST /api/medx/patient360': { json: fx('role-denied.json') },
      }),
    );
    await page.goto(`/patients/${PATIENT_ID}`);
    await expect(page.getByRole('heading', { name: /Access not allowed/ })).toBeVisible();
    await expect(page.getByText('Forbidden')).toBeVisible();
    expect(unmatched).toEqual([]);
  });

  test('mark as read posts checkpoint and refetches changes', async ({ page }) => {
    await setLocale(page, 'en');
    let readPosts = 0;
    const handlers = chartHandlers();
    const baseChanges = fx('changes.json');
    await mockApi(page, {
      ...handlers,
      'POST /api/medx/workflow/patients/:patientId/changes/read_checkpoint': () => {
        readPosts += 1;
        return { json: fx('read-checkpoint.json') };
      },
      'GET /api/medx/workflow/patients/:patientId/changes': () => {
        if (readPosts > 0) {
          return { json: { ...baseChanges, groups: [], unread_event_count: 0 } };
        }
        return { json: baseChanges };
      },
    });
    await page.goto(`/patients/${PATIENT_ID}`);
    await page.getByRole('button', { name: 'Mark as read' }).click();
    await expect.poll(() => readPosts).toBe(1);
    await expect(page.getByText('No new changes in this brief.')).toBeVisible({ timeout: 5000 });
  });

  test('?tab=medications opens medications tab', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, { ...chartHandlers(), ...medicationsHandlers() });
    await page.goto(`/patients/${PATIENT_ID}?tab=medications`);
    await expect(page.getByRole('tab', { name: 'Medications', selected: true })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Canonical medication list' })).toBeVisible();
    expect(unmatched).toEqual([]);
  });

  test('accessible in English and Arabic', async ({ page }) => {
    const { unmatched } = await mockApi(page, chartHandlers());
    await setLocale(page, 'en');
    await page.goto(`/patients/${PATIENT_ID}`);
    await expectAccessible(page);
    await setLocale(page, 'ar');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expectAccessible(page);
    expect(unmatched).toEqual([]);
  });
});