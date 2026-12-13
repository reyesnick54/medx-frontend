import type { Tone } from '@medx/ui';

// Synthetic demo data. Never real patients. Replaced by API queries in Wave F1.
export const demoClinician = { name: 'Dr. Layla Haddad', short: 'Dr. Haddad', initials: 'LH', role: 'Endocrinology' };

export interface WorklistRow {
  id: string;
  time: string;
  initials: string;
  name: string;
  meta: string;
  mrn: string;
  reason: string;
  flags: { tone: Tone; text: string; draft?: boolean }[];
  status: { tone: Tone; text: string };
  channel: 'clinic' | 'telehealth';
}

export const demoWorklist: WorklistRow[] = [
  { id: 'p1', time: '08:30', initials: 'SA', name: 'Sara Al-Mutairi', meta: '46 F', mrn: 'MRN 0048213', reason: 'Diabetes follow-up', flags: [{ tone: 'warning', text: 'HbA1c 7.8%' }, { tone: 'neutral', text: 'Draft ready', draft: true }], status: { tone: 'normal', text: 'Checked in' }, channel: 'clinic' },
  { id: 'p2', time: '08:50', initials: 'OK', name: 'Omar Khalil', meta: '61 M', mrn: 'MRN 0051177', reason: 'Thyroid nodule review', flags: [{ tone: 'critical', text: 'Critical K⁺ 6.1' }], status: { tone: 'info', text: 'In room' }, channel: 'clinic' },
  { id: 'p3', time: '09:10', initials: 'NR', name: 'Noura Rahman', meta: '34 F', mrn: 'MRN 0039920', reason: 'Gestational diabetes', flags: [{ tone: 'info', text: 'Pregnancy' }], status: { tone: 'info', text: 'Telehealth' }, channel: 'telehealth' },
  { id: 'p4', time: '09:30', initials: 'JM', name: 'James Morgan', meta: '58 M', mrn: 'MRN 0060431', reason: 'Insulin titration', flags: [{ tone: 'warning', text: 'Interaction to review' }], status: { tone: 'neutral', text: 'Scheduled' }, channel: 'clinic' },
  { id: 'p5', time: '09:50', initials: 'HA', name: 'Huda Al-Sayed', meta: '72 F', mrn: 'MRN 0027716', reason: 'Osteoporosis, CKD 3', flags: [{ tone: 'warning', text: 'eGFR 41' }], status: { tone: 'neutral', text: 'Scheduled' }, channel: 'clinic' },
  { id: 'p6', time: '10:10', initials: 'FT', name: 'Faisal Tamimi', meta: '29 M', mrn: 'MRN 0071184', reason: 'New T1D, CGM review', flags: [{ tone: 'brand', text: 'Precision' }], status: { tone: 'info', text: 'Telehealth' }, channel: 'telehealth' },
];

export const demoApprovals = [
  { id: 'a1', title: 'Visit summary', who: 'Sara Al-Mutairi · ambient note' },
  { id: 'a2', title: 'Treatment routes', who: 'Faisal Tamimi · Precision Engine' },
  { id: 'a3', title: 'Patient message reply', who: 'Noura Rahman · draft reply' },
];

export const demoCritical = [
  { id: 'c1', name: 'Omar Khalil', what: 'Potassium · 07:52', value: '6.1 mmol/L' },
  { id: 'c2', name: 'Huda Al-Sayed', what: 'Calcium · 07:31', value: '2.9 mmol/L' },
];
