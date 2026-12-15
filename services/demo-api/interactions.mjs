// Drug–drug, drug–nutraceutical and drug–food interaction rules for the synthetic MEDX demo.
// Curated from well-established interactions (see references.mjs). Demonstration content: it is not
// a complete interaction database and must not be used for clinical decisions.

import { resolveReferences } from './references.mjs';

/** @typedef {'drug'|'nutraceutical'|'food'} AgentKind */
/** @typedef {{ id: string, name: string, kind: AgentKind, group: string }} Agent */

/** @type {Agent[]} */
const agentList = [
  // Drugs
  { id: 'metformin', name: 'Metformin', kind: 'drug', group: 'Biguanide' },
  { id: 'semaglutide', name: 'Semaglutide', kind: 'drug', group: 'GLP-1 receptor agonist' },
  { id: 'empagliflozin', name: 'Empagliflozin', kind: 'drug', group: 'SGLT2 inhibitor' },
  { id: 'lisinopril', name: 'Lisinopril', kind: 'drug', group: 'ACE inhibitor' },
  { id: 'losartan', name: 'Losartan', kind: 'drug', group: 'Angiotensin receptor blocker' },
  { id: 'spironolactone', name: 'Spironolactone', kind: 'drug', group: 'Mineralocorticoid antagonist' },
  { id: 'metoprolol', name: 'Metoprolol succinate', kind: 'drug', group: 'Beta blocker' },
  { id: 'atorvastatin', name: 'Atorvastatin', kind: 'drug', group: 'Statin' },
  { id: 'rosuvastatin', name: 'Rosuvastatin', kind: 'drug', group: 'Statin' },
  { id: 'simvastatin', name: 'Simvastatin', kind: 'drug', group: 'Statin' },
  { id: 'ezetimibe', name: 'Ezetimibe', kind: 'drug', group: 'Cholesterol absorption inhibitor' },
  { id: 'warfarin', name: 'Warfarin', kind: 'drug', group: 'Vitamin K antagonist' },
  { id: 'apixaban', name: 'Apixaban', kind: 'drug', group: 'Direct oral anticoagulant' },
  { id: 'clopidogrel', name: 'Clopidogrel', kind: 'drug', group: 'P2Y12 inhibitor' },
  { id: 'omeprazole', name: 'Omeprazole', kind: 'drug', group: 'Proton pump inhibitor' },
  { id: 'pantoprazole', name: 'Pantoprazole', kind: 'drug', group: 'Proton pump inhibitor' },
  { id: 'amiodarone', name: 'Amiodarone', kind: 'drug', group: 'Antiarrhythmic' },
  { id: 'ibuprofen', name: 'Ibuprofen (OTC)', kind: 'drug', group: 'NSAID' },
  { id: 'naproxen', name: 'Naproxen (OTC)', kind: 'drug', group: 'NSAID' },
  { id: 'diclofenac_topical', name: 'Diclofenac gel (topical)', kind: 'drug', group: 'Topical NSAID' },
  { id: 'acetaminophen', name: 'Acetaminophen (paracetamol)', kind: 'drug', group: 'Analgesic' },
  { id: 'tramadol', name: 'Tramadol', kind: 'drug', group: 'Opioid analgesic' },
  { id: 'clarithromycin', name: 'Clarithromycin', kind: 'drug', group: 'Macrolide antibiotic' },
  { id: 'fluconazole', name: 'Fluconazole', kind: 'drug', group: 'Azole antifungal' },
  { id: 'levothyroxine', name: 'Levothyroxine', kind: 'drug', group: 'Thyroid hormone' },
  { id: 'sertraline', name: 'Sertraline', kind: 'drug', group: 'SSRI' },
  { id: 'sumatriptan', name: 'Sumatriptan', kind: 'drug', group: 'Triptan' },
  { id: 'ferrous_sulfate', name: 'Ferrous sulfate', kind: 'drug', group: 'Oral iron' },
  { id: 'coc_ee_drsp', name: 'Ethinylestradiol / drospirenone', kind: 'drug', group: 'Combined oral contraceptive' },
  { id: 'lng_iud', name: 'Levonorgestrel IUD', kind: 'drug', group: 'Progestin-only contraception' },
  // Nutraceuticals and supplements
  { id: 'berberine', name: 'Berberine', kind: 'nutraceutical', group: 'Botanical' },
  { id: 'fish_oil', name: 'Omega-3 fish oil', kind: 'nutraceutical', group: 'Fatty acid' },
  { id: 'calcium_carbonate', name: 'Calcium carbonate', kind: 'nutraceutical', group: 'Mineral' },
  { id: 'magnesium', name: 'Magnesium (citrate/glycinate)', kind: 'nutraceutical', group: 'Mineral' },
  { id: 'vitamin_d3', name: 'Vitamin D3', kind: 'nutraceutical', group: 'Vitamin' },
  { id: 'vitamin_b12', name: 'Vitamin B12', kind: 'nutraceutical', group: 'Vitamin' },
  { id: 'riboflavin', name: 'Riboflavin (B2)', kind: 'nutraceutical', group: 'Vitamin' },
  { id: 'ashwagandha', name: 'Ashwagandha', kind: 'nutraceutical', group: 'Botanical' },
  { id: 'st_johns_wort', name: 'St John’s wort', kind: 'nutraceutical', group: 'Botanical' },
  { id: 'turmeric', name: 'Turmeric / curcumin', kind: 'nutraceutical', group: 'Botanical' },
  { id: 'ginkgo', name: 'Ginkgo biloba', kind: 'nutraceutical', group: 'Botanical' },
  { id: 'glucosamine', name: 'Glucosamine', kind: 'nutraceutical', group: 'Joint supplement' },
  { id: 'red_yeast_rice', name: 'Red yeast rice', kind: 'nutraceutical', group: 'Botanical (monacolin K)' },
  { id: 'coq10', name: 'Coenzyme Q10', kind: 'nutraceutical', group: 'Antioxidant' },
  { id: 'myo_inositol', name: 'Myo-inositol', kind: 'nutraceutical', group: 'Insulin sensitiser' },
  { id: 'creatine', name: 'Creatine monohydrate', kind: 'nutraceutical', group: 'Sports supplement' },
  { id: 'caffeine_preworkout', name: 'Pre-workout (caffeine)', kind: 'nutraceutical', group: 'Stimulant' },
  { id: 'potassium_salt', name: 'Potassium salt substitute (KCl)', kind: 'nutraceutical', group: 'Mineral / food additive' },
  // Foods and drinks
  { id: 'coffee', name: 'Coffee / espresso', kind: 'food', group: 'Beverage' },
  { id: 'grapefruit', name: 'Grapefruit juice', kind: 'food', group: 'Beverage' },
  { id: 'leafy_greens', name: 'Leafy greens (vitamin K)', kind: 'food', group: 'Food' },
  { id: 'alcohol', name: 'Alcohol', kind: 'food', group: 'Beverage' },
];

export const agents = Object.freeze(Object.fromEntries(agentList.map((a) => [a.id, a])));
export const agentCatalog = agentList;

/** @typedef {'major'|'moderate'|'minor'} Severity */
/** @typedef {{ a: string, b: string, severity: Severity, effect: string, mechanism: string, management: string, refs: string[] }} Rule */

const bleedNsaid = (anticoag) => ({
  severity: 'major',
  effect: 'Markedly higher risk of gastrointestinal and other bleeding.',
  mechanism: `NSAIDs inhibit platelet function and injure the gastric mucosa on top of ${anticoag}.`,
  management: 'Avoid. Use acetaminophen (≤3 g/day) or a topical NSAID; add GI protection only if an NSAID is unavoidable.',
  refs: ['davidson-2014', 'holbrook-2005', 'acr-oa-2019'],
});

/** @type {Rule[]} */
const rules = [
  // Anticoagulants and antiplatelets
  { a: 'warfarin', b: 'ibuprofen', ...bleedNsaid('warfarin') },
  { a: 'warfarin', b: 'naproxen', ...bleedNsaid('warfarin') },
  { a: 'apixaban', b: 'ibuprofen', ...bleedNsaid('apixaban'), refs: ['davidson-2014', 'ehra-noac-2021'] },
  { a: 'apixaban', b: 'naproxen', ...bleedNsaid('apixaban'), refs: ['davidson-2014', 'ehra-noac-2021'] },
  { a: 'warfarin', b: 'clopidogrel', severity: 'major', effect: 'Additive bleeding risk.', mechanism: 'Anticoagulant plus P2Y12 platelet inhibition.', management: 'Use together only while clearly indicated (e.g., early after PCI); stop the antiplatelet at 12 months in stable coronary disease.', refs: ['afire-2019', 'acc-af-2023'] },
  { a: 'apixaban', b: 'clopidogrel', severity: 'major', effect: 'Additive bleeding risk.', mechanism: 'Anticoagulant plus P2Y12 platelet inhibition.', management: 'Limit duration to the indicated period; reassess at every visit.', refs: ['afire-2019', 'ehra-noac-2021'] },
  { a: 'warfarin', b: 'amiodarone', severity: 'major', effect: 'INR rises over 1–4 weeks; over-anticoagulation and bleeding.', mechanism: 'Amiodarone inhibits CYP2C9 and CYP3A4, slowing S- and R-warfarin clearance.', management: 'Reduce warfarin dose by about 25–50% and check INR weekly for the first weeks.', refs: ['sanoski-2002', 'holbrook-2005'] },
  { a: 'warfarin', b: 'fluconazole', severity: 'major', effect: 'Sharp INR rise.', mechanism: 'Potent CYP2C9 inhibition slows S-warfarin clearance.', management: 'Avoid or pre-emptively reduce warfarin and check INR within 3–5 days.', refs: ['holbrook-2005'] },
  { a: 'warfarin', b: 'clarithromycin', severity: 'moderate', effect: 'INR increase.', mechanism: 'CYP3A4 inhibition and altered gut flora.', management: 'Prefer a non-interacting antibiotic, or check INR during and after the course.', refs: ['holbrook-2005'] },
  { a: 'warfarin', b: 'st_johns_wort', severity: 'major', effect: 'INR falls; loss of stroke protection.', mechanism: 'Induction of CYP2C9/CYP3A4 increases warfarin clearance.', management: 'Avoid.', refs: ['izzo-2009', 'holbrook-2005'] },
  { a: 'warfarin', b: 'acetaminophen', severity: 'moderate', effect: 'INR can rise with regular use above about 2 g/day.', mechanism: 'Metabolite interferes with vitamin K–dependent clotting factor synthesis.', management: 'Acceptable analgesic; keep the dose steady and check INR if regular use starts.', refs: ['holbrook-2005'] },
  { a: 'warfarin', b: 'tramadol', severity: 'moderate', effect: 'Reports of INR increase and bleeding.', mechanism: 'Possible CYP-mediated interaction.', management: 'Monitor INR when starting or stopping.', refs: ['holbrook-2005'] },
  { a: 'warfarin', b: 'omeprazole', severity: 'minor', effect: 'Small INR increase possible.', mechanism: 'CYP2C19 inhibition slows R-warfarin metabolism.', management: 'Check INR after starting or stopping.', refs: ['holbrook-2005'] },
  { a: 'warfarin', b: 'fish_oil', severity: 'minor', effect: 'Possible small increase in bleeding tendency at high doses.', mechanism: 'Omega-3s have mild antiplatelet effects.', management: 'Doses up to about 3 g/day are usually tolerated; monitor for bruising.', refs: ['holbrook-2005'] },
  { a: 'warfarin', b: 'turmeric', severity: 'moderate', effect: 'Case reports of INR rise and bleeding.', mechanism: 'Antiplatelet activity and possible CYP inhibition by curcumin.', management: 'Avoid supplemental doses; culinary amounts are fine.', refs: ['izzo-2009'] },
  { a: 'warfarin', b: 'ginkgo', severity: 'moderate', effect: 'Bleeding reports including intracranial haemorrhage.', mechanism: 'Ginkgolide B inhibits platelet-activating factor.', management: 'Avoid; no proven cognitive benefit (GEM trial).', refs: ['izzo-2009', 'gem-2008'] },
  { a: 'warfarin', b: 'glucosamine', severity: 'moderate', effect: 'Reports of INR increase.', mechanism: 'Unclear; reported in pharmacovigilance data.', management: 'Avoid or monitor INR closely after starting.', refs: ['holbrook-2005'] },
  { a: 'warfarin', b: 'leafy_greens', severity: 'moderate', effect: 'Swings in vitamin K intake destabilise the INR.', mechanism: 'Dietary vitamin K directly antagonises warfarin.', management: 'Keep vitamin K intake consistent week to week rather than avoiding greens.', refs: ['holbrook-2005', 'cpic-warfarin-2017'] },
  { a: 'warfarin', b: 'alcohol', severity: 'moderate', effect: 'Binge drinking raises INR; chronic heavy use lowers it and adds fall/bleed risk.', mechanism: 'Acute CYP inhibition; chronic induction and liver effects.', management: 'Keep intake low and steady (≤1–2 drinks/day).', refs: ['holbrook-2005'] },
  { a: 'warfarin', b: 'grapefruit', severity: 'minor', effect: 'Theoretical small INR increase.', mechanism: 'Intestinal CYP3A4 inhibition affects R-warfarin.', management: 'Usually no action; avoid large daily amounts.', refs: ['bailey-2013'] },
  { a: 'warfarin', b: 'sertraline', severity: 'moderate', effect: 'Higher bleeding risk without large INR change.', mechanism: 'SSRIs deplete platelet serotonin.', management: 'Monitor for bleeding; consider GI protection in high-risk patients.', refs: ['deabajo-2008'] },
  { a: 'apixaban', b: 'st_johns_wort', severity: 'major', effect: 'Lower apixaban levels; loss of protection.', mechanism: 'Strong P-gp and CYP3A4 induction.', management: 'Avoid.', refs: ['ehra-noac-2021', 'izzo-2009'] },
  { a: 'apixaban', b: 'clarithromycin', severity: 'moderate', effect: 'Higher apixaban exposure and bleeding risk.', mechanism: 'CYP3A4 and P-gp inhibition.', management: 'Prefer azithromycin or doxycycline; if needed, monitor closely.', refs: ['ehra-noac-2021'] },
  { a: 'apixaban', b: 'fluconazole', severity: 'moderate', effect: 'Higher apixaban exposure.', mechanism: 'Moderate CYP3A4 inhibition.', management: 'Short courses usually acceptable with bleeding vigilance.', refs: ['ehra-noac-2021'] },
  { a: 'apixaban', b: 'amiodarone', severity: 'minor', effect: 'Modest rise in apixaban levels.', mechanism: 'P-gp inhibition.', management: 'No dose change required; monitor.', refs: ['ehra-noac-2021'] },
  { a: 'apixaban', b: 'turmeric', severity: 'moderate', effect: 'Additive bleeding tendency.', mechanism: 'Antiplatelet activity of curcumin.', management: 'Avoid supplemental doses.', refs: ['izzo-2009'] },
  { a: 'apixaban', b: 'ginkgo', severity: 'moderate', effect: 'Additive bleeding tendency.', mechanism: 'Platelet-activating factor inhibition.', management: 'Avoid.', refs: ['izzo-2009'] },
  { a: 'apixaban', b: 'fish_oil', severity: 'minor', effect: 'Possible small additive bleeding tendency.', mechanism: 'Mild antiplatelet effect.', management: 'Usually acceptable; monitor for bruising.', refs: ['ehra-noac-2021'] },
  { a: 'apixaban', b: 'sertraline', severity: 'moderate', effect: 'Higher bleeding risk.', mechanism: 'SSRIs impair platelet serotonin uptake.', management: 'Monitor; consider GI protection if other risks.', refs: ['deabajo-2008'] },
  { a: 'clopidogrel', b: 'omeprazole', severity: 'moderate', effect: 'Less antiplatelet effect from clopidogrel.', mechanism: 'Omeprazole inhibits CYP2C19, which activates clopidogrel.', management: 'Switch to pantoprazole if a PPI is needed.', refs: ['fda-clopi-ppi-2009', 'cpic-clopidogrel-2022'] },
  { a: 'clopidogrel', b: 'ibuprofen', severity: 'moderate', effect: 'Higher GI bleeding risk.', mechanism: 'Additive platelet inhibition and mucosal injury.', management: 'Avoid regular use; prefer acetaminophen or topical NSAID.', refs: ['davidson-2014'] },
  { a: 'clopidogrel', b: 'naproxen', severity: 'moderate', effect: 'Higher GI bleeding risk.', mechanism: 'Additive platelet inhibition and mucosal injury.', management: 'Avoid regular use.', refs: ['davidson-2014'] },
  { a: 'clopidogrel', b: 'ginkgo', severity: 'moderate', effect: 'Additive bleeding tendency.', mechanism: 'Platelet-activating factor inhibition.', management: 'Avoid.', refs: ['izzo-2009'] },
  { a: 'clopidogrel', b: 'turmeric', severity: 'moderate', effect: 'Additive bleeding tendency.', mechanism: 'Curcumin antiplatelet activity.', management: 'Avoid supplemental doses.', refs: ['izzo-2009'] },
  { a: 'clopidogrel', b: 'fish_oil', severity: 'minor', effect: 'Small additive antiplatelet effect.', mechanism: 'Omega-3 platelet effects.', management: 'Usually acceptable.', refs: ['holbrook-2005'] },
  { a: 'diclofenac_topical', b: 'warfarin', severity: 'minor', effect: 'Low systemic absorption; small bleeding signal.', mechanism: 'Minimal systemic NSAID exposure from gel.', management: 'Preferred over oral NSAIDs; monitor for bruising.', refs: ['acr-oa-2019'] },
  { a: 'diclofenac_topical', b: 'apixaban', severity: 'minor', effect: 'Low systemic absorption; small bleeding signal.', mechanism: 'Minimal systemic NSAID exposure from gel.', management: 'Preferred over oral NSAIDs.', refs: ['acr-oa-2019'] },
  // Statins
  { a: 'atorvastatin', b: 'clarithromycin', severity: 'major', effect: 'Statin myopathy, rhabdomyolysis and acute kidney injury.', mechanism: 'Strong CYP3A4 inhibition raises atorvastatin exposure.', management: 'Pause the statin during the course or use azithromycin.', refs: ['patel-clari-2013'] },
  { a: 'simvastatin', b: 'clarithromycin', severity: 'major', effect: 'High rhabdomyolysis risk (contraindicated).', mechanism: 'Strong CYP3A4 inhibition.', management: 'Do not combine; hold simvastatin.', refs: ['patel-clari-2013'] },
  { a: 'atorvastatin', b: 'grapefruit', severity: 'moderate', effect: 'Higher statin exposure with large daily amounts.', mechanism: 'Intestinal CYP3A4 inhibition.', management: 'Limit to a small glass occasionally, or switch to rosuvastatin.', refs: ['bailey-2013'] },
  { a: 'simvastatin', b: 'grapefruit', severity: 'major', effect: 'Several-fold higher simvastatin exposure; myopathy.', mechanism: 'Intestinal CYP3A4 inhibition.', management: 'Avoid grapefruit or change statin.', refs: ['bailey-2013'] },
  { a: 'simvastatin', b: 'amiodarone', severity: 'major', effect: 'Myopathy risk.', mechanism: 'CYP3A4 inhibition.', management: 'Do not exceed simvastatin 20 mg; prefer another statin.', refs: ['bailey-2013'] },
  { a: 'atorvastatin', b: 'amiodarone', severity: 'minor', effect: 'Modest rise in statin exposure.', mechanism: 'CYP3A4 inhibition.', management: 'Use the lowest effective dose; watch for muscle symptoms.', refs: ['bailey-2013'] },
  { a: 'atorvastatin', b: 'red_yeast_rice', severity: 'major', effect: 'Duplicate statin therapy; myopathy risk.', mechanism: 'Red yeast rice contains monacolin K (lovastatin).', management: 'Stop red yeast rice.', refs: ['gordon-ryr-2010'] },
  { a: 'rosuvastatin', b: 'red_yeast_rice', severity: 'major', effect: 'Duplicate statin therapy; myopathy risk.', mechanism: 'Red yeast rice contains monacolin K (lovastatin).', management: 'Stop red yeast rice.', refs: ['gordon-ryr-2010'] },
  { a: 'simvastatin', b: 'red_yeast_rice', severity: 'major', effect: 'Duplicate statin therapy; myopathy risk.', mechanism: 'Red yeast rice contains monacolin K (lovastatin).', management: 'Stop red yeast rice.', refs: ['gordon-ryr-2010'] },
  { a: 'atorvastatin', b: 'berberine', severity: 'minor', effect: 'Possible modest rise in statin levels.', mechanism: 'Berberine weakly inhibits CYP3A4.', management: 'Watch for muscle symptoms.', refs: ['yin-2008'] },
  { a: 'atorvastatin', b: 'coq10', severity: 'minor', effect: 'No harmful interaction; no proven benefit for statin muscle symptoms.', mechanism: 'Statins lower CoQ10 levels, but supplementation did not improve symptoms in trials.', management: 'Optional; do not rely on it instead of a statin change.', refs: ['banach-coq10-2015'] },
  // Glucose lowering
  { a: 'metformin', b: 'berberine', severity: 'moderate', effect: 'Additive glucose lowering and gastrointestinal upset; product quality varies.', mechanism: 'Overlapping AMPK activation; berberine may raise metformin exposure via OCT inhibition.', management: 'Avoid adding; if used, monitor glucose and GI tolerance. Stop when starting a GLP-1 RA.', refs: ['yin-2008', 'wei-2012'] },
  { a: 'metformin', b: 'alcohol', severity: 'moderate', effect: 'Hypoglycaemia and rare lactic acidosis with heavy intake.', mechanism: 'Alcohol impairs hepatic gluconeogenesis and lactate clearance.', management: 'Limit alcohol; avoid binge drinking.', refs: ['ada-2025'] },
  { a: 'metformin', b: 'vitamin_b12', severity: 'minor', effect: 'Long-term metformin lowers B12 (nutrient depletion, not a harmful interaction).', mechanism: 'Reduced ileal B12 absorption.', management: 'Check B12 periodically; supplement if low or borderline with symptoms.', refs: ['aroda-2016'] },
  { a: 'metformin', b: 'semaglutide', severity: 'minor', effect: 'Additive gastrointestinal effects; low hypoglycaemia risk.', mechanism: 'Both slow intake and cause GI symptoms early.', management: 'Titrate semaglutide slowly.', refs: ['ada-2025'] },
  { a: 'metformin', b: 'empagliflozin', severity: 'minor', effect: 'Complementary; small risk of volume depletion.', mechanism: 'Different mechanisms; SGLT2i causes osmotic diuresis.', management: 'Hydration advice; hold both during acute illness (sick-day rules).', refs: ['ada-2025'] },
  { a: 'metformin', b: 'myo_inositol', severity: 'minor', effect: 'Additive insulin-sensitising effect; well tolerated.', mechanism: 'Complementary insulin-signalling pathways.', management: 'Acceptable together.', refs: ['unfer-2017'] },
  { a: 'empagliflozin', b: 'lisinopril', severity: 'minor', effect: 'Additive blood-pressure lowering and an expected small early eGFR dip.', mechanism: 'Natriuresis plus RAAS blockade.', management: 'Recheck creatinine and potassium 2–4 weeks after starting.', refs: ['empakidney-2023'] },
  // Potassium
  { a: 'lisinopril', b: 'potassium_salt', severity: 'major', effect: 'Hyperkalaemia, which can cause dangerous arrhythmias.', mechanism: 'ACE inhibitors reduce potassium excretion; KCl salt substitute adds potassium.', management: 'Stop the potassium salt substitute; use herbs and spices; recheck potassium.', refs: ['raebel-2012', 'ssass-2021'] },
  { a: 'losartan', b: 'potassium_salt', severity: 'major', effect: 'Hyperkalaemia.', mechanism: 'ARBs reduce potassium excretion; KCl adds potassium.', management: 'Avoid potassium salt substitutes; check potassium.', refs: ['raebel-2012'] },
  { a: 'lisinopril', b: 'spironolactone', severity: 'major', effect: 'Hyperkalaemia.', mechanism: 'Two potassium-retaining mechanisms.', management: 'Use only with close potassium and creatinine monitoring.', refs: ['raebel-2012'] },
  { a: 'losartan', b: 'spironolactone', severity: 'major', effect: 'Hyperkalaemia.', mechanism: 'Two potassium-retaining mechanisms.', management: 'Use only with close potassium and creatinine monitoring.', refs: ['raebel-2012'] },
  { a: 'coc_ee_drsp', b: 'spironolactone', severity: 'moderate', effect: 'Higher potassium.', mechanism: 'Drospirenone has antimineralocorticoid activity like spironolactone.', management: 'Check potassium after starting.', refs: ['raebel-2012'] },
  { a: 'coc_ee_drsp', b: 'potassium_salt', severity: 'moderate', effect: 'Higher potassium.', mechanism: 'Drospirenone retains potassium.', management: 'Avoid regular KCl salt substitutes.', refs: ['raebel-2012'] },
  { a: 'lisinopril', b: 'ibuprofen', severity: 'moderate', effect: 'Weaker BP control and risk of acute kidney injury.', mechanism: 'NSAIDs block renal prostaglandins that maintain glomerular filtration.', management: 'Avoid regular NSAIDs; check renal function if used.', refs: ['acr-oa-2019'] },
  { a: 'losartan', b: 'ibuprofen', severity: 'moderate', effect: 'Weaker BP control and risk of acute kidney injury, especially with CKD.', mechanism: 'Renal prostaglandin inhibition.', management: 'Avoid regular NSAIDs; check renal function if used.', refs: ['acr-oa-2019'] },
  { a: 'losartan', b: 'naproxen', severity: 'moderate', effect: 'Weaker BP control and risk of acute kidney injury.', mechanism: 'Renal prostaglandin inhibition.', management: 'Avoid regular NSAIDs.', refs: ['acr-oa-2019'] },
  // Thyroid and minerals
  { a: 'levothyroxine', b: 'calcium_carbonate', severity: 'moderate', effect: 'Lower levothyroxine absorption; TSH rises.', mechanism: 'Calcium binds levothyroxine in the gut.', management: 'Separate by at least 4 hours.', refs: ['singh-2000', 'ata-2014'] },
  { a: 'levothyroxine', b: 'ferrous_sulfate', severity: 'moderate', effect: 'Lower levothyroxine absorption; TSH rises.', mechanism: 'Iron forms insoluble complexes with levothyroxine.', management: 'Separate by at least 4 hours.', refs: ['campbell-1992', 'ata-2014'] },
  { a: 'levothyroxine', b: 'coffee', severity: 'moderate', effect: 'Lower levothyroxine absorption.', mechanism: 'Coffee binds levothyroxine and speeds gut transit.', management: 'Take levothyroxine with water 30–60 minutes before coffee.', refs: ['benvenga-2008', 'ata-2014'] },
  { a: 'levothyroxine', b: 'magnesium', severity: 'moderate', effect: 'Lower levothyroxine absorption.', mechanism: 'Polyvalent cations bind levothyroxine.', management: 'Separate by at least 4 hours (take magnesium in the evening).', refs: ['ata-2014'] },
  { a: 'levothyroxine', b: 'omeprazole', severity: 'minor', effect: 'Possible lower absorption over time.', mechanism: 'Reduced gastric acidity impairs tablet dissolution.', management: 'Recheck TSH after starting a PPI.', refs: ['ata-2014'] },
  { a: 'levothyroxine', b: 'ashwagandha', severity: 'moderate', effect: 'Thyroid hormone levels may rise; dose needs can shift.', mechanism: 'Ashwagandha raised T3/T4 in a randomised trial.', management: 'Hold while titrating levothyroxine; recheck TSH if continued.', refs: ['sharma-ashwa-2018'] },
  { a: 'ferrous_sulfate', b: 'calcium_carbonate', severity: 'moderate', effect: 'Less iron absorbed.', mechanism: 'Calcium inhibits intestinal iron uptake.', management: 'Take iron and calcium at different times of day.', refs: ['hallberg-1991'] },
  { a: 'ferrous_sulfate', b: 'coffee', severity: 'moderate', effect: 'Less iron absorbed.', mechanism: 'Coffee polyphenols bind non-heme iron.', management: 'Take iron with water or vitamin C, at least 1 hour away from coffee.', refs: ['morck-1983'] },
  { a: 'ferrous_sulfate', b: 'omeprazole', severity: 'minor', effect: 'Less iron absorbed.', mechanism: 'Iron absorption needs gastric acid.', management: 'Monitor ferritin response.', refs: ['pasricha-2021'] },
  // Serotonergic
  { a: 'sertraline', b: 'st_johns_wort', severity: 'major', effect: 'Serotonin syndrome (agitation, tremor, hyperthermia).', mechanism: 'Additive serotonergic activity.', management: 'Do not combine.', refs: ['boyer-2005', 'izzo-2009'] },
  { a: 'sertraline', b: 'tramadol', severity: 'major', effect: 'Serotonin syndrome and lower seizure threshold.', mechanism: 'Additive serotonergic effects; CYP2D6 interplay.', management: 'Avoid; choose a non-serotonergic analgesic.', refs: ['boyer-2005'] },
  { a: 'sertraline', b: 'sumatriptan', severity: 'moderate', effect: 'Rare serotonin syndrome (regulatory warning); absolute risk low.', mechanism: 'Additive serotonergic activity.', management: 'May be used together with counselling on warning signs.', refs: ['boyer-2005'] },
  { a: 'sertraline', b: 'ibuprofen', severity: 'moderate', effect: 'Higher upper GI bleeding risk.', mechanism: 'SSRIs deplete platelet serotonin; NSAIDs injure the mucosa.', management: 'Prefer acetaminophen; add GI protection if NSAIDs are needed regularly.', refs: ['deabajo-2008'] },
  { a: 'sertraline', b: 'naproxen', severity: 'moderate', effect: 'Higher upper GI bleeding risk.', mechanism: 'SSRI plus NSAID.', management: 'Prefer acetaminophen.', refs: ['deabajo-2008'] },
  { a: 'sertraline', b: 'ashwagandha', severity: 'minor', effect: 'Possible additive sedation; limited data.', mechanism: 'Ashwagandha has GABAergic activity.', management: 'Monitor for drowsiness.', refs: ['izzo-2009'] },
  { a: 'sertraline', b: 'alcohol', severity: 'minor', effect: 'Additive sedation and worse mood control.', mechanism: 'CNS depression.', management: 'Limit alcohol.', refs: ['boyer-2005'] },
  { a: 'sumatriptan', b: 'st_johns_wort', severity: 'moderate', effect: 'Serotonin toxicity risk.', mechanism: 'Additive serotonergic activity.', management: 'Avoid.', refs: ['boyer-2005'] },
  // Contraception and caffeine
  { a: 'coc_ee_drsp', b: 'st_johns_wort', severity: 'major', effect: 'Contraceptive failure and breakthrough bleeding.', mechanism: 'CYP3A4 induction lowers hormone levels.', management: 'Avoid or use a non-hormonal/IUD method.', refs: ['izzo-2009'] },
  { a: 'coc_ee_drsp', b: 'caffeine_preworkout', severity: 'minor', effect: 'Caffeine lasts longer (about twice the half-life).', mechanism: 'Ethinylestradiol inhibits CYP1A2.', management: 'Lower caffeine dose and avoid it after early afternoon.', refs: ['abernethy-1985'] },
  { a: 'coc_ee_drsp', b: 'coffee', severity: 'minor', effect: 'Caffeine lasts longer.', mechanism: 'Ethinylestradiol inhibits CYP1A2.', management: 'Keep total caffeine moderate.', refs: ['abernethy-1985'] },
  { a: 'caffeine_preworkout', b: 'coffee', severity: 'minor', effect: 'Total caffeine easily exceeds 400 mg/day; poorer sleep, palpitations.', mechanism: 'Same active compound from two sources.', management: 'Count all sources; cap daily total.', refs: ['clark-2017', 'drake-2013'] },
];

const pairKey = (a, b) => [a, b].sort().join('|');
const ruleIndex = new Map(rules.map((r) => [pairKey(r.a, r.b), r]));
export const ruleCount = rules.length;

const SEVERITY_RANK = { major: 3, moderate: 2, minor: 1 };

/**
 * Patient-specific drug–gene / drug–condition alerts (single agent, not pairs).
 * @param {any} patient
 * @param {Set<string>} present
 */
function patientAlerts(patient, present) {
  const out = [];
  const gene = (g) => patient.genomics?.variants?.find((v) => v.gene === g);
  const lab = (code) => patient.labs?.find((l) => l.code === code);
  const add = (agent, severity, title, detail, refs) => {
    if (present.has(agent)) out.push({ agent, agent_name: agents[agent]?.name ?? agent, severity, title, detail, references: resolveReferences(refs) });
  };
  const f5 = gene('F5');
  if (f5 && /G\/A|A\/A/.test(f5.genotype)) {
    add('coc_ee_drsp', 'major', 'Factor V Leiden with an estrogen-containing pill', 'Combined hormonal contraception is category 4 (unacceptable risk) with a known thrombogenic mutation; drospirenone carries higher VTE risk than levonorgestrel.', ['us-mec-2024', 'lidegaard-2011']);
  }
  const slco = gene('SLCO1B1');
  if (slco && /decreased|poor/i.test(slco.phenotype)) {
    add('simvastatin', 'major', 'SLCO1B1 decreased function', 'Avoid simvastatin 40–80 mg; higher myopathy risk.', ['cpic-slco1b1-2022']);
    add('atorvastatin', 'moderate', 'SLCO1B1 decreased function', 'CPIC: prescribe atorvastatin ≤40 mg; consider rosuvastatin ≤20 mg if more lowering is needed.', ['cpic-slco1b1-2022']);
    add('rosuvastatin', 'minor', 'SLCO1B1 decreased function', 'CPIC: keep rosuvastatin ≤20 mg.', ['cpic-slco1b1-2022']);
  }
  const c19 = gene('CYP2C19');
  if (c19 && /intermediate|poor/i.test(c19.phenotype)) {
    add('clopidogrel', 'moderate', `CYP2C19 ${c19.phenotype.toLowerCase()}`, 'Less clopidogrel is converted to its active form; prefer an alternative when an antiplatelet is indicated.', ['cpic-clopidogrel-2022']);
    if (/poor/i.test(c19.phenotype)) add('sertraline', 'moderate', 'CYP2C19 poor metaboliser', 'Higher sertraline levels: lower starting dose, slower titration, or an alternative.', ['cpic-ssri-2023']);
  }
  const c29 = gene('CYP2C9');
  const vk = gene('VKORC1');
  if ((c29 && /\*3|\*2/.test(c29.genotype)) || (vk && /A/.test(vk.genotype))) {
    add('warfarin', 'moderate', 'CYP2C9 / VKORC1 warfarin sensitivity', 'Lower dose needs and higher over-anticoagulation risk; interactions that raise INR have a larger effect.', ['cpic-warfarin-2017']);
  }
  const egfr = lab('egfr');
  if (egfr && egfr.value < 60) {
    for (const nsaid of ['ibuprofen', 'naproxen']) add(nsaid, 'moderate', `eGFR ${egfr.value} mL/min/1.73m²`, 'NSAIDs can worsen kidney function in CKD.', ['acr-oa-2019']);
  }
  const k = lab('potassium');
  if (k && k.value >= 5.0) {
    for (const a of ['lisinopril', 'losartan', 'spironolactone', 'potassium_salt']) add(a, 'moderate', `Potassium ${k.value} mmol/L`, 'Potassium is already at the top of the range; potassium-raising combinations carry more risk.', ['raebel-2012']);
  }
  const cyp1a2 = gene('CYP1A2');
  if (cyp1a2 && /slow|reduced/i.test(cyp1a2.phenotype)) {
    add('caffeine_preworkout', 'minor', 'CYP1A2 slow caffeine metaboliser', 'Caffeine clears slowly; high intake has been linked to higher cardiovascular risk in slow metabolisers.', ['cornelis-2006']);
    add('coffee', 'minor', 'CYP1A2 slow caffeine metaboliser', 'Caffeine clears slowly; keep intake moderate and early in the day.', ['cornelis-2006']);
  }
  return out.sort((x, y) => SEVERITY_RANK[y.severity] - SEVERITY_RANK[x.severity]);
}

/** Agent ids currently taken by a patient (prescriptions, supplements, regular foods/drinks). */
export function patientAgentIds(patient) {
  return [
    ...(patient.medications ?? []).map((m) => m.agent),
    ...(patient.supplements ?? []).map((s) => s.agent),
    ...(patient.dietary_agents ?? []),
  ].filter((id) => agents[id]);
}

/**
 * Check every pair among the patient's current agents plus any added candidates.
 * @param {any} patient
 * @param {{ add?: string[], exclude?: string[] }} options
 */
export function checkInteractions(patient, { add = [], exclude = [] } = {}) {
  const current = patientAgentIds(patient).filter((id) => !exclude.includes(id));
  const candidates = add.filter((id) => agents[id] && !current.includes(id));
  const all = [...current, ...candidates];
  const present = new Set(all);
  const pairs = [];
  for (let i = 0; i < all.length; i += 1) {
    for (let j = i + 1; j < all.length; j += 1) {
      const rule = ruleIndex.get(pairKey(all[i], all[j]));
      if (!rule) continue;
      pairs.push({
        id: pairKey(rule.a, rule.b),
        a: { id: rule.a, name: agents[rule.a].name, kind: agents[rule.a].kind },
        b: { id: rule.b, name: agents[rule.b].name, kind: agents[rule.b].kind },
        severity: rule.severity,
        type: agents[rule.a].kind === 'drug' && agents[rule.b].kind === 'drug' ? 'drug-drug' : agents[rule.a].kind === 'food' || agents[rule.b].kind === 'food' ? 'drug-food' : 'drug-nutraceutical',
        involves_candidate: candidates.includes(rule.a) || candidates.includes(rule.b),
        effect: rule.effect,
        mechanism: rule.mechanism,
        management: rule.management,
        references: resolveReferences(rule.refs),
      });
    }
  }
  pairs.sort((x, y) => SEVERITY_RANK[y.severity] - SEVERITY_RANK[x.severity] || Number(y.involves_candidate) - Number(x.involves_candidate));
  const alerts = patientAlerts(patient, present);
  const counts = { major: 0, moderate: 0, minor: 0 };
  for (const p of pairs) counts[p.severity] += 1;
  return {
    patient_id: patient.id,
    checked_agents: all.map((id) => ({ id, name: agents[id].name, kind: agents[id].kind, group: agents[id].group, candidate: candidates.includes(id) })),
    pairs,
    alerts,
    counts,
    synthetic: true,
    disclaimer: 'Demonstration interaction rules on synthetic patients. Not a complete interaction database; not for clinical use.',
  };
}
