import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router-dom';

/** Nav destinations of the patient app (the nav itself lives in App.tsx). */
export type NavId = 'home' | 'visits' | 'messages' | 'medications' | 'results' | 'care-plan' | 'readings' | 'log' | 'support' | 'settings';

/** One feature = one folder under features/. Build agents edit only their own folder. */
export interface PatientFeature {
  id: string;
  /** Child routes of the app layout, relative to the app root (no leading slash). */
  routes: RouteObject[];
  /** Right-rail content while a nav item is active. */
  rails?: Partial<Record<NavId, ReactNode>>;
}
