// SYNTHETIC PATIENT — fictional person. Any resemblance to a real person is coincidental.
import { avg, daily, lab, makeClock, round } from './build.mjs';

export function buildEleni(now) {
  const c = makeClock(120, now);
  const clinic = makeClock(180, now); // appointments are on the Riyadh clinic schedule
  const migraineDays = [12, 9, 5, 2];
  const sleepSeries = daily(14, 201, (d, r) => {
    const deadline = [10, 9, 3, 2].includes(d);
    return { date: c.date(d), hours: round(deadline ? 4.9 + r() * 0.8 : 5.9 + r() * 1.3, 1), quality: deadline ? 2 : r() > 0.5 ? 3 : 2, latency_min: Math.round(25 + r() * 25) };
  });
  const fitSeries = daily(14, 202, (d, r) => {
    const yoga = [13, 10, 6, 3, 0].includes(d);
    return { date: c.date(d), steps: Math.round(6200 + r() * 2800), active_min: yoga ? 55 : Math.round(10 + r() * 15), session: yoga ? 'Yoga / Pilates' : null };
  });
  const moodSeries = daily(14, 203, (d, r) => ({ date: c.date(d), mood: migraineDays.includes(d) ? 2 : r() > 0.5 ? 3 : 4, stress: [10, 9, 3, 2].includes(d) ? 5 : r() > 0.5 ? 4 : 3, energy: r() > 0.7 ? 3 : 2 }));

  const reported = [];
  for (let d = 13; d >= 0; d -= 1) {
    const s = sleepSeries[13 - d];
    const f = fitSeries[13 - d];
    const m = moodSeries[13 - d];
    reported.push({ id: `el-sl-${d}`, at: c.at(d, '07:05'), category: 'sleep', title: `${s.hours} h sleep`, detail: `Fell asleep after ${s.latency_min} min; awake 03:00–03:40`, values: { hours: s.hours, quality: s.quality, latency_min: s.latency_min }, source: 'Oura ring' });
    reported.push({ id: `el-st-${d}`, at: c.at(d, '22:30'), category: 'fitness', title: f.session ? `${f.session}, ${f.active_min} min` : `${f.steps.toLocaleString('en-US')} steps`, detail: f.session ? 'Studio class, Kolonaki' : 'Walk to the office and court', values: { steps: f.steps, active_min: f.active_min }, source: f.session ? 'MEDX app' : 'Oura ring' });
    reported.push({ id: `el-wb-${d}`, at: c.at(d, '21:30'), category: 'wellness', title: `Mood ${m.mood}/5 · stress ${m.stress}/5 · energy ${m.energy}/5`, detail: m.stress === 5 ? 'Filing deadline; worked until 23:00' : 'Tired by mid-afternoon', values: m, source: 'MEDX app' });
    reported.push({ id: `el-fd-am-${d}`, at: c.at(d, '07:15'), category: 'food', title: 'Morning routine', detail: 'Levothyroxine + iron tablet + calcium/D3 with a double espresso; no breakfast', values: { kcal: 10, caffeine_mg: 130 }, source: 'MEDX app' });
    reported.push({ id: `el-fd-pm-${d}`, at: c.at(d, '14:30'), category: 'food', title: 'Late lunch', detail: d % 3 ? 'Greek salad with feta and bread, freddo espresso' : 'Spanakopita and yoghurt at the desk', values: { kcal: d % 3 ? 620 : 540, caffeine_mg: d % 3 ? 130 : 0 }, source: 'MEDX app' });
    reported.push({ id: `el-fd-ev-${d}`, at: c.at(d, '21:45'), category: 'food', title: 'Dinner', detail: d % 4 === 0 ? 'Grilled lamb chops, horta, glass of red wine' : 'Lentil soup (fakes), bread, olives', values: { kcal: d % 4 === 0 ? 780 : 560, alcohol_units: d % 4 === 0 ? 1.5 : 0 }, source: 'MEDX app' });
    if (migraineDays.includes(d)) reported.push({ id: `el-mg-${d}`, at: c.at(d, '16:00'), category: 'symptom', title: 'Migraine, 7/10', detail: 'Left-sided, nausea, light sensitivity; took sumatriptan 50 mg, relief after 2 h', values: { severity: 7, triptan: true }, source: 'MEDX app headache diary' });
    if ([10, 9, 3, 2].includes(d)) reported.push({ id: `el-wk-${d}`, at: c.at(d, '23:10'), category: 'work', title: '13-hour workday', detail: 'Court filing deadline', values: { hours: 13, stress: 5 }, source: 'MEDX app' });
  }
  reported.push(
    { id: 'el-ls-1', at: c.at(8, '09:00'), category: 'lifestyle', title: 'Flight Athens → Brussels', detail: 'Client meetings, 2 nights', values: { travel: true }, source: 'MEDX app' },
    { id: 'el-ls-2', at: c.at(4, '20:00'), category: 'lifestyle', title: 'Started ashwagandha 600 mg', detail: 'Recommended by a friend for stress', values: { product: 'ashwagandha' }, source: 'MEDX app' },
    { id: 'el-ls-3', at: c.at(1, '19:30'), category: 'lifestyle', title: 'Asked about St John’s wort', detail: '“Can I try it for low mood instead of increasing sertraline?”', values: {}, source: 'MEDX app message' },
    { id: 'el-sx-1', at: c.at(6, '11:00'), category: 'symptom', title: 'Fatigue and feeling cold', detail: 'Hair shedding more than usual', values: { severity: 5 }, source: 'MEDX app' },
    { id: 'el-cy-1', at: c.at(11, '08:00'), category: 'symptom', title: 'Period day 1 — heavy', detail: 'Changing pads every 1–2 hours on days 1–2', values: { flow: 'heavy' }, source: 'MEDX app cycle log' },
  );

  const labs = [
    lab(c, { code: 'tsh', name: 'TSH', panel: 'Thyroid', value: 6.8, unit: 'mIU/L', low: 0.4, high: 4.0, drawnDaysAgo: 13, history: [[12, 2.1], [6, 3.9]], note: 'Rising on the same levothyroxine dose' }),
    lab(c, { code: 'ft4', name: 'Free T4', panel: 'Thyroid', value: 0.9, unit: 'ng/dL', low: 0.8, high: 1.8, drawnDaysAgo: 13, history: [[12, 1.3], [6, 1.1]] }),
    lab(c, { code: 'tpo', name: 'Anti-TPO antibodies', panel: 'Thyroid', value: 412, unit: 'IU/mL', low: null, high: 35, drawnDaysAgo: 13 }),
    lab(c, { code: 'hb', name: 'Haemoglobin', panel: 'Blood count', value: 11.2, unit: 'g/dL', low: 12.0, high: 15.5, drawnDaysAgo: 13, history: [[6, 11.9]] }),
    lab(c, { code: 'mcv', name: 'MCV', panel: 'Blood count', value: 78, unit: 'fL', low: 80, high: 100, drawnDaysAgo: 13 }),
    lab(c, { code: 'ferritin', name: 'Ferritin', panel: 'Iron', value: 14, unit: 'ng/mL', low: 15, high: 150, drawnDaysAgo: 13, history: [[6, 11]], note: 'Barely moved after 2 months of daily iron' }),
    lab(c, { code: 'tsat', name: 'Transferrin saturation', panel: 'Iron', value: 11, unit: '%', low: 20, high: 50, drawnDaysAgo: 13 }),
    lab(c, { code: 'vitd', name: 'Vitamin D (25-OH)', panel: 'Nutrients', value: 22, unit: 'ng/mL', low: 30, high: 100, drawnDaysAgo: 13 }),
    lab(c, { code: 'b12', name: 'Vitamin B12', panel: 'Nutrients', value: 410, unit: 'pg/mL', low: 200, high: 900, drawnDaysAgo: 13 }),
    lab(c, { code: 'mg', name: 'Magnesium', panel: 'Electrolytes', value: 1.9, unit: 'mg/dL', low: 1.7, high: 2.3, drawnDaysAgo: 13 }),
    lab(c, { code: 'ldl', name: 'LDL cholesterol', panel: 'Lipids', value: 138, unit: 'mg/dL', low: null, high: 130, drawnDaysAgo: 13, history: [[12, 112]], note: 'Likely secondary to under-treated hypothyroidism' }),
    lab(c, { code: 'glucose_fasting', name: 'Fasting glucose', panel: 'Metabolic', value: 88, unit: 'mg/dL', low: 70, high: 99, drawnDaysAgo: 13 }),
    lab(c, { code: 'egfr', name: 'eGFR', panel: 'Kidney', value: 104, unit: 'mL/min/1.73m²', low: 60, high: null, drawnDaysAgo: 13 }),
    lab(c, { code: 'hscrp', name: 'hs-CRP', panel: 'Inflammation', value: 1.1, unit: 'mg/L', low: null, high: 3.0, drawnDaysAgo: 13 }),
  ];

  const routes = [
    {
      id: 'el-levo', name: 'Fix levothyroxine timing: water only, 60 min before coffee; iron and calcium 4 h later', category: 'pharmacologic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'TSH rose to 6.8 because levothyroxine is taken with espresso, iron and calcium together.',
      description: 'Her logs show levothyroxine taken at 07:15 with a double espresso, ferrous sulfate and calcium carbonate. Each of these reduces absorption. Correcting timing usually restores TSH without a dose increase, so recheck in 6–8 weeks before adjusting the dose.',
      action: 'Levothyroxine on waking with water; coffee ≥60 min later; iron at lunch on alternate days; calcium/D3 with dinner. Recheck TSH in 6–8 weeks.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 92, note: 'ATA guideline plus absorption studies for calcium, iron and coffee.' },
        { dimension: 'Patient fit', weight: 0.3, score: 98, note: 'All three binders logged at the same time daily for 14 days.' },
        { dimension: 'Safety', weight: 0.15, score: 98, note: 'No added drug.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: 'Not genotype-dependent.' },
        { dimension: 'Feasibility', weight: 0.15, score: 82, note: 'Needs a routine change; app reminders help.' },
        { dimension: 'Expected impact', weight: 0.15, score: 90, note: 'Expected TSH back to range; better energy and LDL.' },
      ],
      why_patient: [
        { finding: 'TSH 2.1 → 3.9 → 6.8 mIU/L on the same 100 mcg dose', source: 'bloodwork' },
        { finding: 'Logged daily: levothyroxine + iron + calcium + double espresso at 07:15', source: 'nutrition' },
        { finding: 'Fatigue, feeling cold, hair shedding logged', source: 'wellness' },
        { finding: 'LDL rose from 112 to 138 mg/dL', source: 'bloodwork' },
      ],
      cautions: ['Do not increase the dose until absorption is corrected and TSH rechecked'],
      monitoring: ['TSH and free T4 in 6–8 weeks'],
      refs: ['ata-2014', 'singh-2000', 'campbell-1992', 'benvenga-2008'],
    },
    {
      id: 'el-iron', name: 'Alternate-day iron, taken correctly, and a gynaecology review for heavy periods', category: 'pharmacologic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'Ferritin 14 after 2 months of daily iron taken with coffee and calcium; heavy bleeding continues.',
      description: 'Single morning doses on alternate days improve fractional absorption by avoiding hepcidin peaks. Taking iron away from coffee, calcium and levothyroxine, with vitamin C, further improves uptake. Heavy menstrual bleeding is the likely cause and needs evaluation; IV iron is an option if oral repletion fails.',
      action: 'Ferrous sulfate 325 mg on alternate days at lunch with orange juice; refer to gynaecology; recheck ferritin and Hb in 8 weeks.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 88, note: 'Randomised absorption trial; Lancet review.' },
        { dimension: 'Patient fit', weight: 0.25, score: 92, note: 'Hb 11.2, MCV 78, ferritin 14, heavy menses logged.' },
        { dimension: 'Safety', weight: 0.15, score: 90, note: 'Fewer GI effects with alternate days.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: 'HFE not tested; not needed with low ferritin.' },
        { dimension: 'Feasibility', weight: 0.15, score: 80, note: 'App reminder on alternate days.' },
        { dimension: 'Expected impact', weight: 0.15, score: 86, note: 'Better energy, cognition and migraine threshold.' },
      ],
      why_patient: [
        { finding: 'Hb 11.2 g/dL, MCV 78 fL, ferritin 14 ng/mL, TSAT 11%', source: 'bloodwork' },
        { finding: 'Heavy flow days 1–2, changing pads every 1–2 hours', source: 'wellness' },
        { finding: 'Iron taken with espresso and calcium every morning', source: 'nutrition' },
        { finding: 'Red meat about once a week; iron intake ≈9 mg/day', source: 'nutrition' },
      ],
      cautions: ['Constipation and dark stools are expected'],
      monitoring: ['Ferritin and Hb at 8 weeks', 'Gynaecology findings'],
      refs: ['stoffel-2017', 'pasricha-2021', 'morck-1983', 'hallberg-1991'],
    },
    {
      id: 'el-sertraline', name: 'Keep sertraline at 50 mg (CYP2C19 poor metaboliser); no rapid escalation', category: 'pharmacologic', status: 'recommended', evidence_level: 'A', confidence: 'high',
      summary: 'Poor metaboliser: 50 mg already gives exposure similar to higher doses in others.',
      description: 'CYP2C19 *2/*2 means she clears sertraline slowly. CPIC advises lower starting doses and slower titration, or an alternative not mainly cleared by CYP2C19. Before increasing, treat contributors to low mood and anxiety: hypothyroidism, iron deficiency and insomnia. If response stays inadequate, consider an alternative instead of a higher dose.',
      action: 'Continue 50 mg; review GAD-7/PHQ-9 in 8 weeks after thyroid, iron and sleep plan; avoid St John’s wort.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 90, note: 'CPIC 2023.' },
        { dimension: 'Patient fit', weight: 0.25, score: 84, note: 'GAD-7 11; reports nausea when dose was briefly raised.' },
        { dimension: 'Safety', weight: 0.15, score: 86, note: 'Lower exposure risk; serotonergic stacking avoided.' },
        { dimension: 'Genomic alignment', weight: 0.2, score: 98, note: 'Directly actionable CYP2C19 *2/*2.' },
        { dimension: 'Feasibility', weight: 0.1, score: 90, note: 'No change needed.' },
        { dimension: 'Expected impact', weight: 0.1, score: 70, note: 'Avoids side effects; mood improves as contributors are fixed.' },
      ],
      why_patient: [
        { finding: 'CYP2C19 *2/*2 — poor metaboliser', source: 'dna' },
        { finding: 'GAD-7 11 (moderate), PHQ-9 6', source: 'wellness' },
        { finding: 'Asked about St John’s wort instead of a dose increase', source: 'lifestyle' },
      ],
      cautions: ['Serotonergic combinations (St John’s wort, tramadol)'],
      monitoring: ['GAD-7 and PHQ-9 at 8 weeks'],
      refs: ['cpic-ssri-2023', 'boyer-2005'],
    },
    {
      id: 'el-migraine', name: 'Migraine prevention: magnesium 400–600 mg and riboflavin 400 mg nightly', category: 'nutraceutical', status: 'recommended', evidence_level: 'B', confidence: 'moderate',
      summary: '4 migraine days in 14 (≈8/month) with triptan use; low-risk preventives with RCT evidence.',
      description: 'Magnesium and riboflavin both reduced attack frequency in randomised trials and appear in the AHS preventive options. Take magnesium in the evening, at least 4 hours from levothyroxine. If attacks stay ≥4 per month after 3 months, add a prescription preventive.',
      action: 'Magnesium citrate 400 mg and riboflavin 400 mg at bedtime; keep the headache diary in the app.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 70, note: 'RCTs of moderate size; included in consensus statements.' },
        { dimension: 'Patient fit', weight: 0.25, score: 86, note: '≈8 migraine days/month; triggers include sleep loss and skipped meals.' },
        { dimension: 'Safety', weight: 0.2, score: 90, note: 'Loose stools possible; separate from levothyroxine.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.15, score: 85, note: 'Evening routine.' },
        { dimension: 'Expected impact', weight: 0.15, score: 66, note: 'About 40% fewer attacks in trials.' },
      ],
      why_patient: [
        { finding: '4 migraine days logged in 14, each treated with sumatriptan', source: 'wellness' },
        { finding: 'Sleep 5.9 h average with early waking', source: 'sleep' },
        { finding: 'Magnesium 1.9 mg/dL (low-normal)', source: 'bloodwork' },
      ],
      cautions: ['Take magnesium ≥4 h apart from levothyroxine'],
      monitoring: ['Migraine days per month at 3 months'],
      refs: ['ahs-2021', 'peikert-1996', 'schoenen-1998'],
    },
    {
      id: 'el-cbti', name: 'CBT-I and a fixed sleep window', category: 'lifestyle', status: 'recommended', evidence_level: 'A', confidence: 'moderate',
      summary: 'Sleep 5.9 h with long latency and 03:00 waking; drives migraine and anxiety.',
      description: 'Cognitive behavioural therapy for insomnia is first-line. A fixed wake time, no screens in bed, caffeine before noon only and a wind-down routine address her pattern. Digital CBT-I fits her travel schedule.',
      action: 'Enrol in digital CBT-I; caffeine cut-off 12:00; fixed wake time 06:45.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 88, note: 'ACP guideline: CBT-I first-line.' },
        { dimension: 'Patient fit', weight: 0.25, score: 84, note: 'Latency 25–50 min; 03:00 waking.' },
        { dimension: 'Safety', weight: 0.15, score: 98, note: 'No drug risk.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.2, score: 60, note: 'Long hours and travel.' },
        { dimension: 'Expected impact', weight: 0.15, score: 72, note: 'Better sleep, fewer migraines.' },
      ],
      why_patient: [
        { finding: 'Average 5.9 h, latency 25–50 min (Oura)', source: 'sleep' },
        { finding: '58-hour work weeks with late filings', source: 'work' },
        { finding: 'Caffeine about 260 mg/day including afternoon freddo', source: 'nutrition' },
      ],
      cautions: [],
      monitoring: ['Sleep efficiency weekly'],
      refs: ['acp-insomnia-2016', 'aasm-sleep-2015', 'clark-2017'],
    },
    {
      id: 'el-vitd', name: 'Vitamin D3 2,000 IU daily with dinner', category: 'nutraceutical', status: 'consider', evidence_level: 'B', confidence: 'moderate',
      summary: '25-OH vitamin D 22 ng/mL on 1,000 IU taken with levothyroxine.',
      description: 'Moderate repletion is reasonable for a documented low level. Newer Endocrine Society guidance discourages routine testing and megadoses in healthy adults, so keep to a modest dose and avoid repeated testing.',
      action: 'Increase to 2,000 IU daily with dinner (with the calcium).',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.2, score: 62, note: 'Guideline-supported repletion; outcome trials neutral.' },
        { dimension: 'Patient fit', weight: 0.25, score: 70, note: '25-OH D 22 ng/mL.' },
        { dimension: 'Safety', weight: 0.2, score: 95, note: 'Safe at this dose.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.15, score: 92, note: 'Easy.' },
        { dimension: 'Expected impact', weight: 0.15, score: 45, note: 'Bone health; limited other benefit.' },
      ],
      why_patient: [{ finding: 'Vitamin D 22 ng/mL', source: 'bloodwork' }, { finding: 'Office work, little sun exposure', source: 'work' }],
      cautions: [],
      monitoring: [],
      refs: ['holick-2011', 'demay-2024', 'vital-2019'],
    },
    {
      id: 'el-ashwa', name: 'Ashwagandha 600 mg', category: 'nutraceutical', status: 'hold', evidence_level: 'C', confidence: 'low',
      summary: 'Can raise thyroid hormone levels while levothyroxine is being re-titrated.',
      description: 'Ashwagandha raised T3/T4 and lowered TSH in a randomised trial. Started 4 days ago, it confounds the TSH recheck after the timing fix. Hold it until thyroid levels are stable.',
      action: 'Pause ashwagandha; revisit after TSH is back in range.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 40, note: 'Small trials.' },
        { dimension: 'Patient fit', weight: 0.25, score: 30, note: 'Thyroid dose being adjusted.' },
        { dimension: 'Safety', weight: 0.2, score: 45, note: 'Thyroid and sedation interactions.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 50, note: '—' },
        { dimension: 'Feasibility', weight: 0.1, score: 70, note: '—' },
        { dimension: 'Expected impact', weight: 0.15, score: 30, note: 'Uncertain.' },
      ],
      why_patient: [{ finding: 'Started ashwagandha 600 mg 4 days ago', source: 'lifestyle' }, { finding: 'TSH 6.8 under correction', source: 'bloodwork' }],
      cautions: [],
      monitoring: [],
      refs: ['sharma-ashwa-2018'],
    },
    {
      id: 'el-sjw', name: 'St John’s wort for low mood', category: 'nutraceutical', status: 'avoid', evidence_level: 'A', confidence: 'high',
      summary: 'Serotonin syndrome risk with sertraline and triptans; she has asked about it.',
      description: 'St John’s wort is serotonergic and a strong CYP3A4/P-gp inducer. Combined with sertraline (and sumatriptan) it risks serotonin toxicity. Reply to her message explaining why, and offer the plan above instead.',
      action: 'Reply: do not start St John’s wort; explain the interaction.',
      dimensions: [
        { dimension: 'Evidence strength', weight: 0.25, score: 20, note: 'Interaction is well documented (scored as benefit, low).' },
        { dimension: 'Patient fit', weight: 0.25, score: 10, note: 'On sertraline and sumatriptan.' },
        { dimension: 'Safety', weight: 0.25, score: 5, note: 'Major interaction.' },
        { dimension: 'Genomic alignment', weight: 0.05, score: 20, note: 'CYP2C19 PM raises sertraline levels further.' },
        { dimension: 'Feasibility', weight: 0.1, score: 50, note: '—' },
        { dimension: 'Expected impact', weight: 0.1, score: 10, note: 'Harm outweighs benefit.' },
      ],
      why_patient: [{ finding: 'Message asking to try St John’s wort', source: 'lifestyle' }, { finding: 'Sertraline 50 mg + sumatriptan as needed', source: 'medications' }, { finding: 'CYP2C19 poor metaboliser', source: 'dna' }],
      cautions: [],
      monitoring: [],
      refs: ['boyer-2005', 'izzo-2009'],
    },
  ];

  return {
    id: 'p-eleni',
    mrn: 'MX-207315',
    display_name: 'Eleni Papadaki',
    given_name: 'Eleni',
    initials: 'EP',
    age: 41,
    sex: 'female',
    birth_date: '1985-06-19',
    city: 'Athens',
    country: 'Greece',
    timezone: 'Europe/Athens',
    languages: ['Greek', 'English'],
    occupation: 'Corporate lawyer',
    headline: 'Hashimoto’s with rising TSH from co-ingested binders, iron-deficiency anaemia from heavy periods, migraine, anxiety; CYP2C19 poor metaboliser.',
    tags: ['Thyroid', 'Iron', 'PGx', 'Migraine'],
    risk: { level: 'moderate', score: 54, drivers: ['TSH 6.8 rising', 'Hb 11.2', '≈8 migraine days/month', 'Interaction query: St John’s wort'] },
    care_team: [
      { name: 'Dr. Adel Mansour', role: 'Internal medicine · precision health (lead)' },
      { name: 'Dr. Katerina Vlachou', role: 'Gynaecology (referral pending)' },
      { name: 'Nikos Andreou', role: 'Clinical pharmacist' },
    ],
    conditions: [
      { name: 'Hashimoto’s thyroiditis with hypothyroidism', code: 'E06.3', since: '2018', status: 'active' },
      { name: 'Iron-deficiency anaemia', code: 'D50.0', since: '2026', status: 'active' },
      { name: 'Heavy menstrual bleeding', code: 'N92.0', since: '2025', status: 'active' },
      { name: 'Migraine without aura', code: 'G43.009', since: '2012', status: 'active' },
      { name: 'Generalised anxiety disorder', code: 'F41.1', since: '2025', status: 'active' },
      { name: 'Vitamin D insufficiency', code: 'E55.9', since: '2026', status: 'active' },
    ],
    allergies: [{ substance: 'Penicillin', reaction: 'Urticaria', severity: 'moderate' }],
    vitals: { measured_at: c.at(13, '10:15'), bp_systolic: 112, bp_diastolic: 72, heart_rate: 84, rhythm: 'Regular', weight_kg: 62, height_cm: 167.5, bmi: 22.1, spo2: 99, temperature_c: 36.4 },
    vitals_trend: daily(8, 204, (d, r) => ({ date: c.date(d * 7), bp_systolic: Math.round(108 + r() * 7), bp_diastolic: Math.round(68 + r() * 6), weight_kg: round(61.6 + r() * 0.9, 1) })),
    labs,
    genomics: {
      test: 'MEDX PGx 32-gene panel',
      lab: 'Synthetic Genomics Lab (demo)',
      reported_at: c.date(117),
      variants: [
        { gene: 'CYP2C19', variant: '*2/*2', genotype: '*2/*2', phenotype: 'Poor metaboliser', implication: 'Sertraline, citalopram, escitalopram: lower dose/slower titration or alternative; clopidogrel ineffective.', actionability: 'actionable', guideline: 'CPIC 2023' },
        { gene: 'CYP2D6', variant: '*1/*1', genotype: '*1/*1', phenotype: 'Normal metaboliser', implication: 'Standard dosing of CYP2D6 substrates (e.g., tramadol, many antidepressants).', actionability: 'informational' },
        { gene: 'CYP1A2', variant: '*1F/*1F', genotype: 'A/A (rs762551)', phenotype: 'Rapid (inducible) metaboliser', implication: 'Clears caffeine quickly.', actionability: 'informational' },
        { gene: 'F5', variant: 'rs6025', genotype: 'G/G', phenotype: 'No factor V Leiden', implication: 'No inherited thrombophilia on this marker.', actionability: 'informational' },
      ],
    },
    medications: [
      { id: 'el-m1', agent: 'levothyroxine', name: 'Levothyroxine', dose: '100 mcg', frequency: 'Every morning', route: 'Oral', indication: 'Hashimoto’s hypothyroidism', started: '2018-05', prescriber: 'Dr. Adel Mansour', adherence_pct: 97 },
      { id: 'el-m2', agent: 'sertraline', name: 'Sertraline', dose: '50 mg', frequency: 'Once daily', route: 'Oral', indication: 'Generalised anxiety disorder', started: '2025-03', prescriber: 'Dr. Adel Mansour', adherence_pct: 93 },
      { id: 'el-m3', agent: 'sumatriptan', name: 'Sumatriptan', dose: '50 mg', frequency: 'As needed for migraine (max 2/day)', route: 'Oral', indication: 'Migraine', started: '2016-01', prescriber: 'Dr. Adel Mansour', adherence_pct: null },
      { id: 'el-m4', agent: 'ferrous_sulfate', name: 'Ferrous sulfate', dose: '325 mg (65 mg iron)', frequency: 'Every morning', route: 'Oral', indication: 'Iron-deficiency anaemia', started: c.monthsAgo(2).slice(0, 7), prescriber: 'Dr. Adel Mansour', adherence_pct: 90 },
    ],
    supplements: [
      { id: 'el-s1', agent: 'calcium_carbonate', name: 'Calcium carbonate 600 mg + D3 1,000 IU', dose: '1 tablet', frequency: 'Every morning', reason: 'Bone health', since: '2023' },
      { id: 'el-s2', agent: 'vitamin_d3', name: 'Vitamin D3 (in calcium tablet)', dose: '1,000 IU', frequency: 'Daily', reason: 'Bone health', since: '2023' },
      { id: 'el-s3', agent: 'ashwagandha', name: 'Ashwagandha root extract', dose: '600 mg', frequency: 'Nightly', reason: 'Stress (friend’s recommendation)', since: c.date(4) },
    ],
    dietary_agents: ['coffee', 'alcohol'],
    nutrition: {
      pattern: 'Mediterranean-leaning but irregular: skips breakfast, late dinners',
      kcal_avg: 1850, carbs_pct: 46, protein_pct: 17, fat_pct: 37, sodium_mg: 2600, fiber_g: 21, added_sugar_g: 28, caffeine_mg: 260, alcohol_units_week: 4, water_l: 1.4, iron_mg: 9,
      highlights: ['Olive oil, legumes, greens', 'Fish twice weekly'],
      concerns: ['Levothyroxine, iron and calcium taken with espresso', 'Skipped breakfast and late lunch (migraine trigger)', 'Low dietary iron (≈9 mg/day vs 18 mg)'],
    },
    lifestyle: { smoking: 'Never', alcohol: '≈4 units/week (red wine)', caffeine: '≈260 mg/day (2 espressos + afternoon freddo)', screen_time_h: 9, stressors: ['Court deadlines', 'Travel to Brussels 2×/month'], social: 'Lives with partner; close family in Thessaloniki' },
    work: { role: 'Corporate lawyer, partner track', schedule: 'Office 09:00–20:00; frequent late filings', hours_week: 58, sedentary_hours_day: 10, stress: 8, exposures: 'Screen-heavy; flights 2×/month', travel: 'Athens–Brussels twice monthly' },
    sleep: { avg_hours: round(avg(sleepSeries.map((s) => s.hours)), 1), efficiency_pct: 79, latency_min: Math.round(avg(sleepSeries.map((s) => s.latency_min))), quality_avg: round(avg(sleepSeries.map((s) => s.quality)), 1), bedtime: '00:15', wake: '06:45', notes: 'Wakes around 03:00 ruminating; phone in bed', screening: { tool: 'ISI', score: 16, interpretation: 'Clinical insomnia, moderate' }, series: sleepSeries },
    fitness: { steps_avg: Math.round(avg(fitSeries.map((s) => s.steps))), active_minutes_week: 140, resting_hr: 72, vo2max_est: 34, hrv_ms: 38, notes: 'Yoga/Pilates 2–3×/week; walks to court', series: fitSeries },
    wellness: { mood_avg: round(avg(moodSeries.map((s) => s.mood)), 1), stress_avg: round(avg(moodSeries.map((s) => s.stress)), 1), energy_avg: round(avg(moodSeries.map((s) => s.energy)), 1), screening: [{ tool: 'GAD-7', score: 11, interpretation: 'Moderate anxiety' }, { tool: 'PHQ-9', score: 6, interpretation: 'Mild depressive symptoms' }, { tool: 'MIDAS', score: 18, interpretation: 'Moderate migraine disability' }], series: moodSeries },
    reported,
    appointments: [
      { id: 'el-a1', start: clinic.at(0, '11:00'), reason: 'Thyroid and iron review (telehealth from Athens)', channel: 'telehealth', status: 'scheduled' },
      { id: 'el-a2', start: clinic.ahead(49, '11:00'), reason: 'TSH and ferritin recheck', channel: 'telehealth', status: 'scheduled' },
    ],
    worklist: { time: '11:00', reason: 'Thyroid & iron review (telehealth)', channel: 'telehealth', status: 'telehealth_waiting', flags: [{ kind: 'abnormal_result', label: 'TSH 6.8', severity: 'warning' }, { kind: 'interaction', label: 'Asked about St John’s wort + sertraline', severity: 'critical' }, { kind: 'precision', label: 'CYP2C19 PM', severity: 'info' }] },
    timeline: [
      { at: c.at(1, '19:30'), type: 'message', label: 'Patient asked about St John’s wort' },
      { at: c.at(4, '20:00'), type: 'supplement', label: 'Started ashwagandha (self)' },
      { at: c.at(13, '08:30'), type: 'lab', label: 'Labs: TSH 6.8, ferritin 14, Hb 11.2' },
      { at: c.at(61, '10:00'), type: 'medication', label: 'Started ferrous sulfate 325 mg daily' },
      { at: c.at(117, '12:00'), type: 'genomics', label: 'PGx panel: CYP2C19 *2/*2' },
    ],
    care_plan: [
      { goal: 'TSH', target: '0.5–2.5 mIU/L', current: '6.8', status: 'off-track' },
      { goal: 'Ferritin', target: '>50 ng/mL', current: '14', status: 'off-track' },
      { goal: 'Migraine days', target: '<4/month', current: '≈8/month', status: 'off-track' },
      { goal: 'Sleep', target: '≥7 h', current: `${round(avg(sleepSeries.map((s) => s.hours)), 1)} h`, status: 'off-track' },
      { goal: 'GAD-7', target: '<5', current: '11', status: 'improving' },
    ],
    precision: {
      headline: 'Absorption-first plan: fix how medicines are taken before changing doses',
      summary: 'Most of her symptoms trace back to two fixable causes: levothyroxine and iron taken with binders, and heavy periods. Genotype-guided SSRI dosing and low-risk migraine preventives complete the plan.',
      signature: { title: 'Absorption–deficiency signature', summary: 'Autoimmune hypothyroidism under-treated through absorption, iron deficiency from menstrual loss, and a sleep–stress–migraine loop.', markers: [{ gene: 'CYP2C19', variant: '*2/*2', effect: 'Slow SSRI clearance' }] },
      next_best_test: { name: 'Pelvic ultrasound and coagulation screen', rationale: 'Heavy menstrual bleeding is driving iron loss; fibroids, polyps or a bleeding disorder change treatment.' },
      routes,
    },
    data_sources: [
      { id: 'bloodwork', kind: 'bloodwork', label: 'Blood work', source: 'Synthetic lab, Athens · thyroid, iron, CBC', updated: c.date(13), completeness: 92, items: labs.length, signals: ['TSH 6.8 ↑', 'Ferritin 14 ↓', 'Hb 11.2 ↓', 'Vitamin D 22 ↓'] },
      { id: 'dna', kind: 'dna', label: 'DNA (pharmacogenomics)', source: 'MEDX PGx 32-gene panel', updated: c.date(117), completeness: 100, items: 4, signals: ['CYP2C19 poor metaboliser', 'No factor V Leiden'] },
      { id: 'medications', kind: 'medications', label: 'Medications & supplements', source: 'Prescriptions + patient-reported', updated: c.date(4), completeness: 95, items: 7, signals: ['4 prescriptions', 'Ashwagandha started 4 days ago'] },
      { id: 'vitals', kind: 'vitals', label: 'Vitals', source: 'Telehealth + home scale', updated: c.date(13), completeness: 80, items: 9, signals: ['HR 84 (anaemia)', 'BMI 22.1'] },
      { id: 'nutrition', kind: 'nutrition', label: 'Nutrition profile', source: 'MEDX app food log (14 days)', updated: c.date(0), completeness: 88, items: reported.filter((e) => e.category === 'food').length, signals: ['Medicines with espresso daily', 'Iron ≈9 mg/day', 'Skips breakfast'] },
      { id: 'lifestyle', kind: 'lifestyle', label: 'Lifestyle profile', source: 'MEDX app check-ins', updated: c.date(1), completeness: 74, items: 3, signals: ['Wine ≈4 units/week', 'Asked about St John’s wort'] },
      { id: 'work', kind: 'work', label: 'Work & occupational', source: 'Intake + work log', updated: c.date(2), completeness: 82, items: 4, signals: ['58 h/week', '4 days ≥13 h in 2 weeks', 'Travel 2×/month'] },
      { id: 'sleep', kind: 'sleep', label: 'Sleep', source: 'Oura ring (14 nights)', updated: c.date(0), completeness: 100, items: 14, signals: ['5.9 h average', 'ISI 16'] },
      { id: 'fitness', kind: 'fitness', label: 'Fitness & activity', source: 'Oura ring + class log', updated: c.date(0), completeness: 96, items: 14, signals: ['Yoga 2–3×/week', '7,400 steps/day'] },
      { id: 'wellness', kind: 'wellness', label: 'Wellness, mood & symptoms', source: 'MEDX app check-in + headache diary', updated: c.date(0), completeness: 95, items: 20, signals: ['4 migraine days / 14', 'GAD-7 11', 'Heavy menses'] },
      { id: 'notes', kind: 'notes', label: 'Clinical notes & history', source: 'EHR (FHIR R4, synthetic)', updated: c.date(61), completeness: 70, items: 9, signals: ['Penicillin allergy'] },
    ],
    released: [
      { item_id: 'el-rel-1', kind: 'health_report', label: 'Lab results: thyroid and iron', summary: 'Your TSH is higher than before and your iron stores are low. The way the tablets are taken in the morning is likely part of the cause; we will review a new routine together.', released_at: c.at(12, '09:00') },
    ],
    reminders: [
      { delivery_id: 'el-r1', title: 'Levothyroxine 100 mcg', detail: 'On waking, with water only', status: 'completed', when_label: 'Taken 06:50' },
      { delivery_id: 'el-r2', title: 'Sertraline 50 mg', detail: 'Morning', status: 'completed', when_label: 'Taken 08:00' },
      { delivery_id: 'el-r3', title: 'Headache diary', detail: 'Log today’s headache status', status: 'due', when_label: 'Evening' },
    ],
  };
}
