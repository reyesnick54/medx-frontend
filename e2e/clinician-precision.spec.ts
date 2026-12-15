import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { expectAccessible, mockApi, setLocale } from './helpers';

const fixtureDir = join(process.cwd(), 'apps/clinician/src/features/precision/__fixtures__');
const load = (name: string) => JSON.parse(readFileSync(join(fixtureDir, name), 'utf8'));

const defaultCase = load('default-case.json');
const clinicianView = load('clinician-view.json');
const routeDimensions = load('route-dimensions.json');
const patientView = load('patient-view.json');
const patientRelease = load('patient-release.json');

const CASE_ID = defaultCase.case_id as string;

function precisionHandlers(extra: Record<string, { status?: number; json: unknown }> = {}) {
  return {
    'GET /api/medical/precision/cases/default': { json: defaultCase },
    [`GET /api/medical/precision/cases/${CASE_ID}/clinician`]: { json: clinicianView },
    [`GET /api/medical/precision/cases/${CASE_ID}/routes/route-low-dose-rosuva/dimensions`]: { json: routeDimensions },
    [`GET /api/medical/precision/cases/${CASE_ID}/patient`]: { json: patientView },
    'POST /api/medical/precision/cases/:caseId/patient-release': { json: patientRelease },
    ...extra,
  };
}

test.describe('clinician precision engine', () => {
  test('redirects default case, loads routes and dimensions, releases after approval', async ({ page }) => {
    await setLocale(page, 'en');
    let releasePosts = 0;
    const { unmatched } = await mockApi(page, {
      ...precisionHandlers(),
      'POST /api/medical/precision/cases/:caseId/patient-release': () => {
        releasePosts += 1;
        return { json: patientRelease };
      },
    });

    await page.goto('/precision/engine');
    await expect(page).toHaveURL(`/precision/${CASE_ID}`);
    await expect(page.getByRole('button', { name: 'Rosuvastatin 5 mg + enhanced monitoring' })).toBeVisible();
    await expect(page.getByText('DO NOT USE')).toBeVisible();
    await page.getByRole('button', { name: 'Rosuvastatin 5 mg + enhanced monitoring' }).click();
    await expect(page.getByText('efficacy')).toBeVisible();
    await expect(page.getByText('Synthetic LABEL excerpt')).toBeVisible();

    const release = page.getByRole('button', { name: 'Release plain-language summary to patient' });
    await expect(release).toHaveCount(0);
    await page.getByRole('checkbox', { name: /I have reviewed/ }).check();
    await page.getByRole('button', { name: 'Approve route' }).click();
    await expect(release).toBeVisible();
    await expect(release).toBeEnabled();
    await page.getByRole('button', { name: 'Preview patient summary' }).click();
    await expect(page.getByRole('dialog')).toContainText('Your care team is comparing cholesterol medicine options');
    await page.getByRole('button', { name: 'Close' }).click();
    await release.click();
    await expect(page.getByText(/Released by Dr\. Layla Haddad/)).toBeVisible();
    await expect(release).toHaveCount(0);
    expect(releasePosts).toBe(1);
    await expect(page.getByRole('status')).toHaveCount(0);
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('release failure keeps draft banner', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      ...precisionHandlers(),
      'POST /api/medical/precision/cases/:caseId/patient-release': { status: 500, json: { detail: 'release_failed' } },
    });
    await page.goto(`/precision/${CASE_ID}`);
    await page.getByRole('checkbox', { name: /I have reviewed/ }).check();
    await page.getByRole('button', { name: 'Approve route' }).click();
    await page.getByRole('button', { name: 'Release plain-language summary to patient' }).click();
    await expect(page.getByRole('status')).toContainText('DRAFT');
    expect(unmatched).toEqual([]);
  });

  test('axe clean in Arabic', async ({ page }) => {
    await setLocale(page, 'ar');
    const { unmatched } = await mockApi(page, precisionHandlers());
    await page.goto(`/precision/${CASE_ID}`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByText('Other / not listed')).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });
});