import type { ClinicianFeature } from '../types';
import { Precision } from './Precision';
import { PrecisionDefault } from './PrecisionDefault';
import { CohortPrecision } from './cohort/CohortPrecision';

/**
 * Routes: /precision (per-patient workspace for the synthetic cohort),
 * /precision/engine (S3M-Core default case) and /precision/:caseId (S3M-Core case detail).
 */
export const precisionFeature: ClinicianFeature = {
  id: 'precision',
  routes: [
    { path: 'precision', element: <CohortPrecision /> },
    { path: 'precision/engine', element: <PrecisionDefault /> },
    { path: 'precision/:caseId', element: <Precision /> },
  ],
};