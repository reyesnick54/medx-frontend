import type { ClinicianFeature } from '../types';
import { Planned } from '../Planned';

/** Owner: F1 follow-ups agent. Routes: /follow-ups. Also renders the chart's Follow-ups tab. */
export function FollowUpsTab({ patientId }: { patientId: string }) {
  return (
    <section className="mx-card mx-card--dense" aria-label="Follow-ups and imaging" data-patient={patientId}>
      <p className="mx-muted" style={{ margin: 0 }}>
        Follow-ups and imaging: built in Wave F1.
      </p>
    </section>
  );
}

export const followupsFeature: ClinicianFeature = {
  id: 'followups',
  routes: [{ path: 'follow-ups', element: <Planned title="Follow-ups" /> }],
};
