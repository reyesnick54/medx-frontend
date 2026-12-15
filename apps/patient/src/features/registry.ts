// Every patient feature, registered once. Do not edit in feature work: each feature edits only its own folder.
import type { PatientFeature } from './types';
import { healthFeature } from './health';
import { homeFeature } from './home';
import { journalFeature } from './journal';
import { messagesFeature } from './messages';
import { settingsFeature } from './settings';
import { visitsFeature } from './visits';

export const features: PatientFeature[] = [homeFeature, visitsFeature, healthFeature, journalFeature, messagesFeature, settingsFeature];
