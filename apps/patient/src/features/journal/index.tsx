import type { PatientFeature } from '../types';
import { JournalPage } from './JournalPage';

/** Patient log (food, sleep, activity, wellbeing, lifestyle, work, symptoms), shared with the clinician. Route: /log. */
export const journalFeature: PatientFeature = {
  id: 'journal',
  routes: [{ path: 'log', element: <JournalPage /> }],
};
