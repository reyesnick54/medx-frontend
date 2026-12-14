import type { PatientFeature } from '../types';
import { VisitBook } from './VisitBook';
import { VisitDetails } from './VisitDetails';
import { VisitJoin } from './VisitJoin';
import { VisitsList } from './VisitsList';
import './strings';

/** Owner: Wave F2 visits agent (FE-21). Routes: /visits, booking, details, video join. */
export const visitsFeature: PatientFeature = {
  id: 'visits',
  routes: [
    { path: 'visits', element: <VisitsList /> },
    { path: 'visits/book', element: <VisitBook /> },
    { path: 'visits/:appointmentId/join', element: <VisitJoin /> },
    { path: 'visits/:appointmentId', element: <VisitDetails /> },
  ],
};