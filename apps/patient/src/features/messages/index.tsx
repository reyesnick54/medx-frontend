import type { PatientFeature } from '../types';
import { Planned } from '../Planned';

/** Owner: Wave F2 messages agent (FE-23). Routes: /messages, /messages/:id, /support. */
export const messagesFeature: PatientFeature = {
  id: 'messages',
  routes: [
    { path: 'messages', element: <Planned title="Messages" /> },
    { path: 'support', element: <Planned title="Support" /> },
  ],
};
