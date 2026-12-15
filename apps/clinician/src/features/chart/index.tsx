import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { isCohortPatientId } from '@medx/cohort';
import { QueryState } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Tabs } from '@medx/ui';
import type { ClinicianFeature } from '../types';
import { FollowUpsTab } from '../followups';
import { MedicationsTab } from '../medications';
import { ChartErrorState, ForbiddenState } from './ChartStates';
import { PatientHero } from './PatientHero';
import { PatientsPage } from './PatientsPage';
import { SummaryTab } from './SummaryTab';
import { CohortChart, CohortPatientsPage } from '../cohort';
import { PatientMismatchError, RoleDeniedError, usePatient360, usePatientSeed } from './hooks';
import { NS } from './strings';
import './strings';

const TAB_IDS = ['summary', 'medications', 'followups'] as const;
type TabId = (typeof TAB_IDS)[number];

function isTabId(v: string | null): v is TabId {
  return TAB_IDS.includes(v as TabId);
}

/** Live S3M-Core chart for seed patients. Routes: /patients (cohort), /patients/search, /patients/:patientId. */
function ChartPage() {
  const { patientId = '' } = useParams();
  const { t } = useTranslation(NS);
  const [search, setSearch] = useSearchParams();
  const tabParam = search.get('tab');
  const [tab, setTab] = useState<TabId>(isTabId(tabParam) ? tabParam : 'summary');
  const seed = usePatientSeed(patientId);
  const chartQ = usePatient360(patientId);

  useEffect(() => {
    if (isTabId(tabParam) && tabParam !== tab) setTab(tabParam);
  }, [tabParam, tab]);

  const tabItems = useMemo(
    () => [
      { id: 'summary', label: t('tabSummary') },
      { id: 'medications', label: t('tabMedications') },
      { id: 'followups', label: t('tabFollowups') },
    ],
    [t],
  );

  const selectTab = (id: string) => {
    if (!isTabId(id)) return;
    setTab(id);
    const next = new URLSearchParams(search);
    if (id === 'summary') next.delete('tab');
    else next.set('tab', id);
    setSearch(next, { replace: true });
  };

  if (seed === null) {
    return <ChartErrorState message={t('unknownPatient')} />;
  }

  if (chartQ.isError) {
    const err = chartQ.error;
    if (err instanceof RoleDeniedError) {
      return <ForbiddenState detail={`${t('roleDeniedDetail')} (${err.detail.role})`} />;
    }
    if (err instanceof PatientMismatchError) {
      return <ChartErrorState message={t('patientMismatch')} onRetry={() => void chartQ.refetch()} />;
    }
    return <ChartErrorState message={err.message} onRetry={() => void chartQ.refetch()} />;
  }

  return (
    <QueryState query={chartQ} label={t('heroLabel')}>
      {(chart) => (
        <>
          <PatientHero chart={chart} />
          <Tabs label={t('tabsLabel')} selected={tab} onSelect={selectTab} items={tabItems} />
          <div role="tabpanel" id={`panel-${tab}`}>
            {tab === 'summary' ? <SummaryTab chart={chart} /> : null}
            {tab === 'medications' ? <MedicationsTab patientId={patientId} /> : null}
            {tab === 'followups' ? <FollowUpsTab patientId={patientId} /> : null}
          </div>
        </>
      )}
    </QueryState>
  );
}

/** Synthetic-cohort patients get the full demo record; S3M-Core seed patients keep the live chart. */
function PatientRoute() {
  const { patientId } = useParams();
  return isCohortPatientId(patientId) ? <CohortChart /> : <ChartPage />;
}

export const chartFeature: ClinicianFeature = {
  id: 'chart',
  routes: [
    { path: 'patients', element: <CohortPatientsPage /> },
    { path: 'patients/search', element: <PatientsPage /> },
    { path: 'patients/:patientId', element: <PatientRoute /> },
  ],
};