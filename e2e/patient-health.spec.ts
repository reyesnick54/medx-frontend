import { expect, test } from '@playwright/test';
import culturalFoods from '../apps/patient/src/features/health/__fixtures__/cultural-foods.json';
import medicationsFixture from '../apps/patient/src/features/health/__fixtures__/medications.json';
import releasedFixture from '../apps/patient/src/features/health/__fixtures__/released.json';
import timelineSeed from '../apps/patient/src/features/health/__fixtures__/timeline.json';
import { expectAccessible, mockApi, setLocale } from './helpers';

const PATIENT_ID = 'urn:medx:internal:patient:verified-001';

function healthHandlers(opts?: { lifestyleFails?: boolean }) {
  let timeline = structuredClone(timelineSeed);
  let lifestylePosts = 0;
  return {
    'GET /api/medx/workflow/patient-companion/demo/session': {
      json: { patient_id: PATIENT_ID, synthetic: true, language_preference: 'en' },
    },
    'GET /api/medx/me': {
      json: { patient_id: PATIENT_ID, synthetic: true, language_preference: 'en' },
    },
    // Live since S3M-Core MX-54 (session-scoped; no patient id parameter).
    'GET /api/medx/me/medications': { json: medicationsFixture },
    'GET /api/medx/me/released': { json: releasedFixture },
    'GET /api/medx/patient-inputs/cultural-foods': { json: culturalFoods },
    'GET /api/medx/patient-inputs/timeline/:patientId': () => ({ json: timeline }),
    'POST /api/medx/patient-inputs/lifestyle': (_url: URL, req: import('@playwright/test').Request) => {
      lifestylePosts += 1;
      if (opts?.lifestyleFails && lifestylePosts === 1) {
        return { status: 422, json: { detail: 'schema_type_not_allowed_for_category:activity' } };
      }
      const body = JSON.parse(req.postData() ?? '{}') as {
        payload?: { kind?: string; systolic?: number; diastolic?: number; value?: number; value_kg?: number };
        provenance?: { measured_at?: string };
      };
      const measured = body.provenance?.measured_at ?? new Date().toISOString();
      const kind = body.payload?.kind;
      if (kind === 'blood_pressure') {
        timeline.events.unshift({
          occurred_at: measured,
          type: 'patient_input_lifestyle',
          label: `Blood pressure ${body.payload?.systolic}/${body.payload?.diastolic} mmHg`,
          reference: `life-e2e-${lifestylePosts}`,
          measure: { kind: 'blood_pressure', value: body.payload?.systolic ?? 0, secondary: body.payload?.diastolic, unit: 'mmHg' },
        });
      }
      return { json: { entry_id: `life-e2e-${lifestylePosts}`, synthetic: true } };
    },
    'POST /api/medx/patient-inputs/pro': (_url: URL, req: import('@playwright/test').Request) => {
      const body = JSON.parse(req.postData() ?? '{}') as { patient_id?: string; provenance?: { measured_at?: string } };
      expect(body.patient_id).toBe(PATIENT_ID);
      timeline.events.unshift({
        occurred_at: body.provenance?.measured_at ?? new Date().toISOString(),
        type: 'patient_input_pro',
        label: 'Symptom logged',
        reference: 'pro-e2e-1',
        measure: { kind: 'symptom', value: 3 },
      });
      return { json: { entry_id: 'pro-e2e-1' } };
    },
    'POST /api/medx/patient-inputs/supplements': {
      json: { entry_id: 'sup-e2e-1' },
    },
    'POST /api/medx/patient-inputs/meals/json': {
      json: { entry_id: 'meal-e2e-1' },
    },
  };
}

test.describe('patient health — medications', () => {
  test('shows the reconciled medicine list from the live endpoint', async ({ page }) => {
    await setLocale(page, 'en');
    const handlers = healthHandlers();
    const { unmatched } = await mockApi(page, handlers);
    await page.goto('/patient/medications');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your medicines');
    await expect(page.getByText('Metformin')).toBeVisible();
    await expect(page.getByText(/Last checked by your care team/)).toBeVisible();
    await expect(page.getByText('Demo data')).toHaveCount(0);
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });
});

test.describe('patient health — results', () => {
  test('groups results by date newest first', async ({ page }) => {
    await setLocale(page, 'en');
    const handlers = healthHandlers();
    const { unmatched } = await mockApi(page, handlers);
    await page.goto('/patient/results');
    const headings = page.getByRole('heading', { level: 2 });
    await expect(headings.first()).toContainText('December 2026');
    await expect(page.getByText('HbA1c')).toBeVisible();
    await expect(page.getByRole('main')).toContainText(/higher than the usual range/);
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });
});

test.describe('patient health — care plan', () => {
  test('shows only released care content without tier-5 evidence', async ({ page }) => {
    await setLocale(page, 'en');
    const handlers = healthHandlers();
    const { unmatched } = await mockApi(page, handlers);
    await page.goto('/patient/care-plan');
    await expect(page.getByText('Diabetes and heart health plan')).toBeVisible();
    await expect(page.getByText('Should not appear')).toHaveCount(0);
    await expect(page.getByText('Draft education')).toHaveCount(0);
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });
});

test.describe('patient health — readings', () => {
  test('logs blood pressure with session patient id and shows validation errors', async ({ page }) => {
    await setLocale(page, 'en');
    let lifestyleBody: unknown;
    const handlers = healthHandlers({ lifestyleFails: true });
    const { unmatched } = await mockApi(page, {
      ...handlers,
      'POST /api/medx/patient-inputs/lifestyle': (url, req) => {
        lifestyleBody = JSON.parse(req.postData() ?? '{}');
        return handlers['POST /api/medx/patient-inputs/lifestyle'](url, req);
      },
    });
    await page.goto('/patient/readings');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'schema_type_not_allowed' })).toBeVisible();
    expect((lifestyleBody as { patient_id?: string }).patient_id).toBe(PATIENT_ID);

    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('main')).toContainText('Blood pressure 128/82 mmHg');
    expect(unmatched).toEqual([]);
    await expectAccessible(page);
  });

  test('Arabic readings at phone width', async ({ page }) => {
    await setLocale(page, 'ar');
    const handlers = healthHandlers();
    const { unmatched } = await mockApi(page, handlers);
    await page.goto('/patient/readings');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('تسجيل قراءة');
    await expectAccessible(page);
    expect(unmatched).toEqual([]);
  });
});