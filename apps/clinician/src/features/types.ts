import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router-dom';

/** Nav destinations of the clinician app (the nav itself lives in App.tsx). */
export type NavId = 'worklist' | 'patients' | 'approvals' | 'precision' | 'cindy' | 'orders' | 'telehealth' | 'messages' | 'followups' | 'settings';

/**
 * One feature = one folder under features/. A feature owns its routes, its rail content and its strings.
 * Parallel build agents only edit their own feature folder; the registry already imports every feature.
 */
export interface ClinicianFeature {
  id: string;
  /** Child routes of the app layout, paths relative to the app root (no leading slash). */
  routes: RouteObject[];
  /** Right-rail content shown while a given nav item is active. */
  rails?: Partial<Record<NavId, ReactNode>>;
}
