// Shared API mocks for the patient chart, used by every spec that opens a chart page.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const fx = (name: string) => JSON.parse(readFileSync(join(process.cwd(), 'apps/clinician/src/features/chart/__fixtures__', name), 'utf8'));

export const CHART_PATIENT_ID = 'synthetic-73475cb40a56';

export function chartHandlers(overrides: Record<string, { status?: number; json: unknown }> = {}) {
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

