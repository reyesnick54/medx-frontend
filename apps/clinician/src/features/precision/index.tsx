import type { ClinicianFeature } from '../types';
import { Precision } from './Precision';

/** Owner: F1 precision agent. Routes: /precision. */
export const precisionFeature: ClinicianFeature = {
  id: 'precision',
  routes: [{ path: 'precision', element: <Precision /> }],
};
