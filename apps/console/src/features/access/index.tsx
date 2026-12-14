import type { ConsoleFeature } from '../types';
import { AuditLogPage } from './AuditLogPage';
import { BreakGlassPage } from './BreakGlassPage';
import { ConsentPage } from './ConsentPage';
import { IdentityPage } from './IdentityPage';
import './strings';

/** Owner: Wave F2 access agent (FE-25). Routes: /identity, /break-glass, /consent, /audit. */
export const accessFeature: ConsoleFeature = {
  id: 'access',
  routes: [
    { path: 'identity', element: <IdentityPage /> },
    { path: 'break-glass', element: <BreakGlassPage /> },
    { path: 'consent', element: <ConsentPage /> },
    { path: 'audit', element: <AuditLogPage /> },
  ],
};