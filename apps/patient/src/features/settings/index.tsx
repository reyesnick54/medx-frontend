import type { PatientFeature } from '../types';
import { Planned } from '../Planned';

/** Owner: Wave F2 messages agent (FE-23). Route: /settings (consent, reminders, language). */
export const settingsFeature: PatientFeature = {
  id: 'settings',
  routes: [{ path: 'settings', element: <Planned title="Settings" /> }],
};
