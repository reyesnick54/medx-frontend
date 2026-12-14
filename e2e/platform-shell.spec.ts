import { expect, test } from '@playwright/test';
import { mockApi, setLocale } from './helpers';

// Platform checks for the Wave F2 feature folders. Owned by the platform, not by feature agents.
test.describe('feature folders', () => {
  test.beforeEach(async ({ page }) => setLocale(page, 'en'));

  for (const [path, heading] of [
    ['/patient/visits', 'Visits'],
    ['/patient/care-plan', 'Care plan'],
    ['/patient/settings', 'Settings'],
    ['/console/audit', 'Audit log'],
    ['/console/readiness', 'Readiness'],
    ['/telehealth', 'Telehealth'],
  ] as const) {
    test(`${path} renders its placeholder`, async ({ page }) => {
      await mockApi(page, {});
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    });
  }

  test('signed-in user replaces the demo persona', async ({ page }) => {
    await mockApi(page, {
      'GET /api/medical/identity/session': {
        json: { user: { id: 'u-1', display_name: 'Synthetic Clinician', roles: ['clinician'], capabilities: [] } },
      },
      'GET /api/medx/scheduling/worklist': { status: 503, json: { detail: 'down' } },
      'GET /api/medx/workflow/review/queue': { status: 503, json: { detail: 'down' } },
    });
    await page.goto('/');
    await expect(page.getByText('Synthetic Clinician')).toBeVisible();
  });
});
