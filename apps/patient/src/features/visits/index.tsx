import type { PatientFeature } from '../types';
import { Planned } from '../Planned';

/** Owner: Wave F2 visits agent (FE-21). Routes: /visits, /visits/:visitId (incl. joining a video visit). */
export const visitsFeature: PatientFeature = {
  id: 'visits',
  routes: [{ path: 'visits', element: <Planned title="Visits" /> }],
};
