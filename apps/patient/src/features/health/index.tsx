import type { PatientFeature } from '../types';
import { CarePlanPage } from './CarePlanPage';
import { MedicationsPage } from './MedicationsPage';
import { ReadingsPage } from './ReadingsPage';
import { ResultsPage } from './ResultsPage';
import './strings';

/** Owner: Wave F2 health agent (FE-22). Routes: /medications, /results, /care-plan, /readings. */
export const healthFeature: PatientFeature = {
  id: 'health',
  routes: [
    { path: 'medications', element: <MedicationsPage /> },
    { path: 'results', element: <ResultsPage /> },
    { path: 'care-plan', element: <CarePlanPage /> },
    { path: 'readings', element: <ReadingsPage /> },
  ],
};