import type { ClinicianFeature } from '../types';
import { Precision } from './Precision';
import { PrecisionDefault } from './PrecisionDefault';

/** Owner: F1 precision agent. Routes: /precision, /precision/:caseId. */
export const precisionFeature: ClinicianFeature = {
  id: 'precision',
  routes: [
    { path: 'precision', element: <PrecisionDefault /> },
    { path: 'precision/:caseId', element: <Precision /> },
  ],
};