import type { ClinicianFeature } from '../types';

/** Owner: F1 medications agent. Renders inside the patient chart's Medications tab. */
export function MedicationsTab({ patientId }: { patientId: string }) {
  return (
    <section className="mx-card mx-card--dense" aria-label="Medications" data-patient={patientId}>
      <p className="mx-muted" style={{ margin: 0 }}>
        Medications, interactions and pharmacogenomics: built in Wave F1.
      </p>
    </section>
  );
}

export const medicationsFeature: ClinicianFeature = { id: 'medications', routes: [] };
