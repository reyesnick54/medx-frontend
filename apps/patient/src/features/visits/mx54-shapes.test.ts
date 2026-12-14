// Responses captured from S3M-Core 6ea9af3f (synthetic_demo profile), so the screens are
// tested against what the API really returns, not only against the contract drafts.
import { describe, expect, it } from 'vitest';
import shapes from '../../../../../fixtures/s3m-live/6ea9af3f.json';
import { apiReleasedKind, normaliseAppointmentStatus, parseMeAppointments, parseMeReleased } from './guards';
import { parseMedications, parseReleased } from '../health/guards';
import { parsePatientSessionName } from '../home/guards';

describe('MX-54 live response shapes', () => {
  it('reads appointments that name the clinician as practitioner', () => {
    const list = parseMeAppointments(shapes.appointmentsUpcoming);
    expect(list.items).toHaveLength(2);
    expect(list.items[0]?.clinician.display_name).toBe('Dr. Demo Clinician');
    expect(list.items[0]?.status).toBe('checked_in');
    expect(list.items[0]?.visit_id).toMatch(/^visit-/);
    expect(list.items[0]?.can_cancel).toBe(false);
  });

  it('maps API statuses and kinds', () => {
    expect(normaliseAppointmentStatus('telehealth_waiting')).toBe('checked_in');
    expect(normaliseAppointmentStatus('scheduled')).toBe('booked');
    expect(normaliseAppointmentStatus('mystery')).toBeNull();
    expect(apiReleasedKind('result')).toBe('health_report');
    expect(apiReleasedKind('education')).toBeUndefined();
  });

  it('reads released items with item_id, label and summary', () => {
    const all = parseMeReleased(shapes.released);
    expect(all.items.map((i) => i.kind).sort()).toEqual(['after_visit_summary', 'result']);
    expect(all.items[0]?.id).toBe('me-rel-report-5cb40a56');
    expect(all.items[0]?.sections[0]?.body).toContain('synthetic');
    expect(parseMeReleased(shapes.released, 'education').items).toHaveLength(0);
    expect(parseReleased(shapes.released).items).toHaveLength(2);
  });

  it('reads medications with display_name and dose_text', () => {
    const meds = parseMedications(shapes.medications);
    expect(meds.items).toEqual([
      expect.objectContaining({ name: 'Metformin 500 MG Oral Tablet', dose: '500 mg twice daily' }),
    ]);
  });

  it('greets by name without the SYNTHETIC label', () => {
    expect(parsePatientSessionName({ display_name: shapes.me.patient.display_name }).givenName).toBe('Demo');
  });

});
