import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { expectAccessible, mockApi, setLocale } from './helpers';

const fx = (name: string) => JSON.parse(readFileSync(join(process.cwd(), 'apps/clinician/src/features/chart/__fixtures__', name), 'utf8'));

const PATIENT_ID = 'synthetic-73475cb40a56';

function chartHandlers(overrides: Record<string, { status?: number; json: unknown }> = {}) {
  const changesAfterRead = structuredClone(fx('changes.json'));
  return {
    'POST /api/medx/patient360': { json: fx('patient360.json') },
    'GET /api/medx/patient360/demo': { json: fx('patient360.json') },
    'GET /api/medx/workflow/patients/:patientId/changes': {
      json: changesAfterRead,
    },
    'GET /api/medx/workflow/patients/:patientId/personal-baseline': (url: URL) => {
      const code = url.searchParams.get('measurement_code');
      if (code === '2160-0') return { json: fx('baseline-2160.json') };
      return { json: fx('baseline-4548.json') };
    },
    'POST /api/medx/workflow/patients/:patientId/changes/read_checkpoint': {
      json: fx('read-checkpoint.json'),
    },
    'GET /api/medx/care-plans/patient/:patientId': { json: fx('care-plans.json') },
    ...overrides,
  };
}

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
    const { unmatched } = await mockApi(page, chartHandlers());
    await page.goto(`/patients/${PATIENT_ID}?tab=medications`);
    await expect(page.getByRole('tab', { name: 'Medications', selected: true })).toBeVisible();
    await expect(page.getByText('Medications, interactions and pharmacogenomics')).toBeVisible();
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