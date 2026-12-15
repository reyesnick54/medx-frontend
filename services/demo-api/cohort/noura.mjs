// SYNTHETIC PATIENT — fictional person. Any resemblance to a real person is coincidental.
import { avg, daily, lab, makeClock, round } from './build.mjs';

export function buildNoura(now) {
  const c = makeClock(180, now);
  const trainingDays = [13, 12, 11, 9, 8, 6, 5, 4, 2, 1, 0];
  const sleepSeries = daily(14, 401, (d, r) => {
    const late = trainingDays.includes(d);
    return { date: c.date(d), hours: round(late ? 5.8 + r() * 0.9 : 7.0 + r() * 1.0, 1), quality: late ? 3 : 4, latency_min: Math.round(late ? 35 + r() * 20 : 15 + r() * 10) };
  });
  const fitSeries = daily(14, 402, (d, r) => {
    const t = trainingDays.includes(d);
    return { date: c.date(d), steps: Math.round(t ? 11000 + r() * 2500 : 7000 + r() * 1500), active_min: t ? Math.round(70 + r() * 15) : 25, hrv_ms: Math.round(78 - (13 - d) * 1.1 + r() * 4), session: t ? (d % 3 === 0 ? 'Olympic lifting + metcon' : d % 3 === 1 ? 'Gymnastics + intervals' : 'Heavy squats + rowing') : null };
  });
  const moodSeries = daily(14, 403, (d, r) => ({ date: c.date(d), mood: r() > 0.3 ? 4 : 3, stress: r() > 0.6 ? 4 : 3, energy: d <= 4 ? (r() > 0.5 ? 3 : 2) : r() > 0.4 ? 4 : 3 }));

  const reported = [];
  for (let d = 13; d >= 0; d -= 1) {
    const s = sleepSeries[13 - d];
    const f = fitSeries[13 - d];
    const m = moodSeries[13 - d];
    reported.push({ id: `nh-sl-${d}`, at: c.at(d, '07:40'), category: 'sleep', title: `${s.hours} h sleep`, detail: `Asleep after ${s.latency_min} min`, values: { hours: s.hours, quality: s.quality, latency_min: s.latency_min }, source: 'WHOOP' });
    reported.push({ id: `nh-ft-${d}`, at: c.at(d, f.session ? '22:30' : '20:00'), category: 'fitness', title: f.session ? `${f.session}, ${f.active_min} min` : `Rest day · ${f.steps.toLocaleString('en-US')} steps`, detail: f.session ? `Box session 21:00; HRV ${f.hrv_ms} ms` : `Mobility work; HRV ${f.hrv_ms} ms`, values: { steps: f.steps, active_min: f.active_min, hrv_ms: f.hrv_ms }, source: 'WHOOP' });
    reported.push({ id: `nh-wb-${d}`, at: c.at(d, '23:15'), category: 'wellness', title: `Mood ${m.mood}/5 · energy ${m.energy}/5`, detail: m.energy <= 2 ? 'Legs heavy, motivation down' : 'Felt strong', values: m, source: 'MEDX app' });
    reported.push({ id: `nh-fd-1-${d}`, at: c.at(d, '09:30'), category: 'food', title: 'Breakfast', detail: 'Greek yoghurt, oats, whey shake, black coffee', values: { kcal: 520, protein_g: 48, caffeine_mg: 120 }, source: 'MEDX app' });
    reported.push({ id: `nh-fd-2-${d}`, at: c.at(d, '14:00'), category: 'food', title: 'Lunch', detail: d % 2 ? 'Chicken, quinoa, roasted vegetables' : 'Salmon poke bowl', values: { kcal: 640, protein_g: 45 }, source: 'MEDX app' });
    if (f.session) reported.push({ id: `nh-pw-${d}`, at: c.at(d, '20:20'), category: 'lifestyle', title: 'Pre-workout (300 mg caffeine)', detail: 'Taken 40 minutes before the 21:00 session', values: { caffeine_mg: 300 }, source: 'MEDX app' });
    reported.push({ id: `nh-fd-3-${d}`, at: c.at(d, f.session ? '23:00' : '20:30'), category: 'food', title: 'Dinner', detail: f.session ? 'Rice, lean beef, dates, creatine 5 g' : 'Lentil soup, salad, grilled halloumi', values: { kcal: f.session ? 820 : 560, protein_g: f.session ? 52 : 30 }, source: 'MEDX app' });
    if (d % 3 === 0) reported.push({ id: `nh-wk-${d}`, at: c.at(d, '01:30'), category: 'work', title: 'Late design sprint', detail: 'Worked until 01:30 on a product launch', values: { hours: 11, stress: 4 }, source: 'MEDX app' });
  }
  reported.push(
    { id: 'nh-sx-1', at: c.at(3, '12:00'), category: 'symptom', title: 'Left calf ache after flight', detail: 'Flew Riyadh–London (6.5 h) for work; mild ache, no swelling', values: { severity: 2 }, source: 'MEDX app' },
    { id: 'nh-ls-1', at: c.at(2, '18:00'), category: 'lifestyle', title: 'Considering berberine', detail: '“Saw it recommended for PCOS — can I add it?”', values: {}, source: 'MEDX app message' },
    { id: 'nh-cy-1', at: c.at(9, '08:00'), category: 'symptom', title: 'Breakthrough spotting', detail: 'Day 16 of pill pack', values: {}, source: 'MEDX app cycle log' },
    { id: 'nh-sx-2', at: c.at(1, '09:00'), category: 'symptom', title: 'Acne flare on jawline', detail: 'Moderate, 6–8 inflamed spots', values: { severity: 4 }, source: 'MEDX app' },
  );

  const labs = [
    lab(c, { code: 'glucose_fasting', name: 'Fasting glucose', panel: 'Metabolic', value: 94, unit: 'mg/dL', low: 70, high: 99, drawnDaysAgo: 25 }),
    lab(c, { code: 'insulin_fasting', name: 'Fasting insulin', panel: 'Metabolic', value: 18, unit: 'µIU/mL', low: 2.6, high: 24.9, drawnDaysAgo: 25, history: [[8, 22]] }),
    lab(c, { code: 'homa_ir', name: 'HOMA-IR (calculated)', panel: 'Metabolic', value: 4.2, unit: 'index', low: null, high: 2.5, drawnDaysAgo: 25, history: [[8, 5.3]], note: 'Insulin resistance' }),
    lab(c, { code: 'hba1c', name: 'HbA1c', panel: 'Metabolic', value: 5.5, unit: '%', low: 4.0, high: 5.6, drawnDaysAgo: 25 }),
    lab(c, { code: 'testosterone', name: 'Total testosterone', panel: 'Hormones', value: 62, unit: 'ng/dL', low: 8, high: 60, drawnDaysAgo: 25, history: [[8, 74]] }),
    lab(c, { code: 'shbg', name: 'SHBG', panel: 'Hormones', value: 168, unit: 'nmol/L', low: 18, high: 144, drawnDaysAgo: 25, note: 'Raised by the combined pill' }),
    lab(c, { code: 'vitd', name: 'Vitamin D (25-OH)', panel: 'Nutrients', value: 24, unit: 'ng/mL', low: 30, high: 100, drawnDaysAgo: 25, history: [[8, 14]] }),
    lab(c, { code: 'ferritin', name: 'Ferritin', panel: 'Iron', value: 28, unit: 'ng/mL', low: 15, high: 150, drawnDaysAgo: 25, note: 'Low-normal for an endurance athlete' }),
    lab(c, { code: 'hb', name: 'Haemoglobin', panel: 'Blood count', value: 12.8, unit: 'g/dL', low: 12.0, high: 15.5, drawnDaysAgo: 25 }),
    lab(c, { code: 'potassium', name: 'Potassium', panel: 'Electrolytes', value: 4.4, unit: 'mmol/L', low: 3.5, high: 5.1, drawnDaysAgo: 25 }),
    lab(c, { code: 'creatinine', name: 'Creatinine', panel: 'Kidney', value: 1.05, unit: 'mg/dL', low: 0.5, high: 1.0, drawnDaysAgo: 25, note: 'Creatine supplementation and muscle mass raise creatinine' }),
    lab(c, { code: 'egfr', name: 'eGFR', panel: 'Kidney', value: 74, unit: 'mL/min/1.73m²', low: 60, high: null, drawnDaysAgo: 25, note: 'Likely underestimated (creatine, muscle mass); cystatin C advised' }),
    lab(c, { code: 'ck', name: 'Creatine kinase', panel: 'Muscle', value: 640, unit: 'U/L', low: 26, high: 192, drawnDaysAgo: 25, note: 'Drawn the morning after a heavy session' }),
    lab(c, { code: 'tg', name: 'Triglycerides', panel: 'Lipids', value: 142, unit: 'mg/dL', low: null, high: 150, drawnDaysAgo: 25 }),
    lab(c, { code: 'hdl', name: 'HDL cholesterol', panel: 'Lipids', value: 48, unit: 'mg/dL', low: 50, high: null, drawnDaysAgo: 25 }),
    lab(c, { code: 'ldl', name: 'LDL cholesterol', panel: 'Lipids', value: 104, unit: 'mg/dL', low: null, high: 130, drawnDaysAgo: 25 }),
    lab(c, { code: 'tsh', name: 'TSH', panel: 'Thyroid', value: 1.8, unit: 'mIU/L', low: 0.4, high: 4.0, drawnDaysAgo: 25 }),
  ];

  const routes = [
    {
      id: 'nh-contraception', urgent: true, name: 'Stop the estrogen-containing pill; switch to a levonorgestrel IUD or progestin-only method', category: 'pharmacologic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'Heterozygous factor V Leiden makes combined hormonal contraception category 4 (unacceptable risk).',
      description: 'She takes ethinylestradiol/drospirenone, and her genomic panel shows heterozygous factor V Leiden. US MEC rates combined hormonal contraception as category 4 with known thrombogenic mutations, and drospirenone pills carry higher VTE risk than levonorgestrel pills. A recent long-haul flight with calf ache adds to the urgency. A levonorgestrel IUD gives contraception and cycle control without estrogen; acne can be managed with topical therapy or spironolactone (with reliable contraception).',
      action: 'Same-day: assess left calf (Wells score, D-dimer/ultrasound if indicated); counsel and switch to a non-estrogen method; arrange LNG-IUD insertion.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 96, note: 'US MEC 2024; large Danish cohort.' },
        { dimension: 'Patient fit', weight: 0.25, score: 96, note: 'F5 rs6025 G/A on EE/drospirenone; recent 6.5 h flight; calf ache.' },
        { dimension: 'Safety', weight: 0.2, score: 98, note: 'Removes a major VTE risk.' },
        { dimension: 'Genomic alignment', weight: 0.2, score: 99, note: 'Directly actionable thrombophilia result.' },
        { dimension: 'Feasibility', weight: 0.05, score: 80, note: 'IUD insertion needs an appointment.' },
        { dimension: 'Expected impact', weight: 0.1, score: 92, note: 'Large absolute VTE risk reduction.' },
      ],
      why_patient: [
        { finding: 'Factor V Leiden (F5 rs6025) G/A — heterozygous', source: 'dna' },
        { finding: 'Ethinylestradiol 0.03 mg / drospirenone 3 mg daily since 2023', source: 'medications' },
        { finding: 'Left calf ache after a 6.5-hour flight 3 days ago', source: 'wellness' },
        { finding: 'Breakthrough spotting on day 16', source: 'wellness' },
      ],
      cautions: ['Rule out DVT before discharge from the visit', 'Bridge with a progestin-only pill until the IUD is placed'],
      monitoring: ['Calf symptoms', 'Cycle and acne after switch'],
      refs: ['us-mec-2024', 'lidegaard-2011', 'pcos-2023'],
    },
    {
      id: 'nh-caffeine', name: 'Cap caffeine at 300 mg/day and none after 14:00', category: 'lifestyle', status: 'recommended', evidence_level: 'B', confidence: 'moderate',
      summary: 'About 520 mg/day including a 300 mg pre-workout at 20:20; slow CYP1A2 genotype; long sleep latency.',
      description: 'She is a slow caffeine metaboliser (CYP1A2), and ethinylestradiol roughly halves caffeine clearance. A 300 mg pre-workout taken 40 minutes before a 21:00 session keeps caffeine high at bedtime, consistent with her 35–55 minute sleep latency on training days. In slow metabolisers, high coffee intake has been linked with higher cardiovascular risk.',
      action: 'Switch to a stimulant-free pre-workout on evening sessions; caffeine cut-off 14:00; total ≤300 mg/day.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 74, note: 'RCT on caffeine timing; cohort data on CYP1A2.' },
        { dimension: 'Patient fit', weight: 0.25, score: 92, note: '≈520 mg/day; late dosing; latency 35–55 min.' },
        { dimension: 'Safety', weight: 0.15, score: 96, note: 'No risk; mild withdrawal.' },
        { dimension: 'Genomic alignment', weight: 0.15, score: 88, note: 'CYP1A2 slow metaboliser.' },
        { dimension: 'Feasibility', weight: 0.1, score: 70, note: 'Habitual pre-workout use.' },
        { dimension: 'Expected impact', weight: 0.15, score: 74, note: 'Faster sleep onset, better recovery.' },
      ],
      why_patient: [
        { finding: 'CYP1A2 rs762551 A/C — slow metaboliser phenotype', source: 'dna' },
        { finding: 'Pre-workout 300 mg at 20:20 on 11 of 14 days', source: 'lifestyle' },
        { finding: 'Sleep latency 35–55 min on training nights', source: 'sleep' },
        { finding: 'Ethinylestradiol slows caffeine clearance', source: 'medications' },
      ],
      cautions: [],
      monitoring: ['Sleep latency and HRV in WHOOP data'],
      refs: ['drake-2013', 'clark-2017', 'cornelis-2006', 'abernethy-1985'],
    },
    {
      id: 'nh-recovery', name: 'Deload week guided by HRV, then cap high-intensity sessions at 4/week', category: 'lifestyle', status: 'recommended', evidence_level: 'C', confidence: 'moderate',
      summary: 'HRV has fallen from about 78 to 64 ms over 2 weeks with lower energy: early overreaching.',
      description: 'A steady HRV decline with lower energy and heavy legs, during 11 sessions in 14 days plus late work sprints and short sleep, suggests functional overreaching. A one-week deload and protecting sleep usually restore HRV; the CK of 640 drawn after a heavy session supports scheduling recovery.',
      action: 'Deload 7 days (≤60% volume); repeat CK after 72 h rest; keep sessions before 19:00 where possible.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 58, note: 'Consensus statement; HRV-guided training trials are small.' },
        { dimension: 'Patient fit', weight: 0.3, score: 86, note: 'HRV down ≈14 ms; energy 2–3/5 last 5 days.' },
        { dimension: 'Safety', weight: 0.15, score: 96, note: 'Low risk.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.15, score: 66, note: 'Competitive athlete mindset.' },
        { dimension: 'Expected impact', weight: 0.15, score: 70, note: 'Performance and mood recovery.' },
      ],
      why_patient: [
        { finding: 'HRV trend ≈78 → 64 ms over 14 days', source: 'fitness' },
        { finding: '11 high-intensity sessions in 14 days', source: 'fitness' },
        { finding: 'Energy 2–3/5 on the last 5 days', source: 'wellness' },
        { finding: 'Late design sprints until 01:30', source: 'work' },
      ],
      cautions: [],
      monitoring: ['HRV 7-day average', 'Session RPE'],
      refs: ['meeusen-2013', 'aasm-sleep-2015'],
    },
    {
      id: 'nh-metformin', name: 'Increase metformin XR to 1,500 mg for insulin resistance', category: 'pharmacologic', status: 'consider', evidence_level: 'B', confidence: 'moderate',
      summary: 'HOMA-IR 4.2 on 750 mg; metformin is guideline-endorsed for metabolic features of PCOS.',
      description: 'The 2023 international PCOS guideline supports metformin for metabolic features, especially when estrogen-containing pills are unsuitable. Titrating XR to 1,500 mg with the evening meal improves insulin sensitivity; GI effects are usually mild with XR.',
      action: 'Increase to 1,500 mg XR with dinner over 2 weeks; check B12 yearly.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 76, note: 'PCOS guideline; RCTs.' },
        { dimension: 'Patient fit', weight: 0.25, score: 78, note: 'HOMA-IR 4.2, improving from 5.3.' },
        { dimension: 'Safety', weight: 0.15, score: 86, note: 'GI effects; no lactic-acidosis risk factors.' },
        { dimension: 'Genomic alignment', weight: 0.1, score: 55, note: 'FTO risk allele supports metabolic focus.' },
        { dimension: 'Feasibility', weight: 0.1, score: 82, note: 'Already tolerating 750 mg.' },
        { dimension: 'Expected impact', weight: 0.15, score: 62, note: 'Better insulin sensitivity; possible cycle regularity.' },
      ],
      why_patient: [{ finding: 'HOMA-IR 4.2; fasting insulin 18', source: 'bloodwork' }, { finding: 'Metformin XR 750 mg since 2024', source: 'medications' }, { finding: 'FTO rs9939609 A/T', source: 'dna' }],
      cautions: ['Hold before contrast studies and during dehydration'],
      monitoring: ['HOMA-IR in 6 months'],
      refs: ['pcos-2023'],
    },
    {
      id: 'nh-labs', name: 'Repeat CK and creatinine after 72 h rest; add cystatin C', category: 'diagnostic', status: 'consider', evidence_level: 'B', confidence: 'moderate',
      summary: 'CK 640 drawn the morning after heavy squats; creatinine 1.05 on creatine 5 g/day.',
      description: 'Exercise raises CK for days and creatine supplementation raises serum creatinine without kidney injury. Repeating after rest, and estimating kidney function with cystatin C, avoids a false CKD label.',
      action: 'Repeat CK and creatinine after 72 h without training; add cystatin C–based eGFR.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 70, note: 'ISSN position stand.' },
        { dimension: 'Patient fit', weight: 0.3, score: 84, note: 'Timing and supplement explain both values.' },
        { dimension: 'Safety', weight: 0.15, score: 98, note: 'Blood test.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.15, score: 80, note: 'Needs 3 rest days.' },
        { dimension: 'Expected impact', weight: 0.15, score: 55, note: 'Avoids mislabelling.' },
      ],
      why_patient: [{ finding: 'CK 640 U/L the morning after a heavy session', source: 'bloodwork' }, { finding: 'Creatine 5 g daily; creatinine 1.05', source: 'nutrition' }],
      cautions: [],
      monitoring: [],
      refs: ['issn-creatine-2017'],
    },
    {
      id: 'nh-vitd', name: 'Vitamin D3 2,000 IU daily (not megadoses)', category: 'nutraceutical', status: 'consider', evidence_level: 'B', confidence: 'moderate',
      summary: '25-OH D 24 ng/mL (up from 14) on 4,000 IU; covered clothing and indoor work.',
      description: 'Levels are improving; a maintenance dose avoids the excess that some athletes self-prescribe. Routine repeat testing is not needed if symptoms are absent.',
      action: 'Reduce to 2,000 IU daily maintenance.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 62, note: 'Guideline-supported repletion.' },
        { dimension: 'Patient fit', weight: 0.25, score: 66, note: 'Improving level.' },
        { dimension: 'Safety', weight: 0.2, score: 95, note: 'Safe.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.15, score: 92, note: 'Easy.' },
        { dimension: 'Expected impact', weight: 0.15, score: 45, note: 'Bone health for a loading athlete.' },
      ],
      why_patient: [{ finding: 'Vitamin D 14 → 24 ng/mL', source: 'bloodwork' }, { finding: 'Indoor work, covered clothing', source: 'lifestyle' }],
      cautions: [],
      monitoring: [],
      refs: ['holick-2011', 'demay-2024'],
    },
    {
      id: 'nh-inositol', name: 'Continue myo-inositol 2 g twice daily', category: 'nutraceutical', status: 'consider', evidence_level: 'C', confidence: 'low',
      summary: 'Low-risk adjunct with modest metabolic evidence; fine to continue if she values it.',
      description: 'Meta-analysis suggests modest improvements in some hormonal and metabolic markers, though trials are small. No meaningful interactions with her medicines.',
      action: 'Continue; reassess at 6 months.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 52, note: 'Small trials; guideline calls evidence limited.' },
        { dimension: 'Patient fit', weight: 0.25, score: 66, note: 'PCOS with insulin resistance.' },
        { dimension: 'Safety', weight: 0.2, score: 95, note: 'Very safe.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.1, score: 88, note: 'Already taking.' },
        { dimension: 'Expected impact', weight: 0.15, score: 40, note: 'Modest.' },
      ],
      why_patient: [{ finding: 'Myo-inositol 2 g twice daily since 2025', source: 'medications' }, { finding: 'HOMA-IR 4.2', source: 'bloodwork' }],
      cautions: [],
      monitoring: [],
      refs: ['unfer-2017', 'pcos-2023'],
    },
    {
      id: 'nh-berberine', name: 'Add berberine (patient request)', category: 'nutraceutical', status: 'hold', evidence_level: 'C', confidence: 'low',
      summary: 'Duplicates metformin with more GI effects and weaker evidence in PCOS.',
      description: 'Small trials show metabolic effects in PCOS, but berberine overlaps with metformin, adds GI side effects and has variable quality. Increasing metformin achieves the same goal with better evidence.',
      action: 'Reply: hold berberine; we are increasing metformin instead.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 42, note: 'Small, short trials.' },
        { dimension: 'Patient fit', weight: 0.25, score: 35, note: 'Already on metformin.' },
        { dimension: 'Safety', weight: 0.2, score: 55, note: 'GI effects; interactions.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.1, score: 60, note: '—' },
        { dimension: 'Expected impact', weight: 0.15, score: 30, note: 'Marginal.' },
      ],
      why_patient: [{ finding: 'Asked about adding berberine', source: 'lifestyle' }, { finding: 'Metformin XR 750 mg', source: 'medications' }],
      cautions: [],
      monitoring: [],
      refs: ['wei-2012', 'yin-2008'],
    },
  ];

  return {
    id: 'p-noura',
    mrn: 'MX-429157',
    display_name: 'Noura Al-Harbi',
    given_name: 'Noura',
    initials: 'NH',
    age: 29,
    sex: 'female',
    birth_date: '1997-04-11',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    timezone: 'Asia/Riyadh',
    languages: ['Arabic', 'English'],
    occupation: 'UX designer (hybrid); competitive CrossFit athlete',
    headline: 'PCOS with insulin resistance on an estrogen-containing pill despite heterozygous factor V Leiden; high caffeine with slow CYP1A2; early overreaching.',
    tags: ['PCOS', 'Thrombophilia', 'PGx', 'Sport'],
    risk: { level: 'high', score: 71, drivers: ['Factor V Leiden on combined pill', 'Calf ache after long flight', 'Caffeine ≈520 mg/day'] },
    care_team: [
      { name: 'Dr. Adel Mansour', role: 'Internal medicine · precision health (lead)' },
      { name: 'Dr. Hala Al-Dosari', role: 'Obstetrics & gynaecology' },
      { name: 'Coach Majed', role: 'Strength & conditioning (shared with consent)' },
    ],
    conditions: [
      { name: 'Polycystic ovary syndrome', code: 'E28.2', since: '2022', status: 'active' },
      { name: 'Insulin resistance', code: 'E88.81', since: '2022', status: 'active' },
      { name: 'Heterozygous factor V Leiden (genomic finding)', code: 'D68.51', since: c.monthsAgo(1).slice(0, 7), status: 'active' },
      { name: 'Vitamin D deficiency', code: 'E55.9', since: '2025', status: 'improving' },
      { name: 'Acne vulgaris', code: 'L70.0', since: '2019', status: 'active' },
    ],
    allergies: [],
    vitals: { measured_at: c.at(25, '08:30'), bp_systolic: 114, bp_diastolic: 70, heart_rate: 58, rhythm: 'Regular', weight_kg: 67, height_cm: 161, bmi: 25.8, waist_cm: 76, body_fat_pct: 24, spo2: 99, temperature_c: 36.5 },
    vitals_trend: daily(8, 404, (d, r) => ({ date: c.date(d * 7), bp_systolic: Math.round(110 + r() * 7), bp_diastolic: Math.round(66 + r() * 6), weight_kg: round(66.6 + r() * 0.8, 1) })),
    labs,
    genomics: {
      test: 'MEDX PGx 32-gene panel + thrombophilia + metabolic markers',
      lab: 'Synthetic Genomics Lab (demo)',
      reported_at: c.date(30),
      variants: [
        { gene: 'F5', variant: 'rs6025 (factor V Leiden)', genotype: 'G/A', phenotype: 'Heterozygous carrier', implication: 'Several-fold higher VTE risk, multiplied by estrogen; combined hormonal contraception is category 4.', actionability: 'actionable', guideline: 'US MEC 2024' },
        { gene: 'CYP1A2', variant: 'rs762551', genotype: 'A/C', phenotype: 'Slow (reduced inducibility) metaboliser', implication: 'Caffeine clears slowly; high intake linked with higher MI risk in slow metabolisers.', actionability: 'actionable', guideline: 'Cohort evidence' },
        { gene: 'FTO', variant: 'rs9939609', genotype: 'A/T', phenotype: 'Risk allele carrier', implication: 'Modestly higher adiposity risk; responds to activity.', actionability: 'informational' },
        { gene: 'CYP2C19', variant: '*1/*17', genotype: '*1/*17', phenotype: 'Rapid metaboliser', implication: 'Faster clearance of some PPIs and SSRIs.', actionability: 'informational' },
        { gene: 'F2', variant: 'G20210A', genotype: 'G/G', phenotype: 'No prothrombin mutation', implication: '—', actionability: 'informational' },
      ],
    },
    medications: [
      { id: 'nh-m1', agent: 'coc_ee_drsp', name: 'Ethinylestradiol 0.03 mg / drospirenone 3 mg', dose: '1 tablet', frequency: 'Daily (21/7)', route: 'Oral', indication: 'PCOS cycle control, acne, contraception', started: '2023-01', prescriber: 'External clinic', adherence_pct: 96 },
      { id: 'nh-m2', agent: 'metformin', name: 'Metformin XR', dose: '750 mg', frequency: 'With dinner', route: 'Oral', indication: 'PCOS insulin resistance', started: '2024-03', prescriber: 'Dr. Adel Mansour', adherence_pct: 89 },
    ],
    supplements: [
      { id: 'nh-s1', agent: 'myo_inositol', name: 'Myo-inositol', dose: '2 g', frequency: 'Twice daily', reason: 'PCOS', since: '2025' },
      { id: 'nh-s2', agent: 'vitamin_d3', name: 'Vitamin D3', dose: '4,000 IU', frequency: 'Daily', reason: 'Low vitamin D', since: '2025' },
      { id: 'nh-s3', agent: 'caffeine_preworkout', name: 'Pre-workout (300 mg caffeine)', dose: '1 scoop', frequency: 'Before evening sessions', reason: 'Training', since: '2024' },
      { id: 'nh-s4', agent: 'creatine', name: 'Creatine monohydrate', dose: '5 g', frequency: 'Daily', reason: 'Strength', since: '2024' },
    ],
    dietary_agents: ['coffee'],
    nutrition: {
      pattern: 'High-protein (≈2 g/kg), lower carbohydrate on weekdays, refeeds on weekends',
      kcal_avg: 2200, carbs_pct: 38, protein_pct: 32, fat_pct: 30, sodium_mg: 2900, fiber_g: 22, added_sugar_g: 18, caffeine_mg: 520, alcohol_units_week: 0, water_l: 3.1,
      highlights: ['Protein spread across meals', 'High fluid intake'],
      concerns: ['Caffeine ≈520 mg/day, 300 mg at 20:20', 'Late dinners after 23:00 on training days'],
    },
    lifestyle: { smoking: 'Never', alcohol: 'None', caffeine: '≈520 mg/day (2 coffees + pre-workout)', screen_time_h: 10, stressors: ['Product launches', 'Competition season'], social: 'Single; trains with a close group at the box' },
    work: { role: 'Senior UX designer', schedule: 'Hybrid 09:30–18:30; late sprints near launches', hours_week: 45, sedentary_hours_day: 8, stress: 5, exposures: 'Long-haul work travel monthly', travel: 'Riyadh–London monthly' },
    sleep: { avg_hours: round(avg(sleepSeries.map((s) => s.hours)), 1), efficiency_pct: 86, latency_min: Math.round(avg(sleepSeries.map((s) => s.latency_min))), quality_avg: round(avg(sleepSeries.map((s) => s.quality)), 1), bedtime: '00:45 on training days', wake: '07:30', notes: 'Wired after late sessions', screening: { tool: 'ISI', score: 9, interpretation: 'Subthreshold insomnia' }, series: sleepSeries },
    fitness: { steps_avg: Math.round(avg(fitSeries.map((s) => s.steps))), active_minutes_week: 520, resting_hr: 52, vo2max_est: 46, hrv_ms: fitSeries[fitSeries.length - 1].hrv_ms, notes: 'CrossFit 5–6×/week at 21:00; competition in 6 weeks', series: fitSeries },
    wellness: { mood_avg: round(avg(moodSeries.map((s) => s.mood)), 1), stress_avg: round(avg(moodSeries.map((s) => s.stress)), 1), energy_avg: round(avg(moodSeries.map((s) => s.energy)), 1), screening: [{ tool: 'PHQ-2', score: 0, interpretation: 'Negative' }, { tool: 'Training readiness', score: 54, interpretation: 'Below baseline' }], series: moodSeries },
    reported,
    appointments: [
      { id: 'nh-a1', start: c.at(0, '13:00'), reason: 'PCOS follow-up and genomic results review', channel: 'clinic', status: 'scheduled' },
      { id: 'nh-a2', start: c.ahead(14, '16:00'), reason: 'LNG-IUD insertion (gynaecology)', channel: 'clinic', status: 'scheduled' },
    ],
    worklist: { time: '13:00', reason: 'PCOS follow-up — genomic results review', channel: 'clinic', status: 'scheduled', flags: [{ kind: 'precision', label: 'Factor V Leiden on combined pill', severity: 'critical' }, { kind: 'abnormal_result', label: 'CK 640 (post-exercise)', severity: 'warning' }] },
    timeline: [
      { at: c.at(2, '18:00'), type: 'message', label: 'Patient asked about berberine' },
      { at: c.at(3, '12:00'), type: 'symptom', label: 'Calf ache after long-haul flight (patient-reported)' },
      { at: c.at(25, '07:30'), type: 'lab', label: 'Labs: HOMA-IR 4.2, CK 640, vitamin D 24' },
      { at: c.at(30, '12:00'), type: 'genomics', label: 'Genomic panel: factor V Leiden heterozygous, CYP1A2 slow' },
    ],
    care_plan: [
      { goal: 'Contraception', target: 'Estrogen-free method', current: 'Combined pill', status: 'off-track' },
      { goal: 'HOMA-IR', target: '<2.5', current: '4.2', status: 'improving' },
      { goal: 'Caffeine', target: '≤300 mg/day, none after 14:00', current: '≈520 mg/day', status: 'off-track' },
      { goal: 'Sleep', target: '≥7 h', current: `${round(avg(sleepSeries.map((s) => s.hours)), 1)} h`, status: 'improving' },
    ],
    precision: {
      headline: 'Thrombosis-safe PCOS care with genotype-aware caffeine and recovery planning',
      summary: 'A new genomic finding changes her contraception today. The rest of the plan tunes metabolic treatment, caffeine timing and training load around her data.',
      signature: { title: 'Thrombophilia–metabolic signature', summary: 'Inherited thrombophilia (factor V Leiden) meeting exogenous estrogen; PCOS insulin resistance; high training load with stimulant-heavy evenings.', markers: [{ gene: 'F5', variant: 'rs6025 G/A', effect: 'VTE risk with estrogen' }, { gene: 'CYP1A2', variant: 'rs762551 A/C', effect: 'Slow caffeine clearance' }] },
      next_best_test: { name: 'Calf assessment ± D-dimer / compression ultrasound', rationale: 'Calf ache after a long-haul flight in a factor V Leiden carrier on estrogen.' },
      routes,
    },
    data_sources: [
      { id: 'bloodwork', kind: 'bloodwork', label: 'Blood work', source: 'Synthetic reference lab · metabolic & hormone panel', updated: c.date(25), completeness: 88, items: labs.length, signals: ['HOMA-IR 4.2 ↑', 'CK 640 (post-exercise)', 'Vitamin D 24 ↓', 'Testosterone 62'] },
      { id: 'dna', kind: 'dna', label: 'DNA (PGx, thrombophilia, metabolic)', source: 'MEDX genomic panel', updated: c.date(30), completeness: 100, items: 5, signals: ['Factor V Leiden G/A', 'CYP1A2 slow', 'FTO A/T'] },
      { id: 'medications', kind: 'medications', label: 'Medications & supplements', source: 'Prescriptions + patient-reported', updated: c.date(2), completeness: 94, items: 6, signals: ['Combined pill (EE/drospirenone)', 'Pre-workout 300 mg caffeine'] },
      { id: 'vitals', kind: 'vitals', label: 'Vitals & body composition', source: 'Clinic + smart scale', updated: c.date(1), completeness: 86, items: 14, signals: ['Body fat 24%', 'Resting HR 52'] },
      { id: 'nutrition', kind: 'nutrition', label: 'Nutrition profile', source: 'MEDX app food log (14 days)', updated: c.date(0), completeness: 90, items: reported.filter((e) => e.category === 'food').length, signals: ['Protein ≈2 g/kg', 'Caffeine ≈520 mg/day', 'Creatine 5 g'] },
      { id: 'lifestyle', kind: 'lifestyle', label: 'Lifestyle profile', source: 'MEDX app check-ins', updated: c.date(0), completeness: 82, items: 12, signals: ['Pre-workout at 20:20', 'Asked about berberine'] },
      { id: 'work', kind: 'work', label: 'Work & occupational', source: 'Intake + work log', updated: c.date(0), completeness: 78, items: 5, signals: ['Late sprints to 01:30', 'Monthly long-haul flights'] },
      { id: 'sleep', kind: 'sleep', label: 'Sleep', source: 'WHOOP (14 nights)', updated: c.date(0), completeness: 100, items: 14, signals: [`${round(avg(sleepSeries.map((s) => s.hours)), 1)} h average`, 'Latency 35–55 min after training'] },
      { id: 'fitness', kind: 'fitness', label: 'Fitness & training load', source: 'WHOOP + box programming', updated: c.date(0), completeness: 100, items: 14, signals: ['11 sessions / 14 days', 'HRV ≈78 → 64 ms', 'VO₂max ≈46'] },
      { id: 'wellness', kind: 'wellness', label: 'Wellness, cycle & symptoms', source: 'MEDX app check-in + cycle log', updated: c.date(0), completeness: 92, items: 18, signals: ['Calf ache after flight', 'Energy falling', 'Acne flare'] },
      { id: 'notes', kind: 'notes', label: 'Clinical notes & history', source: 'EHR (FHIR R4, synthetic)', updated: c.date(30), completeness: 72, items: 8, signals: ['External contraceptive prescription'] },
    ],
    released: [
      { item_id: 'nh-rel-1', kind: 'health_report', label: 'Genomic results summary', summary: 'Your genetic test found a common clotting variant (factor V Leiden). It changes which contraceptive is safest for you. Please do not stop your pill on your own; Dr. Mansour will discuss options at today’s visit.', released_at: c.at(1, '09:00') },
    ],
    reminders: [
      { delivery_id: 'nh-r1', title: 'Metformin XR 750 mg', detail: 'With dinner', status: 'due', when_label: '20:30' },
      { delivery_id: 'nh-r2', title: 'Caffeine cut-off', detail: 'No caffeine after 14:00 (care plan)', status: 'due', when_label: '14:00' },
    ],
  };
}
