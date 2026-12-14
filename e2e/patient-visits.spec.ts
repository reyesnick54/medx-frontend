import { expect, test } from '@playwright/test';
import upcomingFixture from '../apps/patient/src/features/visits/__fixtures__/appointments-upcoming.json';
import pastFixture from '../apps/patient/src/features/visits/__fixtures__/appointments-past.json';
import appointmentDetail from '../apps/patient/src/features/visits/__fixtures__/appointment-detail.json';
import patientSession from '../apps/patient/src/features/visits/__fixtures__/patient-session.json';
import releasedFixture from '../apps/patient/src/features/visits/__fixtures__/released.json';
import slotsFixture from '../apps/patient/src/features/visits/__fixtures__/slots-search.json';
import slotsEmpty from '../apps/patient/src/features/visits/__fixtures__/slots-empty.json';
import joinTokenFixture from '../apps/patient/src/features/visits/__fixtures__/join-token.json';
import remindersFixture from '../apps/patient/src/features/visits/__fixtures__/reminders-in-app.json';
import readingsFixture from '../apps/patient/src/features/visits/__fixtures__/readings-timeline.json';
import { expectAccessible, mockApi, setLocale } from './helpers';

test.use({
  permissions: ['camera', 'microphone'],
  launchOptions: {
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
});

const PATIENT_ID = patientSession.patient_id;

function patientHandlers(overrides: Record<string, Parameters<typeof mockApi>[1][string]> = {}) {
  return {
    'GET /api/medx/workflow/patient-companion/demo/session': { json: patientSession },
    'GET /api/medx/me': { json: patientSession },
    'GET /api/medx/me/appointments': (url: URL) => {
      const when = url.searchParams.get('when') ?? 'upcoming';
      return { json: when === 'past' ? pastFixture : upcomingFixture };
    },
    'GET /api/medx/me/released': { json: releasedFixture },
    'GET /api/medx/reminders/in-app/:patientId': { json: remindersFixture },
    'GET /api/medx/patient-inputs/timeline/:patientId': { json: readingsFixture },
    'GET /api/medx/scheduling/appointments/:appointmentId': { json: appointmentDetail },
    'POST /api/medx/scheduling/appointments/:appointmentId/cancel': { json: { status: 'cancelled' } },
    'POST /api/medx/scheduling/slots/search': { json: slotsFixture },
    'POST /api/medx/scheduling/appointments/book': { json: { ...appointmentDetail, appointment_id: 'appt-new' } },
    'POST /api/medx/scheduling/waitlist': { json: { entry_id: 'wl-1', status: 'active' } },
    'POST /api/medx/workflow/telehealth/visits/:visitId/previsit': { json: { visit_id: 'visit-synthetic-1214' } },
    'POST /api/medx/workflow/telehealth/consent/grant': { json: { status: 'granted' } },
    'POST /api/medx/workflow/telehealth/visits/:visitId/join-token': (url: URL, req: import('@playwright/test').Request) => {
      // MX-54: identity comes from the session, so the client must not send one.
      const body = JSON.parse(req.postData() ?? '{}') as { participant_identity?: string };
      expect(body.participant_identity).toBeUndefined();
      return { json: joinTokenFixture };
    },
    ...overrides,
  };
}

test.describe('patient home (visits feature)', () => {
  test('home in English: next visit, today, results, synthetic banner', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, patientHandlers());
    await page.goto('/patient/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good morning, Sara');
    await expect(page.getByRole('region', { name: 'Your next visit' })).toContainText('Dr. Layla Haddad');
    await expect(page.getByText('Synthetic demo — no real patient data')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('home in Arabic: right-to-left with Hijri date', async ({ page }) => {
    await setLocale(page, 'ar');
    const { unmatched } = await mockApi(page, patientHandlers());
    await page.goto('/patient/');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('صباح الخير، Sara');
    await expect(page.getByRole('paragraph').filter({ hasText: /رجب/ }).first()).toBeVisible();
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });
});

test.describe('patient visits', () => {
  test('list tabs and cancel calls scheduling API', async ({ page }) => {
    await setLocale(page, 'en');
    let cancelPath = '';
    const { unmatched } = await mockApi(page, {
      ...patientHandlers(),
      'POST /api/medx/scheduling/appointments/:appointmentId/cancel': (url: URL) => {
        cancelPath = url.pathname;
        return { json: { status: 'cancelled' } };
      },
    });
    await page.goto('/patient/visits');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Visits');
    await expect(page.getByText('Dr. Layla Haddad').first()).toBeVisible();
    await page.getByRole('tab', { name: 'Past' }).click();
    await expect(page.getByText('Completed')).toBeVisible();
    await page.getByRole('tab', { name: 'Upcoming' }).click();
    await page.getByRole('button', { name: 'Cancel' }).first().click();
    await page.getByRole('button', { name: 'Yes, cancel visit' }).click();
    expect(cancelPath).toContain('appt-2026-1214-0930');
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('booking happy path', async ({ page }) => {
    await setLocale(page, 'en');
    let bookBody: { patient_id?: string } = {};
    const { unmatched } = await mockApi(page, {
      ...patientHandlers(),
      'POST /api/medx/scheduling/appointments/book': (_url, req) => {
        bookBody = JSON.parse(req.postData() ?? '{}');
        return { json: { ...appointmentDetail, appointment_id: 'appt-new' } };
      },
    });
    await page.goto('/patient/visits/book');
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: 'Book this time' }).click();
    await expect(page.getByText('Visit booked')).toBeVisible();
    expect(bookBody.patient_id).toBe(PATIENT_ID);
    expect(unmatched).toEqual([]);
  });

  test('booking waitlist when no slots', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, {
      ...patientHandlers(),
      'POST /api/medx/scheduling/slots/search': { json: slotsEmpty },
    });
    await page.goto('/patient/visits/book');
    await page.getByRole('button', { name: 'Join the waitlist' }).click();
    await expect(page.getByText('On the waitlist')).toBeVisible();
    expect(unmatched).toEqual([]);
  });

  test('join flow through simulated room', async ({ page }) => {
    await setLocale(page, 'en');
    const { unmatched } = await mockApi(page, patientHandlers());
    await page.goto('/patient/visits/appt-2026-1214-0930/join');
    await page.locator('#previsit-chief_concern').fill('Follow-up on diabetes medicines');
    await page.locator('#previsit-symptoms').fill('None');
    await page.locator('#previsit-meds_today').fill('Yes');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('checkbox', { name: /I have read this and agree/ }).check();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Allow camera and microphone' }).click();
    await expect(page.getByText('Camera and microphone are working')).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Enter visit room' }).click();
    await expect(page.getByText(/simulated|not connected/i)).toBeVisible({ timeout: 15_000 });
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('Arabic visits list is accessible', async ({ page }) => {
    await setLocale(page, 'ar');
    const { unmatched } = await mockApi(page, patientHandlers());
    await page.goto('/patient/visits');
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });
});