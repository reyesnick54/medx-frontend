import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { pickLatestReadings } from './guards';
import { strings } from './strings';

describe('patient home', () => {
  it('picks latest vitals from timeline labels', () => {
    const readings = pickLatestReadings([
      { occurred_at: '2026-12-14T06:00:00+03:00', type: 'patient_input_lifestyle', label: 'vital_signs: blood_pressure 128/82 mmHg' },
      { occurred_at: '2026-12-14T07:00:00+03:00', type: 'patient_input_lifestyle', label: 'vital_signs: glucose 142 mg/dL fasting' },
      { occurred_at: '2026-12-13T18:00:00+03:00', type: 'patient_input_lifestyle', label: 'vital_signs: weight 78.4 kg' },
    ]);
    expect(readings.map((r) => r.labelKey)).toEqual(['bp', 'glucose', 'weight']);
  });

  it('has Arabic for every English home string', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});