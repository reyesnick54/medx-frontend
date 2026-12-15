// SYNTHETIC PATIENT — fictional person. Any resemblance to a real person is coincidental.
import { avg, daily, lab, makeClock, round } from './build.mjs';

export function buildTariq(now) {
  const c = makeClock(180, now);
  const sleepSeries = daily(14, 101, (d, r) => {
    const nightShift = [1, 2, 3, 8, 9, 10].includes(d);
    const hours = round(nightShift ? 4.6 + r() * 1.1 : 6.0 + r() * 1.2, 1);
    return { date: c.date(d), hours, quality: nightShift ? 2 : r() > 0.5 ? 3 : 4, night_shift: nightShift };
  });
  const fitSeries = daily(14, 102, (d, r) => {
    const walk = [0, 4, 7, 11].includes(d);
    return { date: c.date(d), steps: Math.round((walk ? 8200 : 4000) + r() * 1600), active_min: walk ? 38 : Math.round(4 + r() * 8) };
  });
  const moodSeries = daily(14, 103, (d, r) => ({ date: c.date(d), mood: r() > 0.6 ? 4 : 3, stress: r() > 0.4 ? 4 : 3, energy: [1, 2, 3, 8, 9, 10].includes(d) ? 2 : 3 }));

  const foods = [
    ['08:10', 'Breakfast', 'Ful medames, 2 eggs, khubz, sweet karak tea', { kcal: 640, carbs_g: 74, protein_g: 31, sugar_g: 22 }],
    ['13:30', 'Lunch', 'Kabsa — 2 cups rice, chicken, salad, laban', { kcal: 980, carbs_g: 118, protein_g: 48, sugar_g: 9 }],
    ['17:00', 'Snack', '5 Sukkari dates and Arabic coffee', { kcal: 230, carbs_g: 60, protein_g: 2, sugar_g: 55 }],
    ['02:30', 'Night-shift meal', 'Shawarma wrap, fries, cola (night shift)', { kcal: 1120, carbs_g: 132, protein_g: 38, sugar_g: 39 }],
    ['20:30', 'Dinner', 'Grilled hammour, salad, small rice portion', { kcal: 610, carbs_g: 52, protein_g: 46, sugar_g: 6 }],
  ];

  const reported = [];
  for (let d = 13; d >= 0; d -= 1) {
    const s = sleepSeries[13 - d];
    const f = fitSeries[13 - d];
    const m = moodSeries[13 - d];
    reported.push({ id: `tq-sl-${d}`, at: c.at(d, s.night_shift ? '14:40' : '06:20'), category: 'sleep', title: `${s.hours} h sleep${s.night_shift ? ' (after night shift)' : ''}`, detail: s.night_shift ? 'Daytime sleep, woke twice (noise, prayer alarm)' : 'Woke once at 03:10', values: { hours: s.hours, quality: s.quality }, source: 'Galaxy Watch' });
    reported.push({ id: `tq-st-${d}`, at: c.at(d, '23:30'), category: 'fitness', title: `${f.steps.toLocaleString('en-US')} steps`, detail: f.active_min > 30 ? 'Evening walk after Isha, 40 min' : 'Mostly desk and control-room time', values: { steps: f.steps, active_min: f.active_min }, source: 'Galaxy Watch' });
    reported.push({ id: `tq-wb-${d}`, at: c.at(d, '21:00'), category: 'wellness', title: `Mood ${m.mood}/5 · stress ${m.stress}/5`, detail: m.stress >= 4 ? 'Shipment delays at the hub' : 'Normal day', values: m, source: 'MEDX app' });
    const pick = s.night_shift ? [foods[0], foods[1], foods[3]] : d % 2 ? [foods[0], foods[1], foods[2], foods[4]] : [foods[0], foods[1], foods[4]];
    for (const [time, meal, text, v] of pick) reported.push({ id: `tq-fd-${d}-${time}`, at: c.at(d, time), category: 'food', title: meal, detail: text, values: v, source: 'MEDX app' });
    if (s.night_shift) reported.push({ id: `tq-wk-${d}`, at: c.at(d, '07:05'), category: 'work', title: 'Night shift 22:00–07:00', detail: 'Control room, 9 h, mostly seated', values: { hours: 9, shift: 'night', stress: 4 }, source: 'MEDX app' });
  }
  reported.push(
    { id: 'tq-ls-1', at: c.at(6, '22:30'), category: 'lifestyle', title: 'Shisha with friends', detail: 'About 1 hour, weekend', values: { shisha_min: 60 }, source: 'MEDX app' },
    { id: 'tq-ls-2', at: c.at(2, '12:00'), category: 'lifestyle', title: 'Used salt substitute at home', detail: 'Switched to “low-sodium” potassium salt on cardiologist forum advice', values: { product: 'KCl salt substitute' }, source: 'MEDX app' },
    { id: 'tq-sx-1', at: c.at(5, '19:00'), category: 'symptom', title: 'Thigh muscle aches', detail: 'Both thighs after climbing stairs, 3/10, since about 6 weeks', values: { severity: 3 }, source: 'MEDX app' },
    { id: 'tq-sx-2', at: c.at(3, '10:00'), category: 'symptom', title: 'Bloating and loose stools', detail: 'Since starting berberine three times daily', values: { severity: 4 }, source: 'MEDX app' },
    { id: 'tq-bp-1', at: c.at(1, '07:30'), category: 'vitals', title: 'Home BP 141/89 mmHg', detail: 'Morning, seated, after coffee', values: { systolic: 141, diastolic: 89, pulse: 80 }, source: 'Omron home cuff' },
    { id: 'tq-bp-2', at: c.at(4, '07:40'), category: 'vitals', title: 'Home BP 137/86 mmHg', detail: 'Morning, seated', values: { systolic: 137, diastolic: 86, pulse: 77 }, source: 'Omron home cuff' },
    { id: 'tq-gl-1', at: c.at(0, '07:10'), category: 'vitals', title: 'Fasting glucose 158 mg/dL', detail: 'Finger-stick', values: { glucose: 158 }, source: 'Accu-Chek meter' },
  );

  const labs = [
    lab(c, { code: 'hba1c', name: 'HbA1c', panel: 'Diabetes', value: 8.1, unit: '%', low: 4.0, high: 5.6, drawnDaysAgo: 17, history: [[13, 7.2], [7, 7.6]] }),
    lab(c, { code: 'glucose_fasting', name: 'Fasting glucose', panel: 'Diabetes', value: 156, unit: 'mg/dL', low: 70, high: 99, drawnDaysAgo: 17, history: [[13, 138], [7, 147]] }),
    lab(c, { code: 'ldl', name: 'LDL cholesterol', panel: 'Lipids', value: 118, unit: 'mg/dL', low: null, high: 100, drawnDaysAgo: 17, history: [[13, 109], [7, 121]], note: 'Target <70 mg/dL with diabetes and additional risk factors' }),
    lab(c, { code: 'hdl', name: 'HDL cholesterol', panel: 'Lipids', value: 36, unit: 'mg/dL', low: 40, high: null, drawnDaysAgo: 17, history: [[13, 38], [7, 37]] }),
    lab(c, { code: 'tg', name: 'Triglycerides', panel: 'Lipids', value: 248, unit: 'mg/dL', low: null, high: 150, drawnDaysAgo: 17, history: [[13, 212], [7, 236]] }),
    lab(c, { code: 'alt', name: 'ALT', panel: 'Liver', value: 58, unit: 'U/L', low: 7, high: 55, drawnDaysAgo: 17, history: [[13, 49], [7, 54]] }),
    lab(c, { code: 'ast', name: 'AST', panel: 'Liver', value: 44, unit: 'U/L', low: 8, high: 48, drawnDaysAgo: 17, history: [[13, 39], [7, 41]] }),
    lab(c, { code: 'fib4', name: 'FIB-4 index', panel: 'Liver', value: 1.42, unit: 'score', low: null, high: 1.3, drawnDaysAgo: 17, note: 'Indeterminate (1.3–2.67): consider elastography' }),
    lab(c, { code: 'creatinine', name: 'Creatinine', panel: 'Kidney', value: 1.0, unit: 'mg/dL', low: 0.7, high: 1.3, drawnDaysAgo: 17, history: [[13, 0.9], [7, 1.0]] }),
    lab(c, { code: 'egfr', name: 'eGFR', panel: 'Kidney', value: 84, unit: 'mL/min/1.73m²', low: 60, high: null, drawnDaysAgo: 17, history: [[13, 91], [7, 88]] }),
    lab(c, { code: 'uacr', name: 'Urine albumin/creatinine ratio', panel: 'Kidney', value: 42, unit: 'mg/g', low: null, high: 30, drawnDaysAgo: 17, history: [[13, 24], [7, 33]], note: 'Moderately increased albuminuria (A2)' }),
    lab(c, { code: 'potassium', name: 'Potassium', panel: 'Electrolytes', value: 5.1, unit: 'mmol/L', low: 3.5, high: 5.1, drawnDaysAgo: 17, history: [[13, 4.5], [7, 4.7]], note: 'Upper limit of normal; rising' }),
    lab(c, { code: 'sodium', name: 'Sodium', panel: 'Electrolytes', value: 139, unit: 'mmol/L', low: 135, high: 145, drawnDaysAgo: 17 }),
    lab(c, { code: 'b12', name: 'Vitamin B12', panel: 'Nutrients', value: 248, unit: 'pg/mL', low: 200, high: 900, drawnDaysAgo: 17, history: [[13, 331]], note: 'Low-normal on long-term metformin' }),
    lab(c, { code: 'vitd', name: 'Vitamin D (25-OH)', panel: 'Nutrients', value: 21, unit: 'ng/mL', low: 30, high: 100, drawnDaysAgo: 17 }),
    lab(c, { code: 'hscrp', name: 'hs-CRP', panel: 'Inflammation', value: 3.4, unit: 'mg/L', low: null, high: 3.0, drawnDaysAgo: 17 }),
    lab(c, { code: 'ck', name: 'Creatine kinase', panel: 'Muscle', value: 236, unit: 'U/L', low: 39, high: 308, drawnDaysAgo: 17, note: 'Normal CK with muscle symptoms' }),
    lab(c, { code: 'tsh', name: 'TSH', panel: 'Thyroid', value: 2.3, unit: 'mIU/L', low: 0.4, high: 4.0, drawnDaysAgo: 17 }),
  ];

  const routes = [
    {
      id: 'tq-glp1', name: 'Add a GLP-1 receptor agonist (semaglutide weekly)', category: 'pharmacologic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'Best single lever for HbA1c, weight, MASLD and cardiovascular risk together.',
      description: 'Start semaglutide 0.25 mg subcutaneously once weekly, titrating every 4 weeks toward 1 mg as tolerated, alongside metformin. GLP-1 receptor agonists lower HbA1c by about 1–1.5 points, produce meaningful weight loss and have proven cardiovascular benefit. In MASLD/MASH they improve liver fat and inflammation.',
      action: 'Prescribe semaglutide 0.25 mg weekly; review GI tolerance at 4 weeks; stop berberine when starting.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 96, note: 'Multiple outcome trials (SUSTAIN-6, LEADER, SELECT) and ADA 2025 first-line positioning.' },
        { dimension: 'Patient fit', weight: 0.25, score: 94, note: 'HbA1c 8.1% above target, BMI 32.6, MASLD with ALT 58, ASCVD risk.' },
        { dimension: 'Safety', weight: 0.15, score: 82, note: 'GI effects common early; no pancreatitis or MTC history.' },
        { dimension: 'Genomic alignment', weight: 0.1, score: 70, note: 'No actionable PGx; TCF7L2 risk allele supports early intensification.' },
        { dimension: 'Feasibility', weight: 0.1, score: 85, note: 'Weekly dosing fits a rotating shift schedule better than daily injections.' },
        { dimension: 'Expected impact', weight: 0.15, score: 95, note: 'Projected HbA1c ≈6.8–7.0% and 8–10% weight loss at 12 months.' },
      ],
      why_patient: [
        { finding: 'HbA1c 8.1%, rising from 7.2% over 13 months', source: 'bloodwork' },
        { finding: 'BMI 32.6 with waist 108 cm', source: 'vitals' },
        { finding: 'ALT 58 U/L and FIB-4 1.42 (MASLD)', source: 'bloodwork' },
        { finding: 'Night-shift meals of 1,100+ kcal logged 6 times in 14 days', source: 'nutrition' },
        { finding: 'TCF7L2 rs7903146 C/T (type 2 diabetes risk allele)', source: 'dna' },
      ],
      cautions: ['Nausea and early satiety in the first 8 weeks', 'Hold before procedures with sedation (aspiration risk)', 'Check for personal/family history of medullary thyroid cancer'],
      monitoring: ['HbA1c and weight at 3 months', 'GI tolerance at each dose step', 'ALT and FIB-4 at 6 months'],
      refs: ['ada-2025', 'sustain6-2016', 'leader-2016', 'select-2023', 'nash-sema-2021'],
    },
    {
      id: 'tq-k', urgent: true, name: 'Stop the potassium salt substitute', category: 'deprescribe', status: 'recommended', evidence_level: 'B', confidence: 'high',
      summary: 'Potassium 5.1 on lisinopril, and he has just switched to a KCl salt substitute.',
      description: 'Potassium-chloride salt substitutes lower sodium but add potassium. With an ACE inhibitor, rising potassium and albuminuric kidney disease, they can push potassium into a dangerous range. The trial showing benefit from salt substitutes excluded people taking potassium-raising combinations of this kind.',
      action: 'Advise stopping the KCl salt substitute today; use herbs, lemon and spice blends; repeat potassium in 1–2 weeks.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 80, note: 'Mechanism and pharmacovigilance well established.' },
        { dimension: 'Patient fit', weight: 0.25, score: 95, note: 'Potassium 5.1 mmol/L rising; started the substitute 2 days ago.' },
        { dimension: 'Safety', weight: 0.25, score: 98, note: 'Removing it carries no risk.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: 'Not genotype-dependent.' },
        { dimension: 'Feasibility', weight: 0.1, score: 92, note: 'Simple advice; he logs meals in the app.' },
        { dimension: 'Expected impact', weight: 0.15, score: 80, note: 'Prevents hyperkalaemia; enables SGLT2i and future RAAS changes.' },
      ],
      why_patient: [
        { finding: 'Potassium 5.1 mmol/L (4.5 → 4.7 → 5.1)', source: 'bloodwork' },
        { finding: 'Lisinopril 20 mg daily', source: 'medications' },
        { finding: 'Logged switching to a potassium salt substitute', source: 'lifestyle' },
        { finding: 'UACR 42 mg/g (albuminuria)', source: 'bloodwork' },
      ],
      cautions: ['Do not replace with high-sodium seasoning; keep sodium goal <2,300 mg/day'],
      monitoring: ['Potassium and creatinine in 1–2 weeks'],
      refs: ['raebel-2012', 'ssass-2021', 'acc-aha-bp-2017'],
    },
    {
      id: 'tq-sglt2', name: 'Add an SGLT2 inhibitor (empagliflozin 10 mg)', category: 'pharmacologic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'Albuminuria (UACR 42) and diabetes: kidney and heart protection independent of HbA1c.',
      description: 'Empagliflozin 10 mg daily slows kidney disease progression and lowers heart-failure and cardiovascular risk. It adds modest HbA1c and blood-pressure lowering and does not raise potassium. A small, expected eGFR dip occurs in the first weeks.',
      action: 'Start empagliflozin 10 mg daily after potassium is rechecked; give sick-day and genital hygiene advice.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 95, note: 'EMPA-REG OUTCOME and EMPA-KIDNEY.' },
        { dimension: 'Patient fit', weight: 0.25, score: 88, note: 'UACR 42 mg/g, eGFR 84, hypertension.' },
        { dimension: 'Safety', weight: 0.15, score: 78, note: 'Genital mycotic infections; volume depletion in heat or fasting.' },
        { dimension: 'Genomic alignment', weight: 0.1, score: 60, note: 'No relevant PGx.' },
        { dimension: 'Feasibility', weight: 0.1, score: 86, note: 'One daily tablet.' },
        { dimension: 'Expected impact', weight: 0.15, score: 84, note: 'Reduces albuminuria progression and HF risk.' },
      ],
      why_patient: [
        { finding: 'UACR 42 mg/g, up from 24 in 13 months', source: 'bloodwork' },
        { finding: 'Home BP averaging 138/86 mmHg', source: 'vitals' },
        { finding: 'Outdoor work in Riyadh summer heat (volume risk to counsel)', source: 'work' },
      ],
      cautions: ['Hold on sick days and during prolonged fasting (euglycaemic DKA risk)', 'Hydration during heat exposure'],
      monitoring: ['Creatinine and potassium at 2–4 weeks', 'UACR at 6 months'],
      refs: ['empakidney-2023', 'empareg-2015', 'ada-2025'],
    },
    {
      id: 'tq-statin', name: 'Genotype-guided statin change: rosuvastatin 20 mg', category: 'pharmacologic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'SLCO1B1 decreased function and new thigh aches; LDL 118, far above the <70 target.',
      description: 'He carries SLCO1B1 *1/*5 (decreased function), which raises statin exposure in muscle and the risk of statin-associated muscle symptoms. CPIC advises atorvastatin ≤40 mg or rosuvastatin ≤20 mg. Switching to rosuvastatin 20 mg gives more LDL lowering at a CPIC-concordant dose, and ezetimibe can be added if LDL stays above target.',
      action: 'Switch atorvastatin 40 mg to rosuvastatin 20 mg; recheck lipids at 6–8 weeks; add ezetimibe 10 mg if LDL ≥70.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 90, note: 'CPIC 2022 guideline; statin outcome data.' },
        { dimension: 'Patient fit', weight: 0.25, score: 86, note: 'LDL 118 mg/dL, diabetes with albuminuria (high risk).' },
        { dimension: 'Safety', weight: 0.15, score: 80, note: 'Normal CK; SLCO1B1 risk addressed by dose cap.' },
        { dimension: 'Genomic alignment', weight: 0.2, score: 95, note: 'Directly actionable SLCO1B1 result.' },
        { dimension: 'Feasibility', weight: 0.1, score: 85, note: 'Like-for-like daily tablet.' },
        { dimension: 'Expected impact', weight: 0.1, score: 82, note: 'Projected LDL ≈75 mg/dL; with ezetimibe ≈55.' },
      ],
      why_patient: [
        { finding: 'SLCO1B1 rs4149056 T/C (*1/*5), decreased function', source: 'dna' },
        { finding: 'Bilateral thigh aches logged for 6 weeks', source: 'wellness' },
        { finding: 'LDL 118 mg/dL; CK 236 U/L (normal)', source: 'bloodwork' },
      ],
      cautions: ['Rosuvastatin dose cap 20 mg (CPIC); reduce in Asian ancestry if symptoms'],
      monitoring: ['Lipids at 6–8 weeks', 'Muscle symptoms at 4 weeks'],
      refs: ['cpic-slco1b1-2022', 'esc-lipids-2019', 'improveit-2015'],
    },
    {
      id: 'tq-meals', name: 'Shift-aligned meal timing and a Gulf-adapted Mediterranean plan', category: 'lifestyle', status: 'recommended', evidence_level: 'B', confidence: 'moderate',
      summary: 'Large night-shift meals, sweet karak tea and big rice portions drive his glucose.',
      description: 'Anchor two main meals to his sleep schedule, move the largest meal before the shift instead of 02:30, swap sugary drinks for unsweetened tea, and halve rice portions while keeping familiar dishes (grilled fish, legumes, olive oil, vegetables). Pair with 30-minute post-meal walks on non-shift days.',
      action: 'Refer to dietitian; set app goals: no sugary drinks on shift, rice ≤1 cup, walk after dinner 3×/week.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 80, note: 'DPP and PREDIMED; shift-work nutrition data is observational.' },
        { dimension: 'Patient fit', weight: 0.25, score: 90, note: 'Food log shows 2,650 kcal/day average and 62 g added sugar.' },
        { dimension: 'Safety', weight: 0.15, score: 96, note: 'No risk; watch hypoglycaemia if GLP-1 RA started.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 55, note: 'Not genotype-specific.' },
        { dimension: 'Feasibility', weight: 0.2, score: 62, note: 'Rotating shifts make routines harder.' },
        { dimension: 'Expected impact', weight: 0.15, score: 74, note: 'Synergistic with pharmacotherapy.' },
      ],
      why_patient: [
        { finding: 'Average 2,650 kcal/day, 52% carbohydrate, 62 g added sugar', source: 'nutrition' },
        { finding: 'Night shifts 3×/week, 22:00–07:00', source: 'work' },
        { finding: '5,200 steps/day average', source: 'fitness' },
      ],
      cautions: ['Hydration and meal planning during Ramadan if fasting'],
      monitoring: ['Food log adherence weekly in the app'],
      refs: ['dpp-2002', 'predimed-2018', 'paguidelines-2018'],
    },
    {
      id: 'tq-b12', name: 'Check B12 and folate; replace if low', category: 'diagnostic', status: 'consider', evidence_level: 'B', confidence: 'moderate',
      summary: 'B12 has fallen to 248 pg/mL after 7 years of metformin.',
      description: 'Long-term metformin lowers vitamin B12. A level in the low-normal range with any neuropathic symptoms justifies methylmalonic acid testing or empirical oral B12 1,000 mcg daily.',
      action: 'Add MMA to next draw, or start oral B12 1,000 mcg daily.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 78, note: 'DPPOS data.' },
        { dimension: 'Patient fit', weight: 0.25, score: 72, note: 'B12 331 → 248 pg/mL.' },
        { dimension: 'Safety', weight: 0.2, score: 98, note: 'Oral B12 is very safe.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.1, score: 95, note: 'Simple.' },
        { dimension: 'Expected impact', weight: 0.15, score: 55, note: 'Prevents neuropathy and anaemia.' },
      ],
      why_patient: [
        { finding: 'Vitamin B12 248 pg/mL (was 331)', source: 'bloodwork' },
        { finding: 'Metformin XR 1,000 mg twice daily since 2019', source: 'medications' },
      ],
      cautions: [],
      monitoring: ['B12 yearly'],
      refs: ['aroda-2016'],
    },
    {
      id: 'tq-sleep', name: 'Shift-work sleep plan (anchor sleep, light and caffeine timing)', category: 'lifestyle', status: 'consider', evidence_level: 'C', confidence: 'moderate',
      summary: '5.6 h average sleep, fragmented on shift days; worsens glucose and appetite.',
      description: 'Set a fixed 4-hour anchor sleep window across work and off days, blackout and earplugs for daytime sleep, no caffeine within 6 hours of sleep, and bright light at the start of shifts. Screen for sleep apnoea if snoring or daytime sleepiness persists (STOP-BANG 3).',
      action: 'Share the app’s shift-sleep programme; reassess STOP-BANG in 3 months.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 62, note: 'Consensus and observational data.' },
        { dimension: 'Patient fit', weight: 0.25, score: 85, note: 'Sleep 5.6 h; quality 2.6/5.' },
        { dimension: 'Safety', weight: 0.15, score: 98, note: 'No risk.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.2, score: 58, note: 'Rotating schedule.' },
        { dimension: 'Expected impact', weight: 0.15, score: 60, note: 'Better glucose control and energy.' },
      ],
      why_patient: [
        { finding: 'Average 5.6 h sleep, 4.6–5.7 h after night shifts', source: 'sleep' },
        { finding: 'Energy 2.7/5 average', source: 'wellness' },
        { finding: 'Caffeine about 380 mg/day including night shifts', source: 'nutrition' },
      ],
      cautions: [],
      monitoring: ['Sleep hours from the watch weekly'],
      refs: ['aasm-sleep-2015', 'aasm-osa-2017', 'clark-2017'],
    },
    {
      id: 'tq-berberine', name: 'Berberine 500 mg three times daily', category: 'nutraceutical', status: 'hold', evidence_level: 'C', confidence: 'moderate',
      summary: 'Overlaps with metformin, causing GI upset; stop when starting a GLP-1 RA.',
      description: 'Berberine has glucose-lowering effects similar to metformin but variable product quality, frequent GI side effects and CYP3A4/OCT interactions. He reports bloating since starting it. With evidence-based options available, it adds risk without clear benefit.',
      action: 'Advise stopping berberine now; document as a patient-reported supplement.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 45, note: 'Small, short trials; no outcome data.' },
        { dimension: 'Patient fit', weight: 0.25, score: 35, note: 'Already on metformin; GI symptoms logged.' },
        { dimension: 'Safety', weight: 0.2, score: 40, note: 'Interacts with metformin and atorvastatin.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.1, score: 60, note: 'Three times daily.' },
        { dimension: 'Expected impact', weight: 0.15, score: 30, note: 'Marginal over metformin.' },
      ],
      why_patient: [
        { finding: 'Berberine 500 mg three times daily (self-started)', source: 'medications' },
        { finding: 'Bloating and loose stools logged since starting', source: 'wellness' },
      ],
      cautions: ['Additive glucose lowering with metformin'],
      monitoring: [],
      refs: ['yin-2008'],
    },
  ];

  return {
    id: 'p-tariq',
    mrn: 'MX-104882',
    display_name: 'Tariq Al-Hamdan',
    given_name: 'Tariq',
    initials: 'TA',
    age: 54,
    sex: 'male',
    birth_date: '1972-03-08',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    timezone: 'Asia/Riyadh',
    languages: ['Arabic', 'English'],
    occupation: 'Operations manager, logistics hub (rotating night shifts)',
    headline: 'Type 2 diabetes above target with albuminuria, MASLD and rising potassium; SLCO1B1 statin sensitivity.',
    tags: ['Diabetes', 'Kidney', 'PGx'],
    risk: { level: 'high', score: 78, drivers: ['HbA1c 8.1% rising', 'Albuminuria', 'Potassium 5.1 on ACE inhibitor', 'MASLD'] },
    care_team: [
      { name: 'Dr. Adel Mansour', role: 'Internal medicine · precision health (lead)' },
      { name: 'Reem Al-Otaibi', role: 'Clinical dietitian' },
      { name: 'Dr. Faris Al-Shammari', role: 'Nephrology (eConsult)' },
    ],
    conditions: [
      { name: 'Type 2 diabetes mellitus', code: 'E11.9', since: '2019', status: 'active' },
      { name: 'Essential hypertension', code: 'I10', since: '2017', status: 'active' },
      { name: 'Mixed dyslipidaemia', code: 'E78.2', since: '2019', status: 'active' },
      { name: 'Metabolic dysfunction–associated steatotic liver disease (MASLD)', code: 'K76.0', since: '2024', status: 'active' },
      { name: 'Moderately increased albuminuria', code: 'R80.9', since: '2026', status: 'active' },
      { name: 'Obesity, class I (BMI 32.6)', code: 'E66.9', since: '2018', status: 'active' },
      { name: 'Shift-work sleep disruption', code: 'G47.26', since: '2023', status: 'active' },
    ],
    allergies: [{ substance: 'Sulfonamide antibiotics', reaction: 'Maculopapular rash', severity: 'moderate' }],
    vitals: { measured_at: c.at(17, '09:40'), bp_systolic: 142, bp_diastolic: 88, heart_rate: 78, rhythm: 'Regular', weight_kg: 98.6, height_cm: 174, bmi: 32.6, waist_cm: 108, spo2: 97, temperature_c: 36.7 },
    vitals_trend: daily(8, 104, (d, r) => ({ date: c.date(d * 7), bp_systolic: Math.round(136 + r() * 8), bp_diastolic: Math.round(84 + r() * 5), weight_kg: round(97.6 + (7 - d) * 0.14 + r() * 0.4, 1) })),
    labs,
    genomics: {
      test: 'MEDX PGx 32-gene panel + cardiometabolic polygenic risk',
      lab: 'Synthetic Genomics Lab (CAP/CLIA-style, demo)',
      reported_at: c.date(92),
      variants: [
        { gene: 'SLCO1B1', variant: 'rs4149056 (c.521T>C)', genotype: 'T/C (*1/*5)', phenotype: 'Decreased function', implication: 'Higher statin exposure; atorvastatin ≤40 mg, rosuvastatin ≤20 mg (CPIC).', actionability: 'actionable', guideline: 'CPIC 2022' },
        { gene: 'TCF7L2', variant: 'rs7903146', genotype: 'C/T', phenotype: 'Risk allele carrier', implication: 'Higher type 2 diabetes risk and faster progression; not directly actionable.', actionability: 'informational' },
        { gene: 'CYP2C9', variant: '*1/*1', genotype: '*1/*1', phenotype: 'Normal metaboliser', implication: 'Standard dosing of CYP2C9 substrates.', actionability: 'informational' },
        { gene: 'CYP2C19', variant: '*1/*1', genotype: '*1/*1', phenotype: 'Normal metaboliser', implication: 'Standard clopidogrel and PPI response.', actionability: 'informational' },
        { gene: 'APOE', variant: 'ε3/ε3', genotype: 'ε3/ε3', phenotype: 'Most common genotype', implication: 'No added lipid or cognitive risk.', actionability: 'informational' },
        { gene: 'PRS-CAD', variant: 'Polygenic score', genotype: '82nd percentile', phenotype: 'Above-average coronary risk', implication: 'Supports intensive LDL targets.', actionability: 'informational' },
      ],
    },
    medications: [
      { id: 'tq-m1', agent: 'metformin', name: 'Metformin XR', dose: '1,000 mg', frequency: 'Twice daily with meals', route: 'Oral', indication: 'Type 2 diabetes', started: '2019-04', prescriber: 'Dr. Adel Mansour', adherence_pct: 88 },
      { id: 'tq-m2', agent: 'lisinopril', name: 'Lisinopril', dose: '20 mg', frequency: 'Once daily', route: 'Oral', indication: 'Hypertension, albuminuria', started: '2017-09', prescriber: 'Dr. Adel Mansour', adherence_pct: 92 },
      { id: 'tq-m3', agent: 'atorvastatin', name: 'Atorvastatin', dose: '40 mg', frequency: 'Nightly', route: 'Oral', indication: 'Dyslipidaemia', started: '2020-02', prescriber: 'Dr. Adel Mansour', adherence_pct: 74 },
    ],
    supplements: [
      { id: 'tq-s1', agent: 'berberine', name: 'Berberine', dose: '500 mg', frequency: 'Three times daily', reason: 'Blood sugar (self-started after social media)', since: c.monthsAgo(2) },
      { id: 'tq-s2', agent: 'fish_oil', name: 'Omega-3 fish oil', dose: '2 g', frequency: 'Daily', reason: 'Heart health', since: '2024' },
      { id: 'tq-s3', agent: 'potassium_salt', name: 'Potassium salt substitute (KCl)', dose: 'Cooking and table salt', frequency: 'Daily', reason: 'Lower sodium', since: c.date(2) },
    ],
    dietary_agents: ['coffee'],
    nutrition: {
      pattern: 'Gulf/Najdi home cooking with large rice portions; late meals on night shifts',
      kcal_avg: 2650, carbs_pct: 52, protein_pct: 18, fat_pct: 30, sodium_mg: 3900, fiber_g: 16, added_sugar_g: 62, caffeine_mg: 380, alcohol_units_week: 0, water_l: 1.6,
      highlights: ['Grilled fish twice weekly', 'Laban and salad with lunch'],
      concerns: ['Sweet karak tea 2×/day', 'Night-shift fast food and cola', '5–7 dates as an afternoon snack', 'Rice portions about 2 cups'],
    },
    lifestyle: { smoking: 'Former smoker (15 pack-years, quit 2015); shisha 1–2×/month', alcohol: 'None', caffeine: '≈380 mg/day (karak tea, Arabic coffee, energy drink on some shifts)', screen_time_h: 4, stressors: ['Shift rotation', 'Shipment deadlines'], social: 'Married, 3 children; weekly family majlis' },
    work: { role: 'Operations manager, logistics hub', schedule: 'Rotating: 3 night shifts (22:00–07:00) per week', hours_week: 52, sedentary_hours_day: 9, stress: 7, exposures: 'Outdoor yard checks in summer heat', travel: 'Rare' },
    sleep: { avg_hours: round(avg(sleepSeries.map((s) => s.hours)), 1), efficiency_pct: 81, latency_min: 22, quality_avg: round(avg(sleepSeries.map((s) => s.quality)), 1), bedtime: 'Variable (08:00 after nights, 23:30 otherwise)', wake: 'Variable', notes: 'Daytime sleep interrupted by noise; snores per wife', screening: { tool: 'STOP-BANG', score: 3, interpretation: 'Intermediate OSA risk' }, series: sleepSeries },
    fitness: { steps_avg: Math.round(avg(fitSeries.map((s) => s.steps))), active_minutes_week: 76, resting_hr: 78, vo2max_est: 31, notes: 'Evening walks after Isha twice weekly; no strength training', series: fitSeries },
    wellness: { mood_avg: round(avg(moodSeries.map((s) => s.mood)), 1), stress_avg: round(avg(moodSeries.map((s) => s.stress)), 1), energy_avg: round(avg(moodSeries.map((s) => s.energy)), 1), screening: [{ tool: 'PHQ-2', score: 1, interpretation: 'Negative' }, { tool: 'GAD-2', score: 2, interpretation: 'Negative' }], series: moodSeries },
    reported,
    appointments: [
      { id: 'tq-a1', start: c.at(0, '09:30'), reason: 'Diabetes review: HbA1c 8.1%, albuminuria', channel: 'clinic', status: 'checked_in' },
      { id: 'tq-a2', start: c.ahead(28, '10:00'), reason: 'Medication follow-up and potassium recheck', channel: 'telehealth', status: 'scheduled' },
      { id: 'tq-a0', start: c.at(91, '11:00'), reason: 'PGx results review', channel: 'clinic', status: 'completed' },
    ],
    worklist: { time: '09:30', reason: 'Diabetes review — HbA1c 8.1%, UACR 42', channel: 'clinic', status: 'checked_in', flags: [{ kind: 'interaction', label: 'K⁺ 5.1 + lisinopril + KCl salt', severity: 'critical' }, { kind: 'abnormal_result', label: 'HbA1c 8.1%', severity: 'warning' }, { kind: 'precision', label: 'SLCO1B1 statin', severity: 'info' }] },
    timeline: [
      { at: c.at(2, '12:00'), type: 'patient_report', label: 'Started potassium salt substitute (patient-reported)' },
      { at: c.at(17, '08:15'), type: 'lab', label: 'Labs drawn: HbA1c 8.1%, UACR 42, K⁺ 5.1' },
      { at: c.at(42, '10:00'), type: 'symptom', label: 'Thigh aches began (patient-reported)' },
      { at: c.at(61, '09:00'), type: 'supplement', label: 'Started berberine (self)' },
      { at: c.at(91, '11:00'), type: 'genomics', label: 'PGx panel resulted: SLCO1B1 *1/*5' },
      { at: c.at(210, '09:30'), type: 'visit', label: 'Clinic visit: HbA1c 7.6%' },
    ],
    care_plan: [
      { goal: 'HbA1c', target: '<7.0%', current: '8.1%', status: 'off-track' },
      { goal: 'LDL cholesterol', target: '<70 mg/dL', current: '118 mg/dL', status: 'off-track' },
      { goal: 'Blood pressure', target: '<130/80', current: '138/86 home', status: 'off-track' },
      { goal: 'Weight', target: '−7% (≈92 kg)', current: '98.6 kg', status: 'not started' },
      { goal: 'Steps', target: '7,500/day', current: '5,200/day', status: 'improving' },
    ],
    precision: {
      headline: 'Cardiometabolic intensification with kidney protection and genotype-guided lipid therapy',
      summary: 'Diabetes is drifting off target with early kidney damage and fatty liver. The highest-value moves are a GLP-1 RA, an SGLT2 inhibitor and a CPIC-concordant statin, plus removing a new potassium hazard today.',
      signature: { title: 'Cardiometabolic–renal signature', summary: 'Insulin resistance with hepatic steatosis and early albuminuria; circadian disruption from shift work amplifies post-prandial glucose.', markers: [{ gene: 'SLCO1B1', variant: '*1/*5', effect: 'Statin myopathy risk' }, { gene: 'TCF7L2', variant: 'rs7903146 C/T', effect: 'Diabetes progression' }] },
      next_best_test: { name: 'Liver elastography (FibroScan)', rationale: 'FIB-4 1.42 is indeterminate; elastography stages fibrosis and guides MASLD therapy.' },
      routes,
    },
    data_sources: [
      { id: 'bloodwork', kind: 'bloodwork', label: 'Blood work', source: 'Synthetic reference lab · fasting panel', updated: c.date(17), completeness: 94, items: labs.length, signals: ['HbA1c 8.1% ↑', 'UACR 42 ↑', 'K⁺ 5.1 (upper limit)', 'LDL 118 ↑', 'ALT 58 ↑'] },
      { id: 'dna', kind: 'dna', label: 'DNA (pharmacogenomics + PRS)', source: 'MEDX PGx 32-gene panel', updated: c.date(92), completeness: 100, items: 6, signals: ['SLCO1B1 decreased function', 'TCF7L2 risk allele', 'CAD PRS 82nd percentile'] },
      { id: 'medications', kind: 'medications', label: 'Medications & supplements', source: 'Prescriptions + patient-reported', updated: c.date(2), completeness: 90, items: 6, signals: ['3 prescriptions', '3 self-started products', 'Atorvastatin adherence 74%'] },
      { id: 'vitals', kind: 'vitals', label: 'Vitals & home BP', source: 'Clinic + Omron home cuff', updated: c.date(1), completeness: 88, items: 22, signals: ['Home BP 138/86 average', 'BMI 32.6'] },
      { id: 'nutrition', kind: 'nutrition', label: 'Nutrition profile', source: 'MEDX app food log (14 days)', updated: c.date(0), completeness: 82, items: reported.filter((e) => e.category === 'food').length, signals: ['2,650 kcal/day', '62 g added sugar/day', 'Sodium ≈3,900 mg/day'] },
      { id: 'lifestyle', kind: 'lifestyle', label: 'Lifestyle profile', source: 'MEDX app check-ins', updated: c.date(2), completeness: 70, items: 4, signals: ['Shisha 1–2×/month', 'New KCl salt substitute'] },
      { id: 'work', kind: 'work', label: 'Work & occupational', source: 'Intake questionnaire + shift log', updated: c.date(1), completeness: 85, items: 6, signals: ['3 night shifts/week', '9 h sedentary/day', 'Heat exposure'] },
      { id: 'sleep', kind: 'sleep', label: 'Sleep', source: 'Galaxy Watch (14 nights)', updated: c.date(0), completeness: 100, items: 14, signals: ['5.6 h average', 'STOP-BANG 3'] },
      { id: 'fitness', kind: 'fitness', label: 'Fitness & activity', source: 'Galaxy Watch', updated: c.date(0), completeness: 100, items: 14, signals: ['5,200 steps/day', 'VO₂max ≈31 (low)'] },
      { id: 'wellness', kind: 'wellness', label: 'Wellness & symptoms', source: 'MEDX app daily check-in', updated: c.date(0), completeness: 93, items: 16, signals: ['Stress 3.8/5', 'Thigh aches 6 weeks', 'GI upset on berberine'] },
      { id: 'notes', kind: 'notes', label: 'Clinical notes & history', source: 'EHR (FHIR R4, synthetic)', updated: c.date(91), completeness: 76, items: 12, signals: ['Sulfonamide rash', 'Ex-smoker'] },
    ],
    released: [
      { item_id: 'tq-rel-1', kind: 'health_report', label: 'Lab results: diabetes and kidney panel', summary: 'Your HbA1c is 8.1%, higher than your goal of under 7%. Your kidney urine test shows a small amount of protein. Dr. Mansour will go through options with you today.', released_at: c.at(15, '10:00') },
      { item_id: 'tq-rel-2', kind: 'after_visit_summary', label: 'Visit summary: PGx results', summary: 'Your genetic test shows you are more sensitive to some cholesterol medicines. We will keep your dose within safe limits.', released_at: c.at(90, '12:00') },
    ],
    reminders: [
      { delivery_id: 'tq-r1', title: 'Metformin XR 1,000 mg', detail: 'With breakfast', status: 'completed', when_label: 'Taken 08:12' },
      { delivery_id: 'tq-r2', title: 'Log fasting glucose', detail: 'Before breakfast', status: 'completed', when_label: '158 mg/dL' },
      { delivery_id: 'tq-r3', title: 'Lisinopril 20 mg', detail: 'Evening', status: 'due', when_label: '20:00' },
      { delivery_id: 'tq-r4', title: '30-minute walk after Isha', detail: 'From your care plan', status: 'due', when_label: 'Tonight' },
    ],
  };
}
