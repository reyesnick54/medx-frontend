import { expect, test } from '@playwright/test';
import avsArPreview from '../apps/clinician/src/features/telehealth/__fixtures__/avs-ar-preview.json';
import avsEn from '../apps/clinician/src/features/telehealth/__fixtures__/avs-en.json';
import avsEnSigned from '../apps/clinician/src/features/telehealth/__fixtures__/avs-en-signed.json';
import briefFixture from '../apps/clinician/src/features/telehealth/__fixtures__/brief.json';
import complianceFixture from '../apps/clinician/src/features/telehealth/__fixtures__/compliance.json';
import joinTokenFixture from '../apps/clinician/src/features/telehealth/__fixtures__/join-token.json';
import noteFixture from '../apps/clinician/src/features/telehealth/__fixtures__/note.json';
import noteSignedFixture from '../apps/clinician/src/features/telehealth/__fixtures__/note-signed.json';
import transcribeFixture from '../apps/clinician/src/features/telehealth/__fixtures__/transcribe.json';
import visitFixture from '../apps/clinician/src/features/telehealth/__fixtures__/visit.json';
import worklistFixture from '../apps/clinician/src/features/telehealth/__fixtures__/worklist.json';
import { expectAccessible, mockApi, setLocale } from './helpers';

async function mockMediaDevices(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    const track = { stop: () => undefined, enabled: true };
    const stream = {
      getTracks: () => [track],
      getVideoTracks: () => [track],
      getAudioTracks: () => [track],
    } as unknown as MediaStream;
    const nav = navigator as Navigator & { mediaDevices?: MediaDevices };
    if (!nav.mediaDevices) {
      Object.defineProperty(nav, 'mediaDevices', { value: {}, configurable: true });
    }
    nav.mediaDevices!.getUserMedia = async () => stream;
  });
}

const sessionHandler = {
  'GET /api/medical/identity/session': {
    json: {
      user: { id: 'clin-lh-001', display_name: 'Dr. Layla Haddad', roles: ['clinician'], capabilities: [] },
    },
  },
};

function telehealthHandlers(
  overrides: Record<
    string,
    { status?: number; json: unknown } | ((url: URL, req: import('@playwright/test').Request) => { status?: number; json: unknown })
  > = {},
) {
  let noteDrafted = false;
  let noteSigned = false;
  let avsSigned = false;
  let avsReleased = false;
  let visit = { ...visitFixture };
  return {
    ...sessionHandler,
    'GET /api/medx/scheduling/worklist': { json: worklistFixture },
    'GET /api/medx/workflow/telehealth/visits/:visitId': { json: visit },
    'POST /api/medx/workflow/telehealth/visits/:visitId/brief': { json: briefFixture },
    'POST /api/medx/workflow/telehealth/compliance/evaluate': { json: complianceFixture },
    'POST /api/medx/workflow/telehealth/visits/:visitId/join-token': { json: joinTokenFixture },
    'POST /api/medx/workflow/telehealth/visits/:visitId/recording/start': {
      json: { visit_id: visit.visit_id, recording_enabled: true },
    },
    'GET /api/medx/workflow/telehealth/visits/:visitId/ambient/note': () => {
      if (!noteDrafted && !noteSigned) return { status: 404, json: { detail: 'visit_note_not_found' } };
      return { json: noteSigned ? noteSignedFixture : noteFixture };
    },
    'POST /api/medx/workflow/telehealth/visits/:visitId/ambient/transcribe': () => {
      noteDrafted = true;
      return { json: transcribeFixture };
    },
    'POST /api/medx/workflow/telehealth/visits/:visitId/ambient/note/edit': (_url: URL, req: import('@playwright/test').Request) => {
      const body = JSON.parse(req.postData() ?? '{}') as { edits?: Record<string, string> };
      return { json: { ...noteFixture, clinician_edits: body.edits ?? {} } };
    },
    'POST /api/medx/workflow/telehealth/visits/:visitId/ambient/note/sign-off': (_url: URL, req: import('@playwright/test').Request) => {
      const body = JSON.parse(req.postData() ?? '{}');
      expect(body).toMatchObject({ clinician_id: 'clin-lh-001' });
      noteSigned = true;
      return { json: noteSignedFixture };
    },
    'POST /api/medx/workflow/telehealth/visits/:visitId/avs/sign-off': (_url: URL, req: import('@playwright/test').Request) => {
      const body = JSON.parse(req.postData() ?? '{}');
      expect(body).toMatchObject({ clinician_id: 'clin-lh-001', locale: 'en' });
      avsSigned = true;
      return { json: avsEnSigned };
    },
    'POST /api/medx/workflow/telehealth/visits/:visitId/avs/release': (url: URL) => {
      expect(avsSigned).toBe(true);
      avsReleased = true;
      const locale = url.searchParams.get('locale') ?? 'en';
      return { json: locale === 'ar' ? { ...avsArPreview, released_at: '2026-12-13T11:00:00Z' } : { ...avsEnSigned, released_at: '2026-12-13T11:00:00Z' } };
    },
    'POST /api/medx/workflow/telehealth/visits/:visitId/complete': () => {
      visit = { ...visit, status: 'completed' };
      return { json: { visit, after_visit_drafts: [avsEn, avsArPreview] } };
    },
    ...overrides,
  };
}

test.describe('clinician telehealth list', () => {
  test('shows telehealth rows from worklist', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, telehealthHandlers());
    await page.goto('/telehealth');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Telehealth');
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(3);
    await expect(page.getByRole('link', { name: 'Open room' }).first()).toHaveAttribute('href', /telehealth\/visit-synth-th-001/);
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('Arabic list is accessible', async ({ page }) => {
    await setLocale(page, 'ar');
    const { unmatched } = await mockApi(page, telehealthHandlers());
    await page.goto('/telehealth');
    await expectAccessible(page);
    expect(unmatched).toEqual([]);
  });
});

test.describe('clinician telehealth room', () => {
  test('before, during, after flow with gated sign-off and release', async ({ page, context }) => {
    await setLocale(page, 'en');
    await mockMediaDevices(page);
    await context.grantPermissions(['camera', 'microphone']);
    const { unmatched } = await mockApi(page, telehealthHandlers());
    await page.goto('/telehealth/visit-synth-th-001');
    await expect(page.getByText('DRAFT — clinician review required').first()).toBeVisible();
    await page.getByRole('checkbox', { name: /I confirm camera and microphone/ }).check();
    await page.getByRole('button', { name: 'Join visit' }).click();
    await expect(page.getByText(/Simulated video/)).toBeVisible();
    await page.getByRole('tab', { name: 'After' }).click();
    await page.getByRole('button', { name: 'Transcribe and draft note' }).click();
    await page.getByRole('checkbox', { name: /I have reviewed this ambient note/ }).check();
    await page.getByRole('button', { name: 'Sign note' }).click();
    await expect(page.getByText('Note signed')).toBeVisible();
    await page.getByRole('checkbox', { name: /I attest this after-visit summary/ }).check();
    const release = page.getByRole('button', { name: 'Release to patient' });
    await expect(release).toBeDisabled();
    await page.getByRole('button', { name: 'Sign after-visit summary' }).click();
    await expect(release).toBeEnabled();
    await release.click();
    await expect(page.getByText('Released to patient')).toBeVisible();
    await page.getByRole('button', { name: 'Complete visit' }).click();
    await expect(page.getByText('Visit completed')).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('recording blocked without consent', async ({ page, context }) => {
    await setLocale(page, 'en');
    await mockMediaDevices(page);
    await context.grantPermissions(['camera', 'microphone']);
    const visitNoConsent = { ...visitFixture, consents: { recording_treatment: false } };
    const { unmatched } = await mockApi(page, {
      ...telehealthHandlers(),
      'GET /api/medx/workflow/telehealth/visits/:visitId': { json: visitNoConsent },
    });
    await page.goto('/telehealth/visit-synth-th-001');
    await page.getByRole('checkbox', { name: /I confirm camera and microphone/ }).check();
    await page.getByRole('button', { name: 'Join visit' }).click();
    await expect(page.getByRole('button', { name: 'Start ambient capture' })).toBeDisabled();
    expect(unmatched).toEqual([]);
  });
});