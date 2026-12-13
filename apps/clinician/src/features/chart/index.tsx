import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageHeader, Tabs } from '@medx/ui';
import type { ClinicianFeature } from '../types';
import { Planned } from '../Planned';
import { FollowUpsTab } from '../followups';
import { MedicationsTab } from '../medications';

/** Owner: F1 chart agent. Routes: /patients and /patients/:patientId. Tab slots are filled by other features. */
function ChartPage() {
  const { patientId = '' } = useParams();
  const [tab, setTab] = useState('summary');
  return (
    <>
      <PageHeader display={false} overline="Patient chart" title={patientId} />
      <Tabs
        label="Chart sections"
        selected={tab}
        onSelect={setTab}
        items={[
          { id: 'summary', label: 'Summary' },
          { id: 'medications', label: 'Medications' },
          { id: 'followups', label: 'Follow-ups and imaging' },
        ]}
      />
      <div role="tabpanel">
        {tab === 'summary' ? <Planned title="Summary" /> : null}
        {tab === 'medications' ? <MedicationsTab patientId={patientId} /> : null}
        {tab === 'followups' ? <FollowUpsTab patientId={patientId} /> : null}
      </div>
    </>
  );
}

export const chartFeature: ClinicianFeature = {
  id: 'chart',
  routes: [
    { path: 'patients', element: <Planned title="Patients" /> },
    { path: 'patients/:patientId', element: <ChartPage /> },
  ],
};
