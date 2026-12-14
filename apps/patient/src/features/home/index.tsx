import type { PatientFeature } from '../types';
import { PatientHome, PatientRail } from './Home';
import './strings';

/** Owner: Wave F2 visits agent (FE-21). Route: / (home). */
export const homeFeature: PatientFeature = {
  id: 'home',
  routes: [{ index: true, element: <PatientHome /> }],
  rails: { home: <PatientRail /> },
};
