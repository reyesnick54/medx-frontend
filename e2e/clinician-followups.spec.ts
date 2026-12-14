import { expect, test } from '@playwright/test';
import inboxFixture from '../apps/clinician/src/features/followups/__fixtures__/inbox.json';
import imagingEpisodeFixture from '../apps/clinician/src/features/followups/__fixtures__/imaging-episode.json';
import imagingSearchFixture from '../apps/clinician/src/features/followups/__fixtures__/imaging-search.json';
import obligationFixture from '../apps/clinician/src/features/followups/__fixtures__/obligation.json';
import ohifAllowedFixture from '../apps/clinician/src/features/followups/__fixtures__/ohif-handoff-allowed.json';
import ohifBlockedFixture from '../apps/clinician/src/features/followups/__fixtures__/ohif-handoff-blocked.json';
import summaryDraftFixture from '../apps/clinician/src/features/followups/__fixtures__/summary-draft-create.json';
import summaryPreviewFixture from '../apps/clinician/src/features/followups/__fixtures__/summary-preview.json';
import teamInboxFixture from '../apps/clinician/src/features/followups/__fixtures__/team-inbox.json';
import { chartHandlers } from './mocks/chart';
import { expectAccessible, mockApi, setLocale } from './helpers';

function followUpHandlers(overrides: Record<string, { status?: number; json: unknown } | ((url: URL, req: import('@playwright/test').Request) => { status?: number; json: unknown })> = {}) {
  return {
    'GET /api/medx/workflow/follow-up/inbox': (url: URL) => {
      const overdue = url.searchParams.get('overdue_only') === 'true';
      if (overdue) {
        return {
          json: {
            ...inboxFixture,
            items: inboxFixture.items.filter((i) => i.is_overdue),
            totals: { ...inboxFixture.totals, count: 1, open: 1, pending_transfer: 0, overdue: 1 },
          },
        };
      }
      const patient = url.searchParams.get('patient_id');
      if (patient) {
        return {
          json: {
            ...inboxFixture,
            items: inboxFixture.items.filter((i) => i.patient_id === patient),
            totals: { ...inboxFixture.totals, count: 1, open: 1, pending_transfer: 0, overdue: 1 },
          },
        };
      }
      return { json: inboxFixture };
    },
    'GET /api/medx/workflow/follow-up/team-inbox': { json: teamInboxFixture },
    'GET /api/medx/workflow/follow-up/obligations/:obligationId': { json: obligationFixture },
    'POST /api/medx/workflow/follow-up/summary-export/drafts': { json: summaryDraftFixture },
    'GET /api/medx/workflow/follow-up/summary-export/drafts/:draftId/preview': { json: summaryPreviewFixture },
    'POST /api/medx/workflow/imaging/interop/dicomweb/studies/search': { json: imagingSearchFixture },
    'GET /api/medx/workflow/operational/imaging/episodes/:episodeId': { json: imagingEpisodeFixture },
    ...overrides,
  };
}

test.describe('clinician follow-ups inbox', () => {
  test('tabs, table, and accessibility', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, followUpHandlers());
    await page.goto('/follow-ups');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Follow-ups');
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(3);
    await page.getByRole('tab', { name: 'Team' }).click();
    await expect(page.getByText('Team coverage — lung nodule follow-up')).toBeVisible();
    await page.getByRole('tab', { name: 'Overdue' }).click();
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(2);
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('Arabic inbox is accessible', async ({ page }) => {
    await setLocale(page, 'ar');
    const { unmatched } = await mockApi(page, followUpHandlers());
    await page.goto('/follow-ups');
    await expectAccessible(page);
    expect(unmatched).toEqual([]);
  });
});

test.describe('clinician follow-up obligation', () => {
  test('closing requires attestation and sends expected_revision', async ({ page }) => {
    await setLocale(page, 'en');
    let actionBody: unknown;
    const { unmatched } = await mockApi(page, {
      ...followUpHandlers(),
      'POST /api/medx/workflow/follow-up/actions': (_url, req) => {
        actionBody = JSON.parse(req.postData() ?? '{}');
        return { json: { ok: true, obligation: { status: 'closed' } } };
      },
    });
    await page.goto('/follow-ups/obl-synth-001');
    const close = page.getByRole('button', { name: 'Close obligation' });
    await expect(close).toBeDisabled();
    await page.getByRole('checkbox', { name: /I attest that closure evidence/ }).check();
    await close.click();
    await expect(page).toHaveURL(/\/follow-ups$/);
    expect(actionBody).toMatchObject({
      action: 'close',
      obligation_id: 'obl-synth-001',
      expected_revision: 3,
      result_id: 'result-synth-001',
      result_version: 1,
      review_id: 'review-synth-001',
    });
    expect(unmatched).toEqual([]);
  });

  test('409 shows reload message', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      ...followUpHandlers(),
      'POST /api/medx/workflow/follow-up/actions': { status: 409, json: { detail: { error: 'RevisionMismatchError' } } },
    });
    await page.goto('/follow-ups/obl-synth-001');
    await page.getByRole('checkbox', { name: /I attest that closure evidence/ }).check();
    await page.getByRole('button', { name: 'Close obligation' }).click();
    await expect(page.getByRole('alert')).toHaveText('This item changed — reload');
    expect(unmatched).toEqual([]);
  });

  test('summary draft, preview, approve', async ({ page }) => {
    await setLocale(page, 'en');
  let approveBody: unknown;
    const { unmatched } = await mockApi(page, {
      ...followUpHandlers(),
      'POST /api/medx/workflow/follow-up/summary-export/drafts/:draftId/approve': (_url, req) => {
        approveBody = JSON.parse(req.postData() ?? '{}');
        return { json: { approval: { approval_id: 'appr-1' }, draft: { state: 'approved' } } };
      },
    });
    await page.goto('/follow-ups/obl-synth-001');
    await page.getByRole('link', { name: 'Draft summary for the referring clinician' }).click();
    await expect(page.locator('.mx-draft')).toContainText('DRAFT');
    await expect(page.getByText('Stable lung nodule')).toBeVisible();
    await page.getByRole('checkbox', { name: /I attest this export summary/ }).check();
    await page.getByRole('button', { name: 'Approve summary export' }).click();
    await expect(page.getByText('Approve summary export')).toBeVisible();
    expect(approveBody).toMatchObject({
      draft_version: 1,
      case_id: 'case-synthetic-demo',
      case_checkpoint_id: 'cp-synthetic-01',
      destination_id: 'site-synthetic-hospital-01',
    });
    await expect(page.getByRole('button', { name: 'Send to hospital' })).toBeDisabled();
    expect(unmatched).toEqual([]);
  });
});

test.describe('clinician follow-ups imaging', () => {
  test('lists studies and opens allow-listed viewer', async ({ page, context }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      ...chartHandlers(),
      ...followUpHandlers(),
      'POST /api/medx/workflow/imaging/interop/ohif/handoff': {
        json: {
          ...ohifAllowedFixture,
          viewer_base_url: 'http://localhost:4173',
          viewer_url:
            'http://localhost:4173/viewer?StudyInstanceUIDs=1.2.840.113619.2.55.3.123456789012345678901234567890',
        },
      },
    });
    const popupPromise = context.waitForEvent('page');
    await page.goto('/patients/synthetic-73475cb40a56');
    await page.getByRole('tab', { name: 'Follow-ups and imaging' }).click();
    await expect(page.getByText('Chest CT surveillance (synthetic)')).toBeVisible();
    await expect(page.getByText('Synthetic CT surveillance episode')).toBeVisible();
    await page.getByRole('link', { name: 'Open in viewer' }).click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    expect(popup.url()).toContain('/viewer');
    expect(popup.url()).not.toContain('evil.example');
    expect(unmatched).toEqual([]);
  });

  test('does not open non-allow-listed viewer host', async ({ page, context }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      ...chartHandlers(),
      ...followUpHandlers(),
      'POST /api/medx/workflow/imaging/interop/ohif/handoff': { json: ohifBlockedFixture },
    });
    context.on('page', () => {
      throw new Error('unexpected navigation to new page');
    });
    await page.goto('/patients/synthetic-73475cb40a56');
    await page.getByRole('tab', { name: 'Follow-ups and imaging' }).click();
    await page.getByRole('link', { name: 'Open in viewer' }).click();
    await expect(page.getByText('evil.example')).toBeVisible();
    expect(unmatched).toEqual([]);
  });
});