import { Navigate, useLocation } from 'react-router-dom';
import type { ClinicianFeature } from '../types';
import { CindyPage } from './CindyPage';
import './strings';

export { CindyDock } from './CindyDock';

/** The assistant was called Vera before; keep old /vera links working. */
function LegacyRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/cindy${search}`} replace />;
}

/** Cindy, the clinician assistant. Route: /cindy (full page). The bottom dock is mounted by the app layout. */
export const cindyFeature: ClinicianFeature = {
  id: 'cindy',
  routes: [
    { path: 'cindy', element: <CindyPage /> },
    { path: 'vera', element: <LegacyRedirect /> },
  ],
};
