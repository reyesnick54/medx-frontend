import type { ClinicianFeature } from '../types';
import { VeraPage } from './VeraPage';
import './strings';

export { VeraDock } from './VeraDock';

/** Vera, the clinician assistant. Route: /vera (full page). The bottom dock is mounted by the app layout. */
export const veraFeature: ClinicianFeature = {
  id: 'vera',
  routes: [{ path: 'vera', element: <VeraPage /> }],
};
