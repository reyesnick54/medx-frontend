import type { ClinicianFeature } from '../types';
import { Planned } from '../Planned';

/** Owner: Wave F2 telehealth agent (FE-24). Routes: /telehealth, /telehealth/:visitId. */
export const telehealthFeature: ClinicianFeature = {
  id: 'telehealth',
  routes: [{ path: 'telehealth', element: <Planned title="Telehealth" /> }],
};
