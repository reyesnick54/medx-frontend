import { expect, test } from '@playwright/test';
import accessLogFixture from '../apps/patient/src/features/settings/__fixtures__/access-log.json';
import grantsFixture from '../apps/patient/src/features/settings/__fixtures__/grants.json';
import contributionsFixture from '../apps/patient/src/features/messages/__fixtures__/contributions.json';
import deliveriesFixture from '../apps/patient/src/features/messages/__fixtures__/deliveries.json';
import followUpHomeFixture from '../apps/patient/src/features/messages/__fixtures__/follow-up-home.json';
import inboxFixture from '../apps/patient/src/features/messages/__fixtures__/inbox.json';
import sessionFixture from '../apps/patient/src/features/messages/__fixtures__/session.json';
import { expectAccessible, mockApi, setLocale } from './helpers';

const PATIENT_ID = 'patient-demo-alex';

function patientHandlers(overrides: Record<string, { status?: number; json: unknown } | ((url: URL, req: import('@playwright/test').Request) => { status?: number; json: unknown })> = {}) {
  return {
    'GET /api/medx/workflow/patient-companion/demo/session': { json: sessionFixture },
    'GET /api/medx/me': { json: sessionFixture },
    'GET /api/medx/workflow/patient-companion/demo/messages/inbox': { json: inboxFixture },
    'GET /api/medx/workflow/patient-companion/follow-up/home': { json: followUpHomeFixture },
    'GET /api/medx/workflow/patient-companion/demo/messages/:messageId/deliveries': { json: deliveriesFixture },
    'GET /api/medx/workflow/patient-companion/demo/contributions': { json: contributionsFixture },
    'GET /api/medx/workflow/patient-companion/consent/grants': { json: grantsFixture },
    'GET /api/medx/workflow/patient-companion/consent/access-log': { json: accessLogFixture },
    'GET /api/medx/workflow/patient-companion/consent/strings': { json: { categories: 'Categories' } },
    'POST /api/medx/workflow/patient-companion/demo/messages/language-preference': { json: { preference: { language: 'ar' } } },
    'POST /api/medx/reminders/routine-windows': { json: { preference: { label: 'Evening' } } },
    'POST /api/medx/reminders/consent': { json: { grant: {} } },
    'POST /api/medx/workflow/patient-companion/consent/grants': { json: { grant: grantsFixture.grants[0] } },
    'POST /api/medx/workflow/patient-companion/consent/grants/:grantId/revoke': { json: { grant: { ...grantsFixture.grants[0], status: 'revoked' } } },
    'GET /api/medx/workflow/patient-companion/consent/grants/:grantId/fhir': {
      json: { resourceType: 'Consent', id: 'consent-synth-001', status: 'active' },
    },
    ...overrides,
  };
}

test.describe('patient messages', () => {
  test('inbox, detail, and care-team response with command_key', async ({ page }) => {
    await setLocale(page, 'en');
    let responseBody: unknown;
    let responseCount = 0;
    const { unmatched } = await mockApi(page, {
      ...patientHandlers(),
      'POST /api/medx/workflow/patient-companion/follow-up/requests/:requestId/responses': (_url, req) => {
        responseCount += 1;
        responseBody = JSON.parse(req.postData() ?? '{}');
        return { json: { response: { response_id: 'resp-1' }, obligation: { revision: 2 } } };
      },
    });
    await page.goto('/patient/messages');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Messages');
    await expect(page.getByRole('link', { name: /Unread/i })).toBeVisible();
    await page.getByRole('tab', { name: 'Requests' }).click();
    await page.getByLabel('Your answer').fill('Here is my blood sugar log summary for the week.');
    await page.getByRole('button', { name: 'Send answer' }).click();
    expect(responseBody).toMatchObject({
      patient_id: PATIENT_ID,
      body: 'Here is my blood sugar log summary for the week.',
    });
    expect((responseBody as { command_key?: string }).command_key).toBeTruthy();

    await page.getByRole('tab', { name: 'Messages' }).click();
    await page.getByRole('link', { name: /Unread/i }).first().click();
    await expect(page.getByText('Your care team checked your latest labs')).toBeVisible();

    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('Arabic locale, consent confirm, break-glass log, axe on phone', async ({ page }) => {
    await setLocale(page, 'ar');
    let langBody: unknown;
    const { unmatched } = await mockApi(page, {
      ...patientHandlers(),
      'POST /api/medx/workflow/patient-companion/demo/messages/language-preference': (_url, req) => {
        langBody = JSON.parse(req.postData() ?? '{}');
        return { json: { preference: { language: 'ar' } } };
      },
    });
    await page.setViewportSize({ width: 412, height: 900 });
    await page.goto('/patient/settings');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('الإعدادات');
    await page.getByRole('button', { name: 'العربية' }).click();
    expect(langBody).toEqual({ language: 'ar' });
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    await page.getByLabel('لمن هذا؟').fill('عيادة سينثيتك');
    await page.getByRole('button', { name: 'إضافة إذن مشاركة' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'تأكيد المشاركة' }).click();

    await expect(page.getByText('كسر الزجاج')).toBeVisible();

    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });
});