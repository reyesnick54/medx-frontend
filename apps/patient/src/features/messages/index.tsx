import type { PatientFeature } from '../types';
import { MessageDetailPage } from './MessageDetailPage';
import { MessagesPage } from './MessagesPage';
import { SupportPage } from './SupportPage';
import './strings';

/** Owner: Wave F2 messages agent (FE-23). Routes: /messages, /messages/:id, /support. */
export const messagesFeature: PatientFeature = {
  id: 'messages',
  routes: [
    { path: 'messages', element: <MessagesPage /> },
    { path: 'messages/:messageId', element: <MessageDetailPage /> },
    { path: 'support', element: <SupportPage /> },
  ],
};