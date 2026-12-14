import type { ConsoleFeature } from '../types';
import { ReadinessPage } from './ReadinessPage';

/** Owner: Wave F2 governance agent (FE-26). Route: /readiness. */
export const readinessFeature: ConsoleFeature = {
  id: 'readiness',
  routes: [{ path: 'readiness', element: <ReadinessPage /> }],
};