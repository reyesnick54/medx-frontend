import { useSyncExternalStore } from 'react';

/** Per-browser clinician preferences. Never clinical data. */
export interface ClinicianSettings {
  units: 'conventional' | 'si';
  labReference: 'medx' | 'local';
  defaultChartTab: 'overview' | 'labs' | 'reported';
  showReportedInChart: boolean;
  minEvidence: 'A' | 'B' | 'C';
  includeNutraceuticals: boolean;
  includeLifestyle: boolean;
  showHoldAvoid: boolean;
  weightingPreset: 'balanced' | 'safety' | 'evidence';
  pgxAlerts: boolean;
  ixThreshold: 'major' | 'moderate' | 'minor';
  ixFoods: boolean;
  ixPatientReported: boolean;
  cindyDetail: 'brief' | 'standard' | 'detailed';
  cindySources: boolean;
  cindyDock: boolean;
  cindyContext: 'follow' | 'all';
  notifyCritical: 'inapp' | 'inapp_sms';
  notifyPatientApp: 'realtime' | 'daily' | 'off';
  notifyPreClinic: boolean;
  digestTime: string;
  density: 'comfortable' | 'compact';
  dateFormat: 'dmy' | 'mdy' | 'iso';
  sessionTimeout: '15' | '30' | '60';
  breakGlassReauth: boolean;
}

export const DEFAULT_SETTINGS: ClinicianSettings = {
  units: 'conventional',
  labReference: 'medx',
  defaultChartTab: 'overview',
  showReportedInChart: true,
  minEvidence: 'C',
  includeNutraceuticals: true,
  includeLifestyle: true,
  showHoldAvoid: true,
  weightingPreset: 'balanced',
  pgxAlerts: true,
  ixThreshold: 'minor',
  ixFoods: true,
  ixPatientReported: true,
  cindyDetail: 'standard',
  cindySources: true,
  cindyDock: true,
  cindyContext: 'follow',
  notifyCritical: 'inapp_sms',
  notifyPatientApp: 'daily',
  notifyPreClinic: true,
  digestTime: '07:30',
  density: 'comfortable',
  dateFormat: 'dmy',
  sessionTimeout: '30',
  breakGlassReauth: true,
};

const KEY = 'medx.clinician.settings.v1';

function load(): ClinicianSettings {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ClinicianSettings>;
    const out = { ...DEFAULT_SETTINGS };
    for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof ClinicianSettings)[]) {
      if (k in parsed && typeof parsed[k] === typeof DEFAULT_SETTINGS[k]) (out as Record<string, unknown>)[k] = parsed[k];
    }
    return out;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let current: ClinicianSettings | null = null;
const listeners = new Set<() => void>();
const get = () => (current ??= load());

export function updateSettings(patch: Partial<ClinicianSettings>) {
  current = { ...get(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable: preference lasts for this page only */
  }
  listeners.forEach((l) => l());
}

export function resetSettings() {
  updateSettings(DEFAULT_SETTINGS);
}

export function useClinicianSettings(): ClinicianSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    get,
    () => DEFAULT_SETTINGS,
  );
}
