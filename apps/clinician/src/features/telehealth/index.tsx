import type { ClinicianFeature } from '../types';
import { TelehealthList } from './TelehealthList';
import { TelehealthRoom } from './TelehealthRoom';
import './strings';

/** Owner: Wave F2 telehealth agent (FE-24). Routes: /telehealth, /telehealth/:visitId. */
export const telehealthFeature: ClinicianFeature = {
  id: 'telehealth',
  routes: [
    { path: 'telehealth', element: <TelehealthList /> },
    { path: 'telehealth/:visitId', element: <TelehealthRoom /> },
  ],
};