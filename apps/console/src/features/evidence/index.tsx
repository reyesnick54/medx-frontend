import type { ConsoleFeature } from '../types';
import { EvidencePage } from './EvidencePage';

/** Owner: Wave F2 governance agent (FE-26). Route: /evidence. */
export const evidenceFeature: ConsoleFeature = {
  id: 'evidence',
  routes: [{ path: 'evidence', element: <EvidencePage /> }],
};