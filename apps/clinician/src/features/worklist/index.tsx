import type { ClinicianFeature } from '../types';
import { ApprovalReview } from './ApprovalReview';
import { Approvals } from './Approvals';
import { Worklist, WorklistRail } from './Worklist';
import './strings';

/** Owner: F1 worklist agent. Routes: / and /approvals. */
export const worklistFeature: ClinicianFeature = {
  id: 'worklist',
  routes: [
    { index: true, element: <Worklist /> },
    { path: 'approvals', element: <Approvals /> },
    { path: 'approvals/:itemId', element: <ApprovalReview /> },
  ],
  rails: { worklist: <WorklistRail /> },
};