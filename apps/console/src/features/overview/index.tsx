import type { ConsoleFeature } from '../types';
import { Overview, OverviewRail } from './Overview';
import './strings';

/** Owner: Wave F2 access agent (FE-25). Route: / (overview). */
export const overviewFeature: ConsoleFeature = {
  id: 'overview',
  routes: [{ index: true, element: <Overview /> }],
  rails: { overview: <OverviewRail /> },
};
