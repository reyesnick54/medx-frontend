import type { PatientFeature } from '../types';
import { SettingsPage } from './SettingsPage';
import './strings';

/** Owner: Wave F2 messages agent (FE-23). Route: /settings (consent, reminders, language). */
export const settingsFeature: PatientFeature = {
  id: 'settings',
  routes: [{ path: 'settings', element: <SettingsPage /> }],
};