// SYNTHETIC PATIENT — fictional person. Any resemblance to a real person is coincidental.
import { avg, daily, lab, makeClock, round } from './build.mjs';

export function buildRobert(now) {
  const c = makeClock(-300, now);
  const clinic = makeClock(180, now); // appointments are on the Riyadh clinic schedule
  const sleepSeries = daily(14, 301, (d, r) => ({ date: c.date(d), hours: round(6.3 + r() * 1.1, 1), quality: r() > 0.6 ? 3 : 2, spo2_min: Math.round(82 + r() * 5), snoring_min: Math.round(90 + r() * 80) }));
  const fitSeries = daily(14, 302, (d, r) => {
    const golf = [12, 5].includes(d);
    return { date: c.date(d), steps: Math.round(golf ? 6900 : 3300 + r() * 1500), active_min: golf ? 45 : Math.round(8 + r() * 12), afib_burden_pct: Math.round(18 + r() * 30) };
  });
  const moodSeries = daily(14, 303, (d, r) => ({ date: c.date(d), mood: r() > 0.3 ? 4 : 3, stress: r() > 0.7 ? 3 : 2, energy: r() > 0.5 ? 3 : 2 }));
  const kneeDays = [13, 11, 10, 7, 6, 3, 1, 0];

  const reported = [];
  for (let d = 13; d >= 0; d -= 1) {
    const s = sleepSeries[13 - d];
    const f = fitSeries[13 - d];
    const m = moodSeries[13 - d];
    reported.push({ id: `rh-sl-${d}`, at: c.at(d, '07:00'), category: 'sleep', title: `${s.hours} h sleep · snoring ${s.snoring_min} min`, detail: `Lowest SpO₂ ${s.spo2_min}% overnight`, values: { hours: s.hours, quality: s.quality, spo2_min: s.spo2_min, snoring_min: s.snoring_min }, source: 'Apple Watch' });
    reported.push({ id: `rh-st-${d}`, at: c.at(d, '21:00'), category: 'fitness', title: f.active_min > 30 ? '9 holes of golf (cart)' : `${f.steps.toLocaleString('en-US')} steps`, detail: `AFib burden ${f.afib_burden_pct}% of the day`, values: { steps: f.steps, active_min: f.active_min, afib_burden_pct: f.afib_burden_pct }, source: 'Apple Watch' });
    reported.push({ id: `rh-wb-${d}`, at: c.at(d, '20:00'), category: 'wellness', title: `Mood ${m.mood}/5 · energy ${m.energy}/5`, detail: m.energy <= 2 ? 'Dozed off watching the news' : 'Good day', values: m, source: 'MEDX app' });
    reported.push({ id: `rh-fd-am-${d}`, at: c.at(d, '07:30'), category: 'food', title: 'Breakfast', detail: d % 3 === 0 ? 'Oatmeal, blueberries, grapefruit juice (large glass)' : 'Eggs, toast, coffee', values: { kcal: d % 3 === 0 ? 480 : 420 }, source: 'MEDX app' });
    reported.push({ id: `rh-fd-pm-${d}`, at: c.at(d, '12:30'), category: 'food', title: 'Lunch', detail: d >= 7 ? 'Large spinach and kale salad with chicken' : 'Turkey sandwich and chips', values: { kcal: d >= 7 ? 560 : 720, vitamin_k: d >= 7 ? 'high' : 'low' }, source: 'MEDX app' });
    reported.push({ id: `rh-fd-ev-${d}`, at: c.at(d, '18:30'), category: 'food', title: 'Dinner', detail: d % 2 ? 'Steak, baked potato, bourbon on ice' : 'Salmon, rice, green beans', values: { kcal: d % 2 ? 950 : 690, alcohol_units: d % 2 ? 2 : 0 }, source: 'MEDX app' });
    if (kneeDays.includes(d)) reported.push({ id: `rh-mx-${d}`, at: c.at(d, '15:00'), category: 'symptom', title: 'Knee pain 5/10 — took ibuprofen 400 mg', detail: 'Right knee after walking', values: { severity: 5, otc: 'ibuprofen 400 mg' }, source: 'MEDX app' });
  }
  reported.push(
    { id: 'rh-ls-1', at: c.at(9, '10:00'), category: 'lifestyle', title: 'Wife reports loud snoring and breathing pauses', detail: 'Pauses of “10 seconds or more” several times a night', values: {}, source: 'MEDX app (caregiver note)' },
    { id: 'rh-ls-2', at: c.at(5, '08:00'), category: 'lifestyle', title: 'Started ginkgo 120 mg and turmeric 1,000 mg', detail: 'For memory and joints, from a pharmacy display', values: {}, source: 'MEDX app' },
    { id: 'rh-wk-1', at: c.at(2, '17:00'), category: 'work', title: 'Consulting, 4 hours', detail: 'Remote program review for a federal client', values: { hours: 4, stress: 2 }, source: 'MEDX app' },
    { id: 'rh-wk-2', at: c.at(8, '17:00'), category: 'work', title: 'Consulting, 5 hours', detail: 'Remote', values: { hours: 5, stress: 3 }, source: 'MEDX app' },
    { id: 'rh-sx-1', at: c.at(4, '09:00'), category: 'symptom', title: 'Bruising on forearms', detail: 'Several bruises without injury', values: { severity: 3 }, source: 'MEDX app' },
    { id: 'rh-in-1', at: c.at(3, '09:30'), category: 'vitals', title: 'Home INR 3.6', detail: 'CoaguChek fingerstick', values: { inr: 3.6 }, source: 'CoaguChek' },
    { id: 'rh-in-2', at: c.at(10, '09:30'), category: 'vitals', title: 'Home INR 1.9', detail: 'CoaguChek fingerstick', values: { inr: 1.9 }, source: 'CoaguChek' },
  );

  const labs = [
    lab(c, { code: 'inr', name: 'INR', panel: 'Anticoagulation', value: 3.6, unit: 'ratio', low: 2.0, high: 3.0, drawnDaysAgo: 3, history: [[4, 1.7], [3, 2.4], [2, 3.1], [1, 1.9]], note: 'Time in therapeutic range (TTR) 52% over 6 months' }),
    lab(c, { code: 'hb', name: 'Haemoglobin', panel: 'Blood count', value: 12.9, unit: 'g/dL', low: 13.5, high: 17.5, drawnDaysAgo: 7, history: [[6, 13.8]] }),
    lab(c, { code: 'plt', name: 'Platelets', panel: 'Blood count', value: 210, unit: '×10⁹/L', low: 150, high: 400, drawnDaysAgo: 7 }),
    lab(c, { code: 'creatinine', name: 'Creatinine', panel: 'Kidney', value: 1.38, unit: 'mg/dL', low: 0.7, high: 1.3, drawnDaysAgo: 7, history: [[12, 1.25], [6, 1.31]] }),
    lab(c, { code: 'egfr', name: 'eGFR', panel: 'Kidney', value: 52, unit: 'mL/min/1.73m²', low: 60, high: null, drawnDaysAgo: 7, history: [[12, 59], [6, 56]], note: 'CKD stage 3a' }),
    lab(c, { code: 'potassium', name: 'Potassium', panel: 'Electrolytes', value: 4.6, unit: 'mmol/L', low: 3.5, high: 5.1, drawnDaysAgo: 7 }),
    lab(c, { code: 'ldl', name: 'LDL cholesterol', panel: 'Lipids', value: 74, unit: 'mg/dL', low: null, high: 55, drawnDaysAgo: 7, history: [[12, 81]], note: 'Very-high-risk target <55 mg/dL' }),
    lab(c, { code: 'ntprobnp', name: 'NT-proBNP', panel: 'Cardiac', value: 410, unit: 'pg/mL', low: null, high: 125, drawnDaysAgo: 7 }),
    lab(c, { code: 'hba1c', name: 'HbA1c', panel: 'Metabolic', value: 5.9, unit: '%', low: 4.0, high: 5.6, drawnDaysAgo: 7, note: 'Prediabetes range' }),
    lab(c, { code: 'tsh', name: 'TSH', panel: 'Thyroid', value: 2.1, unit: 'mIU/L', low: 0.4, high: 4.0, drawnDaysAgo: 7 }),
    lab(c, { code: 'alt', name: 'ALT', panel: 'Liver', value: 24, unit: 'U/L', low: 7, high: 55, drawnDaysAgo: 7 }),
  ];

  const routes = [
    {
      id: 'rh-doac', name: 'Switch warfarin to apixaban 5 mg twice daily', category: 'pharmacologic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'Labile INR (TTR 52%), warfarin-sensitive genotype and bruising; apixaban is safer and simpler.',
      description: 'DOACs reduce stroke, intracranial haemorrhage and death compared with warfarin, with the largest benefit where INR control is poor. He meets no apixaban dose-reduction criteria (age <80, weight >60 kg, creatinine <1.5 mg/dL), so the standard 5 mg twice daily dose applies. Start apixaban when INR falls below 2.0.',
      action: 'Stop warfarin; start apixaban 5 mg twice daily when INR <2.0; cancel INR monitoring; give a dosing card.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 97, note: 'ARISTOTLE; Lancet meta-analysis; 2023 AF guideline prefers DOACs.' },
        { dimension: 'Patient fit', weight: 0.25, score: 94, note: 'TTR 52%, INR 1.7–3.6 swings, bruising.' },
        { dimension: 'Safety', weight: 0.15, score: 88, note: 'Less intracranial bleeding; eGFR 52 suitable.' },
        { dimension: 'Genomic alignment', weight: 0.15, score: 90, note: 'CYP2C9 *1/*3 + VKORC1 A: warfarin-sensitive, so the swings are expected.' },
        { dimension: 'Feasibility', weight: 0.1, score: 84, note: 'Twice-daily pills; no INR checks.' },
        { dimension: 'Expected impact', weight: 0.1, score: 92, note: 'Fewer bleeds and strokes.' },
      ],
      why_patient: [
        { finding: 'INR 1.7 → 2.4 → 3.1 → 1.9 → 3.6; TTR 52%', source: 'bloodwork' },
        { finding: 'CYP2C9 *1/*3 and VKORC1 −1639 G/A', source: 'dna' },
        { finding: 'Unexplained forearm bruising logged', source: 'wellness' },
        { finding: 'Leafy-green salads on some weeks only (vitamin K swings)', source: 'nutrition' },
        { finding: 'Weight 91 kg, creatinine 1.38, age 68 → no dose reduction', source: 'vitals' },
      ],
      cautions: ['Do not combine with NSAIDs', 'Adherence: missed doses matter more than with warfarin'],
      monitoring: ['CBC and creatinine at 3 and 12 months'],
      refs: ['aristotle-2011', 'ruff-2014', 'acc-af-2023', 'cpic-warfarin-2017', 'ehra-noac-2021'],
    },
    {
      id: 'rh-clopi', name: 'Stop clopidogrel (anticoagulant monotherapy beyond 12 months after PCI)', category: 'deprescribe', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'PCI was 20 months ago with stable CAD; dual therapy doubles bleeding without benefit, and he is a CYP2C19 intermediate metaboliser.',
      description: 'In atrial fibrillation with stable coronary disease beyond 12 months after PCI, oral anticoagulant monotherapy is non-inferior for ischaemic events and safer for bleeding. His CYP2C19 *1/*2 genotype also reduces clopidogrel activation, lowering any residual benefit.',
      action: 'Stop clopidogrel; confirm with cardiology; continue anticoagulation alone.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 92, note: 'AFIRE trial; AF guideline.' },
        { dimension: 'Patient fit', weight: 0.25, score: 92, note: 'PCI 20 months ago; no ACS since.' },
        { dimension: 'Safety', weight: 0.2, score: 94, note: 'Large bleeding reduction.' },
        { dimension: 'Genomic alignment', weight: 0.1, score: 80, note: 'CYP2C19 IM: reduced clopidogrel effect.' },
        { dimension: 'Feasibility', weight: 0.1, score: 95, note: 'Stopping a pill.' },
        { dimension: 'Expected impact', weight: 0.1, score: 80, note: 'Fewer bleeding events.' },
      ],
      why_patient: [
        { finding: 'DES to LAD 20 months ago; stable since', source: 'notes' },
        { finding: 'CYP2C19 *1/*2 — intermediate metaboliser', source: 'dna' },
        { finding: 'Warfarin + clopidogrel + ibuprofen together', source: 'medications' },
        { finding: 'Hb fell from 13.8 to 12.9 g/dL', source: 'bloodwork' },
      ],
      cautions: ['Coordinate with interventional cardiology'],
      monitoring: ['Angina symptoms at follow-up'],
      refs: ['afire-2019', 'acc-af-2023', 'cpic-clopidogrel-2022'],
    },
    {
      id: 'rh-bleed', urgent: true, name: 'Stop ibuprofen, ginkgo and turmeric; use acetaminophen and topical diclofenac for knee pain', category: 'deprescribe', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'NSAIDs and two antiplatelet supplements on top of anticoagulation and CKD 3a.',
      description: 'NSAID use with anticoagulants roughly doubles clinically relevant bleeding and worsens kidney function. Ginkgo and curcumin add antiplatelet effects without proven benefit (ginkgo did not prevent dementia in GEM). For knee osteoarthritis, topical NSAIDs, exercise and acetaminophen are guideline-preferred.',
      action: 'Stop ibuprofen, ginkgo and turmeric; acetaminophen ≤3 g/day; diclofenac 1% gel 4×/day; physiotherapy referral.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 88, note: 'Cohort data; ACR guideline; GEM trial.' },
        { dimension: 'Patient fit', weight: 0.25, score: 95, note: 'Ibuprofen 8 times in 14 days; new supplements.' },
        { dimension: 'Safety', weight: 0.2, score: 96, note: 'Removes bleeding and kidney risks.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 70, note: 'Warfarin-sensitive genotype amplifies risk.' },
        { dimension: 'Feasibility', weight: 0.1, score: 80, note: 'Needs a pain plan he accepts.' },
        { dimension: 'Expected impact', weight: 0.15, score: 86, note: 'Fewer bleeds; protects eGFR.' },
      ],
      why_patient: [
        { finding: 'Ibuprofen 400 mg logged on 8 of 14 days', source: 'wellness' },
        { finding: 'Started ginkgo 120 mg and turmeric 1,000 mg 5 days ago', source: 'lifestyle' },
        { finding: 'eGFR 52 (CKD 3a), falling from 59', source: 'bloodwork' },
        { finding: 'Bruising on forearms', source: 'wellness' },
      ],
      cautions: ['Acetaminophen above 2 g/day can raise INR while on warfarin'],
      monitoring: ['Pain score in app', 'Creatinine at 3 months'],
      refs: ['davidson-2014', 'acr-oa-2019', 'gem-2008', 'izzo-2009'],
    },
    {
      id: 'rh-osa', name: 'Home sleep apnoea test', category: 'diagnostic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'STOP-BANG 6, witnessed apnoeas, SpO₂ dips to 82% and high AF burden.',
      description: 'Untreated obstructive sleep apnoea worsens atrial fibrillation control and blood pressure. With high pre-test probability and no major comorbidity that would require lab testing, a home sleep apnoea test is appropriate. CPAP may lower AF burden and improve daytime sleepiness.',
      action: 'Order home sleep apnoea test; Epworth recheck after therapy.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 88, note: 'AASM diagnostic guideline; AF guideline recommends screening.' },
        { dimension: 'Patient fit', weight: 0.3, score: 95, note: 'STOP-BANG 6, ESS 13, neck 44 cm.' },
        { dimension: 'Safety', weight: 0.15, score: 98, note: 'Non-invasive.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.15, score: 90, note: 'At home.' },
        { dimension: 'Expected impact', weight: 0.15, score: 80, note: 'May reduce AF burden and BP.' },
      ],
      why_patient: [
        { finding: 'Snoring 90–170 min/night, SpO₂ minimum 82–87%', source: 'sleep' },
        { finding: 'Wife reports breathing pauses ≥10 s', source: 'lifestyle' },
        { finding: 'AFib burden 18–48% of the day on the watch', source: 'fitness' },
        { finding: 'Epworth 13, dozes in the evening', source: 'wellness' },
      ],
      cautions: [],
      monitoring: ['AHI result', 'CPAP adherence via device data'],
      refs: ['aasm-osa-2017', 'acc-af-2023'],
    },
    {
      id: 'rh-ezetimibe', name: 'Add ezetimibe 10 mg to reach LDL <55', category: 'pharmacologic', status: 'consider', evidence_level: 'A', confidence: 'moderate',
      summary: 'LDL 74 on atorvastatin 80 mg; very-high-risk target <55.',
      description: 'With established coronary disease, ESC guidance targets LDL-C below 55 mg/dL. Adding ezetimibe lowers LDL by roughly 20–25% and reduced cardiovascular events in IMPROVE-IT.',
      action: 'Add ezetimibe 10 mg daily; recheck lipids in 8 weeks.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 88, note: 'IMPROVE-IT; ESC/EAS guideline.' },
        { dimension: 'Patient fit', weight: 0.25, score: 76, note: 'LDL 74 with CAD.' },
        { dimension: 'Safety', weight: 0.15, score: 92, note: 'Well tolerated.' },
        { dimension: 'Genomic alignment', weight: 0.1, score: 60, note: 'SLCO1B1 normal.' },
        { dimension: 'Feasibility', weight: 0.1, score: 85, note: 'One tablet.' },
        { dimension: 'Expected impact', weight: 0.15, score: 66, note: 'LDL ≈56–58 mg/dL.' },
      ],
      why_patient: [{ finding: 'LDL 74 mg/dL on atorvastatin 80 mg', source: 'bloodwork' }, { finding: 'Prior PCI (very high risk)', source: 'notes' }],
      cautions: [],
      monitoring: ['Lipids in 8 weeks'],
      refs: ['improveit-2015', 'esc-lipids-2019'],
    },
    {
      id: 'rh-ppi', name: 'Review omeprazole after clopidogrel stops', category: 'deprescribe', status: 'consider', evidence_level: 'B', confidence: 'moderate',
      summary: 'Omeprazole was started for dual therapy; it also blunts clopidogrel via CYP2C19.',
      description: 'Once clopidogrel is stopped and NSAIDs removed, the indication for a PPI may have resolved. Taper or switch to on-demand use. If a PPI is still needed while on clopidogrel, pantoprazole avoids the CYP2C19 interaction.',
      action: 'After stopping clopidogrel, taper omeprazole over 2–4 weeks.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 76, note: 'Deprescribing guideline.' },
        { dimension: 'Patient fit', weight: 0.25, score: 70, note: 'No GI bleed history.' },
        { dimension: 'Safety', weight: 0.2, score: 82, note: 'Rebound acid symptoms possible.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 60, note: 'CYP2C19 IM.' },
        { dimension: 'Feasibility', weight: 0.1, score: 80, note: 'Taper plan.' },
        { dimension: 'Expected impact', weight: 0.15, score: 50, note: 'Fewer pills; fewer long-term PPI risks.' },
      ],
      why_patient: [{ finding: 'Omeprazole 20 mg started with dual antithrombotic therapy', source: 'medications' }],
      cautions: [],
      monitoring: ['Reflux symptoms'],
      refs: ['ppi-deprescribe-2017', 'fda-clopi-ppi-2009'],
    },
    {
      id: 'rh-diet', name: 'Steady vitamin K intake and less grapefruit juice', category: 'lifestyle', status: 'consider', evidence_level: 'B', confidence: 'moderate',
      summary: 'Salad weeks then sandwich weeks track with INR swings; large grapefruit juice with atorvastatin 80 mg.',
      description: 'If warfarin continues, consistent (not reduced) vitamin K intake stabilises INR. Large daily amounts of grapefruit juice raise atorvastatin exposure. Both matter less after a switch to apixaban, though grapefruit still applies to the statin.',
      action: 'Keep greens consistent week to week; limit grapefruit juice to a small glass occasionally.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 72, note: 'Pharmacology reviews.' },
        { dimension: 'Patient fit', weight: 0.25, score: 82, note: 'Food log shows alternating greens.' },
        { dimension: 'Safety', weight: 0.2, score: 96, note: 'No risk.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 70, note: 'Warfarin-sensitive.' },
        { dimension: 'Feasibility', weight: 0.15, score: 70, note: 'Habit change.' },
        { dimension: 'Expected impact', weight: 0.15, score: 55, note: 'Steadier INR.' },
      ],
      why_patient: [{ finding: 'Large greens salads days 7–13, none days 0–6', source: 'nutrition' }, { finding: 'Large grapefruit juice every third breakfast', source: 'nutrition' }],
      cautions: [],
      monitoring: [],
      refs: ['holbrook-2005', 'bailey-2013'],
    },
    {
      id: 'rh-ginkgo', name: 'Ginkgo biloba for memory', category: 'nutraceutical', status: 'avoid', evidence_level: 'A', confidence: 'high',
      summary: 'No cognitive benefit in a large RCT, and bleeding risk with anticoagulation.',
      description: 'The GEM trial found no reduction in dementia with ginkgo. With an anticoagulant and an antiplatelet, the bleeding risk is real. Offer a cognitive screen if memory concerns persist; untreated sleep apnoea may contribute.',
      action: 'Stop ginkgo; consider MoCA screening; treat sleep apnoea.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 15, note: 'Large RCT negative.' },
        { dimension: 'Patient fit', weight: 0.25, score: 10, note: 'On anticoagulation.' },
        { dimension: 'Safety', weight: 0.25, score: 10, note: 'Bleeding.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 30, note: '—' },
        { dimension: 'Feasibility', weight: 0.1, score: 60, note: '—' },
        { dimension: 'Expected impact', weight: 0.1, score: 10, note: 'None expected.' },
      ],
      why_patient: [{ finding: 'Started ginkgo 120 mg 5 days ago', source: 'lifestyle' }, { finding: 'Warfarin + clopidogrel', source: 'medications' }],
      cautions: [],
      monitoring: [],
      refs: ['gem-2008', 'izzo-2009'],
    },
  ];

  return {
    id: 'p-robert',
    mrn: 'MX-318640',
    display_name: 'Robert Hale',
    given_name: 'Robert',
    initials: 'RH',
    age: 68,
    sex: 'male',
    birth_date: '1958-01-27',
    city: 'Arlington, VA',
    country: 'United States',
    timezone: 'America/New_York',
    languages: ['English'],
    occupation: 'Retired federal program manager; part-time consultant',
    headline: 'Atrial fibrillation on warfarin with labile INR and a warfarin-sensitive genotype; clopidogrel, NSAIDs and supplements stacking bleeding risk; suspected sleep apnoea.',
    tags: ['Anticoagulation', 'Cardiac', 'PGx', 'Sleep'],
    risk: { level: 'high', score: 83, drivers: ['INR 3.6 with bruising', 'Triple antithrombotic exposure', 'CKD 3a', 'Suspected OSA with AF'] },
    care_team: [
      { name: 'Dr. Adel Mansour', role: 'Internal medicine · precision health (lead)' },
      { name: 'Dr. Susan Whitaker', role: 'Cardiology' },
      { name: 'Anticoagulation clinic', role: 'INR management' },
    ],
    conditions: [
      { name: 'Persistent atrial fibrillation (CHA₂DS₂-VASc 4)', code: 'I48.19', since: '2021', status: 'active' },
      { name: 'Coronary artery disease, DES to LAD', code: 'I25.10', since: c.monthsAgo(20).slice(0, 7), status: 'active' },
      { name: 'Chronic kidney disease, stage 3a', code: 'N18.31', since: '2024', status: 'active' },
      { name: 'Hypertension', code: 'I10', since: '2009', status: 'active' },
      { name: 'Hyperlipidaemia', code: 'E78.5', since: '2009', status: 'active' },
      { name: 'Knee osteoarthritis, bilateral', code: 'M17.0', since: '2020', status: 'active' },
      { name: 'Suspected obstructive sleep apnoea', code: 'G47.33', since: c.monthsAgo(1).slice(0, 7), status: 'suspected' },
      { name: 'Prediabetes', code: 'R73.03', since: '2025', status: 'active' },
    ],
    allergies: [{ substance: 'Iodinated contrast', reaction: 'Hives (premedicate)', severity: 'mild' }],
    vitals: { measured_at: c.at(7, '10:20'), bp_systolic: 136, bp_diastolic: 78, heart_rate: 74, rhythm: 'Irregularly irregular', weight_kg: 91, height_cm: 175, bmi: 29.7, neck_cm: 44, spo2: 95, temperature_c: 36.6 },
    vitals_trend: daily(8, 304, (d, r) => ({ date: c.date(d * 7), bp_systolic: Math.round(132 + r() * 8), bp_diastolic: Math.round(74 + r() * 6), weight_kg: round(90.6 + r() * 0.9, 1) })),
    labs,
    genomics: {
      test: 'MEDX PGx 32-gene panel',
      lab: 'Synthetic Genomics Lab (demo)',
      reported_at: c.date(64),
      variants: [
        { gene: 'CYP2C9', variant: '*1/*3', genotype: '*1/*3', phenotype: 'Intermediate metaboliser', implication: 'Slower S-warfarin clearance: lower dose, higher over-anticoagulation risk.', actionability: 'actionable', guideline: 'CPIC 2017' },
        { gene: 'VKORC1', variant: '−1639G>A (rs9923231)', genotype: 'G/A', phenotype: 'Increased warfarin sensitivity', implication: 'Lower warfarin dose requirement.', actionability: 'actionable', guideline: 'CPIC 2017' },
        { gene: 'CYP2C19', variant: '*1/*2', genotype: '*1/*2', phenotype: 'Intermediate metaboliser', implication: 'Reduced clopidogrel activation; prefer alternatives when an antiplatelet is indicated.', actionability: 'actionable', guideline: 'CPIC 2022' },
        { gene: 'CYP4F2', variant: '*1/*1', genotype: '*1/*1', phenotype: 'Normal', implication: 'No warfarin dose adjustment from CYP4F2.', actionability: 'informational' },
        { gene: 'SLCO1B1', variant: '*1/*1', genotype: '*1/*1', phenotype: 'Normal function', implication: 'Standard statin myopathy risk.', actionability: 'informational' },
      ],
    },
    medications: [
      { id: 'rh-m1', agent: 'warfarin', name: 'Warfarin', dose: '5 mg (3 mg Mon/Fri)', frequency: 'Once daily, evening', route: 'Oral', indication: 'Atrial fibrillation', started: '2021-06', prescriber: 'Anticoagulation clinic', adherence_pct: 91 },
      { id: 'rh-m2', agent: 'clopidogrel', name: 'Clopidogrel', dose: '75 mg', frequency: 'Once daily', route: 'Oral', indication: 'Post-PCI (DES to LAD)', started: c.monthsAgo(20).slice(0, 7), prescriber: 'Dr. Susan Whitaker', adherence_pct: 95 },
      { id: 'rh-m3', agent: 'omeprazole', name: 'Omeprazole', dose: '20 mg', frequency: 'Once daily', route: 'Oral', indication: 'GI protection on dual therapy', started: c.monthsAgo(20).slice(0, 7), prescriber: 'Dr. Susan Whitaker', adherence_pct: 90 },
      { id: 'rh-m4', agent: 'metoprolol', name: 'Metoprolol succinate', dose: '50 mg', frequency: 'Once daily', route: 'Oral', indication: 'AF rate control, CAD', started: '2021-06', prescriber: 'Dr. Susan Whitaker', adherence_pct: 96 },
      { id: 'rh-m5', agent: 'atorvastatin', name: 'Atorvastatin', dose: '80 mg', frequency: 'Nightly', route: 'Oral', indication: 'CAD secondary prevention', started: c.monthsAgo(20).slice(0, 7), prescriber: 'Dr. Susan Whitaker', adherence_pct: 94 },
      { id: 'rh-m6', agent: 'losartan', name: 'Losartan', dose: '50 mg', frequency: 'Once daily', route: 'Oral', indication: 'Hypertension, CKD', started: '2019-02', prescriber: 'Dr. Adel Mansour', adherence_pct: 95 },
      { id: 'rh-m7', agent: 'ibuprofen', name: 'Ibuprofen (OTC)', dose: '400 mg', frequency: 'As needed, ≈4×/week', route: 'Oral', indication: 'Knee pain (self-directed)', started: '2025', prescriber: 'Self (OTC)', adherence_pct: null },
    ],
    supplements: [
      { id: 'rh-s1', agent: 'fish_oil', name: 'Fish oil', dose: '1 g', frequency: 'Daily', reason: 'Heart health', since: '2022' },
      { id: 'rh-s2', agent: 'turmeric', name: 'Turmeric / curcumin', dose: '1,000 mg', frequency: 'Daily', reason: 'Joint pain', since: c.date(5) },
      { id: 'rh-s3', agent: 'ginkgo', name: 'Ginkgo biloba', dose: '120 mg', frequency: 'Daily', reason: 'Memory', since: c.date(5) },
      { id: 'rh-s4', agent: 'glucosamine', name: 'Glucosamine sulfate', dose: '1,500 mg', frequency: 'Daily', reason: 'Knees', since: '2024' },
    ],
    dietary_agents: ['grapefruit', 'leafy_greens', 'alcohol', 'coffee'],
    nutrition: {
      pattern: 'American: alternating salad weeks and sandwich weeks; regular red meat',
      kcal_avg: 2350, carbs_pct: 44, protein_pct: 19, fat_pct: 37, sodium_mg: 3400, fiber_g: 19, added_sugar_g: 34, caffeine_mg: 200, alcohol_units_week: 8, water_l: 1.5,
      highlights: ['Salmon weekly', 'Oatmeal and berries some mornings'],
      concerns: ['Vitamin K intake swings week to week', 'Large grapefruit juice with atorvastatin 80 mg', 'Bourbon ≈8 units/week'],
    },
    lifestyle: { smoking: 'Former smoker (30 pack-years, quit 2010)', alcohol: '≈8 units/week (bourbon)', caffeine: '≈200 mg/day', screen_time_h: 5, stressors: ['Knee pain limiting activity'], social: 'Married; wife is an engaged caregiver; grandchildren nearby' },
    work: { role: 'Retired; part-time program consultant', schedule: 'Remote, ≈15 h/week', hours_week: 15, sedentary_hours_day: 8, stress: 3, exposures: 'None notable', travel: 'Occasional' },
    sleep: { avg_hours: round(avg(sleepSeries.map((s) => s.hours)), 1), efficiency_pct: 76, latency_min: 12, quality_avg: round(avg(sleepSeries.map((s) => s.quality)), 1), bedtime: '22:45', wake: '06:30', notes: 'Loud snoring and witnessed apnoeas; dozes in the evening', screening: { tool: 'STOP-BANG', score: 6, interpretation: 'High OSA risk' }, series: sleepSeries },
    fitness: { steps_avg: Math.round(avg(fitSeries.map((s) => s.steps))), active_minutes_week: 95, resting_hr: 74, vo2max_est: 24, notes: 'Golf weekly with a cart; walking limited by knee pain; watch reports AF burden', series: fitSeries },
    wellness: { mood_avg: round(avg(moodSeries.map((s) => s.mood)), 1), stress_avg: round(avg(moodSeries.map((s) => s.stress)), 1), energy_avg: round(avg(moodSeries.map((s) => s.energy)), 1), screening: [{ tool: 'Epworth', score: 13, interpretation: 'Excessive daytime sleepiness' }, { tool: 'PHQ-2', score: 0, interpretation: 'Negative' }], series: moodSeries },
    reported,
    appointments: [
      { id: 'rh-a1', start: clinic.at(0, '15:00'), reason: 'Anticoagulation review: INR 3.6, bruising', channel: 'telehealth', status: 'scheduled' },
      { id: 'rh-a2', start: clinic.ahead(21, '17:00'), reason: 'Cardiology co-review', channel: 'clinic', status: 'scheduled' },
    ],
    worklist: { time: '15:00', reason: 'Anticoagulation review — INR 3.6, bruising', channel: 'telehealth', status: 'scheduled', flags: [{ kind: 'critical_result', label: 'INR 3.6', severity: 'critical' }, { kind: 'interaction', label: 'Warfarin + clopidogrel + ibuprofen', severity: 'critical' }, { kind: 'precision', label: 'CYP2C9/VKORC1', severity: 'info' }] },
    timeline: [
      { at: c.at(3, '09:30'), type: 'lab', label: 'Home INR 3.6' },
      { at: c.at(5, '08:00'), type: 'supplement', label: 'Started ginkgo and turmeric (self)' },
      { at: c.at(9, '10:00'), type: 'patient_report', label: 'Caregiver note: witnessed apnoeas' },
      { at: c.at(64, '12:00'), type: 'genomics', label: 'PGx: CYP2C9 *1/*3, VKORC1 G/A, CYP2C19 *1/*2' },
      { at: c.at(608, '08:00'), type: 'procedure', label: 'PCI: drug-eluting stent to LAD' },
    ],
    care_plan: [
      { goal: 'Anticoagulation', target: 'Stable, low bleeding risk', current: 'TTR 52%', status: 'off-track' },
      { goal: 'LDL cholesterol', target: '<55 mg/dL', current: '74 mg/dL', status: 'off-track' },
      { goal: 'Blood pressure', target: '<130/80', current: '136/78', status: 'improving' },
      { goal: 'Kidney function', target: 'Preserve eGFR', current: '52 (falling)', status: 'off-track' },
      { goal: 'Sleep apnoea', target: 'Diagnosed and treated', current: 'Suspected', status: 'not started' },
    ],
    precision: {
      headline: 'Bleeding-risk reduction: simplify antithrombotic therapy and remove hidden contributors',
      summary: 'Warfarin-sensitive genetics, an expired indication for clopidogrel, NSAIDs and new supplements combine into a high bleeding risk. Switching to apixaban and stopping the extras gives the largest safety gain; a sleep study addresses the AF driver.',
      signature: { title: 'Antithrombotic burden signature', summary: 'High CHA₂DS₂-VASc with high bleeding exposure; pharmacogenomic warfarin sensitivity; probable OSA contributing to AF burden.', markers: [{ gene: 'CYP2C9', variant: '*1/*3', effect: 'Warfarin sensitivity' }, { gene: 'VKORC1', variant: 'G/A', effect: 'Warfarin sensitivity' }, { gene: 'CYP2C19', variant: '*1/*2', effect: 'Reduced clopidogrel effect' }] },
      next_best_test: { name: 'Home sleep apnoea test', rationale: 'High pre-test probability; treating OSA can lower AF burden.' },
      routes,
    },
    data_sources: [
      { id: 'bloodwork', kind: 'bloodwork', label: 'Blood work & INR', source: 'Synthetic reference lab + CoaguChek', updated: c.date(3), completeness: 90, items: labs.length, signals: ['INR 3.6 ↑', 'TTR 52%', 'eGFR 52 ↓', 'Hb 12.9 ↓', 'LDL 74'] },
      { id: 'dna', kind: 'dna', label: 'DNA (pharmacogenomics)', source: 'MEDX PGx 32-gene panel', updated: c.date(64), completeness: 100, items: 5, signals: ['CYP2C9 *1/*3', 'VKORC1 G/A', 'CYP2C19 *1/*2'] },
      { id: 'medications', kind: 'medications', label: 'Medications & supplements', source: 'Prescriptions + OTC + patient-reported', updated: c.date(5), completeness: 92, items: 11, signals: ['7 medicines incl. OTC ibuprofen', '4 supplements, 3 bleed-relevant'] },
      { id: 'vitals', kind: 'vitals', label: 'Vitals', source: 'Clinic + home cuff', updated: c.date(7), completeness: 85, items: 18, signals: ['Irregular rhythm', 'Neck 44 cm', 'BMI 29.7'] },
      { id: 'nutrition', kind: 'nutrition', label: 'Nutrition profile', source: 'MEDX app food log (14 days)', updated: c.date(0), completeness: 86, items: reported.filter((e) => e.category === 'food').length, signals: ['Vitamin K swings', 'Grapefruit juice', 'Alcohol ≈8 units/week'] },
      { id: 'lifestyle', kind: 'lifestyle', label: 'Lifestyle profile', source: 'MEDX app + caregiver notes', updated: c.date(5), completeness: 78, items: 3, signals: ['Witnessed apnoeas', 'New supplements'] },
      { id: 'work', kind: 'work', label: 'Work & occupational', source: 'Intake', updated: c.date(2), completeness: 70, items: 2, signals: ['≈15 h/week remote', 'Low stress'] },
      { id: 'sleep', kind: 'sleep', label: 'Sleep', source: 'Apple Watch (14 nights)', updated: c.date(0), completeness: 100, items: 14, signals: ['SpO₂ dips to 82%', 'Snoring 2+ h/night', 'STOP-BANG 6'] },
      { id: 'fitness', kind: 'fitness', label: 'Fitness, activity & rhythm', source: 'Apple Watch (AFib History)', updated: c.date(0), completeness: 100, items: 14, signals: ['AF burden 18–48%', '3,900 steps/day'] },
      { id: 'wellness', kind: 'wellness', label: 'Wellness & symptoms', source: 'MEDX app check-in', updated: c.date(0), completeness: 90, items: 23, signals: ['Ibuprofen 8/14 days', 'Bruising', 'Epworth 13'] },
      { id: 'notes', kind: 'notes', label: 'Clinical notes & procedures', source: 'EHR (FHIR R4, synthetic)', updated: c.date(30), completeness: 84, items: 21, signals: ['PCI 20 months ago', 'Contrast allergy'] },
    ],
    released: [
      { item_id: 'rh-rel-1', kind: 'health_report', label: 'INR and kidney results', summary: 'Your INR was 3.6, above the target range of 2–3. Please avoid ibuprofen. Dr. Mansour will discuss a simpler blood thinner at your visit.', released_at: c.at(2, '10:00') },
    ],
    reminders: [
      { delivery_id: 'rh-r1', title: 'Warfarin 5 mg', detail: 'Evening', status: 'due', when_label: '18:00' },
      { delivery_id: 'rh-r2', title: 'Metoprolol 50 mg', detail: 'Morning', status: 'completed', when_label: 'Taken 07:45' },
    ],
  };
}
