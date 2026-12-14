// Every console feature, registered once. Do not edit in feature work: each feature edits only its own folder.
import type { ConsoleFeature } from './types';
import { accessFeature } from './access';
import { evidenceFeature } from './evidence';
import { modelsFeature } from './models';
import { overviewFeature } from './overview';
import { readinessFeature } from './readiness';

export const features: ConsoleFeature[] = [overviewFeature, accessFeature, modelsFeature, evidenceFeature, readinessFeature];
