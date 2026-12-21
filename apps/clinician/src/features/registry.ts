// Every clinician feature, registered once. Do not edit in feature work: each feature edits only its own folder.
import type { ClinicianFeature } from './types';
import { chartFeature } from './chart';
import { followupsFeature } from './followups';
import { medicationsFeature } from './medications';
import { precisionFeature } from './precision';
import { settingsFeature } from './settings';
import { telehealthFeature } from './telehealth';
import { cindyFeature } from './cindy';
import { worklistFeature } from './worklist';

export const features: ClinicianFeature[] = [worklistFeature, chartFeature, precisionFeature, cindyFeature, medicationsFeature, followupsFeature, telehealthFeature, settingsFeature];
