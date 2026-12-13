import type { ClinicianFeature } from '../types';
import { Planned } from '../Planned';
import { Worklist, WorklistRail } from './Worklist';

/** Owner: F1 worklist agent. Routes: / and /approvals. */
export const worklistFeature: ClinicianFeature = {
  id: 'worklist',
  routes: [
    { index: true, element: <Worklist /> },
    { path: 'approvals', element: <Planned title="Approvals" /> },
  ],
  rails: { worklist: <WorklistRail /> },
};
