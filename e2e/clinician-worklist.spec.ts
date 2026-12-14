import { expect, test } from '@playwright/test';
import reviewQueueFixture from '../apps/clinician/src/features/worklist/__fixtures__/review-queue.json';
import worklistFixture from '../apps/clinician/src/features/worklist/__fixtures__/worklist.json';
import { expectAccessible, mockApi, setLocale } from './helpers';

const emptyQueue = { tenant_id: 'tenant-synthetic', queue: [], synthetic_only: true, human_review_required: true };

test.describe('clinician worklist', () => {
  test.beforeEach(async ({ page }) => {
    await setLocale(page, 'en');
    await mockApi(page, {
      'GET /api/medx/workflow/review/queue': { json: emptyQueue },
      // Live endpoint since S3M-Core MX-53; the fixture follows its contract.
      'GET /api/medx/scheduling/worklist': { json: worklistFixture },
    });
  });

  test('worklist renders, filters, and is accessible', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good morning, Dr. Haddad');
    await expect(page.getByText('Demo schedule')).toHaveCount(0);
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

  test('worklist in Arabic is accessible', async ({ page }) => {
    await setLocale(page, 'ar');
    await page.goto('/');
    await expectAccessible(page);
  });
});

test.describe('clinician approvals queue', () => {
  test('lists mocked queue grouped', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      'GET /api/medx/workflow/review/queue': { json: reviewQueueFixture },
    });
    await page.goto('/approvals');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Approvals queue');
    await expect(page.getByText('Route decisions')).toBeVisible();
    await expect(page.getByText('Findings')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Review' }).first()).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('approving a route decision posts expected body and returns to list', async ({ page }) => {
    await setLocale(page, 'en');
    let reviewBody: unknown;
    const { unmatched } = await mockApi(page, {
      'GET /api/medx/workflow/review/queue': { json: reviewQueueFixture },
      'POST /api/medx/workflow/route-decisions/:routeDecisionId/review': (url, req) => {
        reviewBody = JSON.parse(req.postData() ?? '{}');
        return { json: { ok: true } };
      },
    });
    await page.goto('/approvals/rq-route-1');
    await expect(page.getByRole('status')).toContainText('DRAFT — clinician review required');
    const approve = page.getByRole('button', { name: 'Approve route' });
    await expect(approve).toBeDisabled();
    await page.getByRole('checkbox', { name: /I have reviewed/ }).check();
    await approve.click();
    await expect(page).toHaveURL(/\/approvals$/);
    expect(reviewBody).toEqual({
      action: 'accept',
      expected_evidence_revision_id: 'ev-rev-2026-12-13-a',
      expected_candidate_id: 'cand-glp1',
      expected_candidate_revision: 1,
      propose_follow_up: false,
    });
    expect(unmatched).toEqual([]);
  });

  test('409 on review shows reload message', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      'GET /api/medx/workflow/review/queue': { json: reviewQueueFixture },
      'POST /api/medx/workflow/route-decisions/:routeDecisionId/review': { status: 409, json: { detail: 'stale' } },
    });
    await page.goto('/approvals/rq-route-1');
    await page.getByRole('checkbox', { name: /I have reviewed/ }).check();
    await page.getByRole('button', { name: 'Approve route' }).click();
    await expect(page.getByRole('alert')).toHaveText('This item changed — reload');
    expect(unmatched).toEqual([]);
  });
});