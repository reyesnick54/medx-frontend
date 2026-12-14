// Shared API mocks for the Medications tab (fixtures owned by the medications feature).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const fx = (name: string) => JSON.parse(readFileSync(join(process.cwd(), 'apps/clinician/src/features/medications/__fixtures__', name), 'utf8'));

export function medicationsHandlers() {
  return {
    'GET /api/medical/med_rec/patients/:patientId/reconciliation': { json: fx('reconciliation.json') },
    'GET /api/medical/pgx/patients/:patientRef/interaction-phenotypes': { json: fx('pgx-phenotypes.json') },
    'POST /api/medical/interactions/screen': { json: fx('interactions.json') },
    'GET /api/medical/pgx/patients/:patientRef/profile': { json: fx('pgx-profile.json') },
    'GET /api/medical/integrative/assessments/:patientRef': { json: fx('integrative.json') },
  };
}
