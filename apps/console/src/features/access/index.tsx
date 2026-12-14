import type { ConsoleFeature } from '../types';
import { Planned } from '../Planned';

/** Owner: Wave F2 access agent (FE-25). Routes: /identity, /break-glass, /consent, /audit. */
export const accessFeature: ConsoleFeature = {
  id: 'access',
  routes: [
    { path: 'identity', element: <Planned title="Identity and access" /> },
    { path: 'break-glass', element: <Planned title="Break-glass" /> },
    { path: 'consent', element: <Planned title="Consent" /> },
    { path: 'audit', element: <Planned title="Audit log" /> },
  ],
};
