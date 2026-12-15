import type { ClinicianFeature } from '../types';
import { SettingsPage } from './SettingsPage';

export { useClinicianSettings } from './store';

/** Clinician workspace settings. Route: /settings. */
export const settingsFeature: ClinicianFeature = {
  id: 'settings',
  routes: [{ path: 'settings', element: <SettingsPage /> }],
};
