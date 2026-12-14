import type { ClinicianFeature } from '../types';
import { FollowUpsInbox } from './FollowUpsInbox';
import { FollowUpsTabView } from './FollowUpsTab';
import { ObligationDetailPage } from './ObligationDetail';
import './strings';

/** Owner: F1 follow-ups agent. Routes: /follow-ups. Also renders the chart's Follow-ups tab. */
export function FollowUpsTab({ patientId }: { patientId: string }) {
  return <FollowUpsTabView patientId={patientId} />;
}

export const followupsFeature: ClinicianFeature = {
  id: 'followups',
  routes: [
    { path: 'follow-ups', element: <FollowUpsInbox /> },
    { path: 'follow-ups/:obligationId', element: <ObligationDetailPage /> },
  ],
};