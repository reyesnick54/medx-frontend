import type { ConsoleFeature } from '../types';
import { Planned } from '../Planned';

/** Owner: Wave F2 governance agent (FE-26). Route: /models. */
export const modelsFeature: ConsoleFeature = {
  id: 'models',
  routes: [{ path: 'models', element: <Planned title="Model monitoring" /> }],
};
