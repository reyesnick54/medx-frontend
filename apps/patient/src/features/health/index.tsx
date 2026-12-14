import type { PatientFeature } from '../types';
import { Planned } from '../Planned';

/** Owner: Wave F2 health agent (FE-22). Routes: /medications, /results, /care-plan, /readings. */
export const healthFeature: PatientFeature = {
  id: 'health',
  routes: [
    { path: 'medications', element: <Planned title="Medications" /> },
    { path: 'results', element: <Planned title="Results" /> },
    { path: 'care-plan', element: <Planned title="Care plan" /> },
    { path: 'readings', element: <Planned title="My readings" /> },
  ],
};
