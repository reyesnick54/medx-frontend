import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router-dom';

/** Nav destinations of the operations console (the nav itself lives in App.tsx). */
export type NavId = 'overview' | 'identity' | 'break-glass' | 'consent' | 'models' | 'audit' | 'evidence' | 'readiness' | 'settings';

/** One feature = one folder under features/. Build agents edit only their own folder. */
export interface ConsoleFeature {
  id: string;
  routes: RouteObject[];
  rails?: Partial<Record<NavId, ReactNode>>;
}
