// Cindy — the MEDX clinician assistant (demo). Built-in retrieval: answers are assembled from the
// synthetic patient record with sources, never generated freely. No external AI service is called.

import { agentCatalog, agents, checkInteractions, patientAgentIds } from './interactions.mjs';
import { resolveReferences } from './references.mjs';

const DISCLAIMER = 'Decision support from synthetic records. Verify before acting.';

const INTENTS = [
  ['help', /\b(help|what can you|how do i use|capabilit)/i],
  ['cohort', /\b(today|schedule|worklist|clinic list|all (my )?patients|who needs|who should i see|which patient|my (day|list))/i],
  ['risk', /\b(risk|urgent|worr|red flag|attention|priorit|concern|danger|safety)/i],
  ['interactions', /\b(interact|combin|together with|safe (to|with)|mix|contraindicat|can (he|she|they|i) (take|add|start|use|try))/i],
  ['plan', /\b(plan|treat|recommend|route|next step|what should|option|precision|manag|therap)/i],
  ['why', /\b(why|rationale|justif|evidence for|ranked|ranking)/i],
  ['meds', /\b(med(s|ication|icine)|drug|prescri|taking|supplement|pill|regimen)/i],
  ['labs', /\b(lab|blood ?work|result|bloods|panel)/i],
  ['genomics', /\b(gene|genetic|dna|pgx|pharmacogen|genotype|variant|cyp\d|slco1b1|vkorc1|factor v|leiden)/i],
  ['sleep', /\b(sleep|slept|insomnia|apn(o)?ea|snor|bedtime|tired)/i],
  ['fitness', /\b(fitness|exercis|activit|steps|workout|training|vo2|hrv|crossfit|walk|golf|yoga)/i],
  ['nutrition', /\b(nutrition|diet|food|eat|meal|caffeine|coffee|sugar|sodium|salt|calorie|protein)/i],
  ['wellness', /\b(wellness|wellbeing|mood|stress|anxi|depress|energy|fatigue|migraine|headache|symptom|feeling)/i],
  ['work', /\b(work(ing|load|s)?\b|job|shift|occupation|career|office)/i],
  ['lifestyle', /\b(lifestyle|smok|alcohol|drink|shisha|habit)/i],
  ['reported', /\b(logged|logs?\b|reported|journal|diary|app data|user[- ]reported|patient[- ]reported|wearable|watch)/i],
  ['allergies', /\ballerg/i],
  ['conditions', /\b(condition|diagnos|problem list|history|comorbid)/i],
  ['appointments', /\b(appointment|visit|follow[- ]?up|booked)/i],
  ['synthesis', /\b(data source|synthesis|what data|coverage|sources)/i],
  ['overview', /\b(summary|summari[sz]e|overview|snapshot|brief|tell me about|who is|background|case)/i],
];

const LAB_ALIASES = [
  ['hba1c', /\b(hba1c|a1c|glycated)\b/i], ['glucose_fasting', /\b(fasting glucose|glucose|blood sugar)\b/i], ['ldl', /\bldl\b/i], ['hdl', /\bhdl\b/i], ['tg', /\btriglycerides?\b/i],
  ['alt', /\balt\b/i], ['egfr', /\begfr\b/i], ['creatinine', /\bcreatinine\b/i], ['uacr', /\b(uacr|albumin|albuminuria)\b/i], ['potassium', /\b(potassium|k\+|hyperkal)/i],
  ['tsh', /\btsh\b/i], ['ft4', /\b(free t4|ft4)\b/i], ['ferritin', /\bferritin\b/i], ['hb', /\b(ha?emoglobin|hb)\b/i], ['vitd', /\bvitamin d\b/i], ['b12', /\b(b12|cobalamin)\b/i],
  ['inr', /\binr\b/i], ['ntprobnp', /\b(bnp|nt-?probnp)\b/i], ['ck', /\b(ck|creatine kinase)\b/i], ['homa_ir', /\bhoma/i], ['testosterone', /\btestosterone\b/i], ['shbg', /\bshbg\b/i], ['tpo', /\btpo\b/i], ['hscrp', /\b(crp|hs-?crp)\b/i],
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Formats the calendar date as written in the ISO string (the patient's local date). */
const fmtDate = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : String(iso);
};
const flagWord = (l) => (l.flag === 'H' ? 'high' : l.flag === 'L' ? 'low' : 'in range');
const range = (l) => (l.low !== null && l.high !== null ? `${l.low}–${l.high}` : l.high !== null ? `<${l.high}` : l.low !== null ? `>${l.low}` : '—');

function findPatient(cohort, message) {
  const text = message.toLowerCase();
  const has = (word) => word.length > 2 && new RegExp(`(^|[^a-z])${word.replace(/[-]/g, '[- ]?')}([^a-z]|$)`).test(text);
  return cohort.patients.find((p) => {
    const [first, ...rest] = p.display_name.toLowerCase().split(' ');
    const last = rest.join(' ');
    return has(first) || (last && (has(last) || has(last.replace(/^al-/, ''))));
  });
}

function findAgentsInMessage(message) {
  const text = message.toLowerCase();
  return agentCatalog.filter((a) => {
    const names = [a.id.replace(/_/g, ' '), a.name.toLowerCase().replace(/\s*\(.*\)/, '')];
    if (a.id === 'st_johns_wort') names.push('st john', 'hypericum');
    if (a.id === 'coc_ee_drsp') names.push('pill', 'contracepti', 'drospirenone', 'ethinyl');
    if (a.id === 'potassium_salt') names.push('salt substitute', 'kcl');
    if (a.id === 'caffeine_preworkout') names.push('pre-workout', 'preworkout');
    if (a.id === 'acetaminophen') names.push('paracetamol', 'tylenol');
    if (a.id === 'ibuprofen') names.push('advil', 'nsaid');
    if (a.id === 'fish_oil') names.push('omega-3', 'omega 3');
    if (a.id === 'leafy_greens') names.push('vitamin k', 'greens', 'spinach');
    if (a.id === 'ferrous_sulfate') names.push('iron tablet', 'iron supplement');
    if (a.id === 'vitamin_d3') names.push('vitamin d');
    if (a.id === 'vitamin_b12') names.push('b12');
    return names.some((n) => n.length > 2 && text.includes(n));
  });
}

function findRoute(patient, message) {
  const text = message.toLowerCase();
  return patient.precision.routes.find((r) => {
    const words = r.name.toLowerCase().replace(/[()]/g, ' ').split(/[^a-z0-9-]+/).filter((w) => w.length > 5 && !['switch', 'within', 'without', 'weekly', 'daily', 'twice', 'review'].includes(w));
    return words.some((w) => text.includes(w));
  });
}

const src = (label, section) => ({ label, section });

// ---------- answer builders (patient) ----------

const build = {
  overview(p) {
    const meds = p.medications.map((m) => `${m.name} ${m.dose}`).join(', ');
    const top = p.precision.routes.slice(0, 3);
    return {
      lines: [
        `**${p.display_name}**, ${p.age}${p.sex === 'female' ? 'F' : 'M'}, ${p.city} — ${p.occupation}.`,
        p.headline,
        `• Active problems: ${p.conditions.filter((c) => c.status !== 'resolved').map((c) => c.name).join('; ')}.`,
        `• Medicines: ${meds}. Supplements: ${p.supplements.map((s) => s.name).join(', ') || 'none'}.`,
        `• Key results: ${p.labs.filter((l) => l.flag !== 'normal').slice(0, 4).map((l) => `${l.name} ${l.value} ${l.unit}`).join(', ')}.`,
        `• Risk ${p.risk.level} (${p.risk.score}/100): ${p.risk.drivers.join('; ')}.`,
        `• Top precision routes: ${top.map((r) => `#${r.rank} ${r.name} (${r.score})`).join('; ')}.`,
      ],
      sources: [src('Problem list', 'overview'), src('Medications', 'medications'), src('Blood work', 'labs'), src('Precision engine', 'precision')],
    };
  },
  meds(p) {
    return {
      lines: [
        `${p.given_name} takes ${p.medications.length} prescribed or OTC medicines and ${p.supplements.length} supplements:`,
        ...p.medications.map((m) => `• ${m.name} ${m.dose}, ${m.frequency.toLowerCase()} — ${m.indication}${m.adherence_pct ? ` (adherence ${m.adherence_pct}%)` : ''}.`),
        ...p.supplements.map((s) => `• ${s.name} ${s.dose}, ${s.frequency.toLowerCase()} — ${s.reason} (patient-reported).`),
      ],
      sources: [src('Medications & supplements', 'medications')],
    };
  },
  interactions(p, message) {
    const mentioned = findAgentsInMessage(message);
    const current = new Set(patientAgentIds(p));
    const candidates = mentioned.filter((a) => !current.has(a.id)).map((a) => a.id);
    const result = checkInteractions(p, { add: candidates });
    const relevant = candidates.length
      ? result.pairs.filter((x) => x.involves_candidate)
      : mentioned.length
        ? result.pairs.filter((x) => mentioned.some((m) => m.id === x.a.id || m.id === x.b.id))
        : result.pairs;
    const alerts = result.alerts.filter((a) => !mentioned.length || mentioned.some((m) => m.id === a.agent));
    const lines = [];
    if (candidates.length) lines.push(`Checking **${candidates.map((id) => agents[id].name).join(', ')}** against ${p.given_name}'s current list:`);
    else lines.push(`${result.counts.major} major, ${result.counts.moderate} moderate and ${result.counts.minor} minor interactions in ${p.given_name}'s current list.`);
    if (!relevant.length && !alerts.length) lines.push('• No interactions found in the MEDX rule set for that combination.');
    for (const x of relevant.slice(0, 6)) lines.push(`• **${x.severity.toUpperCase()}** — ${x.a.name} + ${x.b.name}: ${x.effect} ${x.management}`);
    for (const a of alerts.slice(0, 3)) lines.push(`• **Patient-specific (${a.severity})** — ${a.agent_name}: ${a.title}. ${a.detail}`);
    const refs = [...relevant.slice(0, 6).flatMap((x) => x.references), ...alerts.slice(0, 3).flatMap((a) => a.references)];
    return { lines, sources: [src('Interaction checker', 'interactions'), ...dedupeRefs(refs).slice(0, 4).map((r) => src(`${r.authors.split(',')[0]} ${r.year}`, 'references'))], data: { interactions: result } };
  },
  labs(p, message) {
    const asked = LAB_ALIASES.filter(([, re]) => re.test(message)).map(([code]) => code);
    const rows = asked.length ? p.labs.filter((l) => asked.includes(l.code)) : p.labs.filter((l) => l.flag !== 'normal');
    if (!rows.length) return { lines: [asked.length ? `No ${asked.join(', ')} result on file for ${p.given_name}.` : 'All recent results are in range.'], sources: [src('Blood work', 'labs')] };
    return {
      lines: [
        asked.length ? `Results for ${p.given_name}:` : `Out-of-range results for ${p.given_name} (drawn ${fmtDate(rows[0].drawn_at)}):`,
        ...rows.map((l) => {
          const hist = l.history.length > 1 ? ` Trend: ${l.history.map((h) => h.value).join(' → ')}.` : '';
          return `• ${l.name} **${l.value} ${l.unit}** (${flagWord(l)}, ref ${range(l)}).${hist}${l.note ? ` ${l.note}.` : ''}`;
        }),
      ],
      sources: [src('Blood work', 'labs')],
    };
  },
  genomics(p) {
    const g = p.genomics;
    return {
      lines: [`${g.test}, reported ${fmtDate(g.reported_at)}:`, ...g.variants.map((v) => `• **${v.gene} ${v.genotype}** — ${v.phenotype}. ${v.implication}${v.actionability === 'actionable' ? ` (actionable${v.guideline ? `, ${v.guideline}` : ''})` : ''}`)],
      sources: [src('DNA (pharmacogenomics)', 'genomics')],
    };
  },
  plan(p) {
    const recs = p.precision.routes.filter((r) => r.status === 'recommended' || r.status === 'consider');
    const holds = p.precision.routes.filter((r) => r.status === 'hold' || r.status === 'avoid');
    return {
      lines: [
        `**${p.precision.headline}.** ${p.precision.summary}`,
        ...recs.slice(0, 5).map((r) => `• #${r.rank} ${r.name} — ${r.status}, score ${r.score}, evidence ${r.evidence_level}. ${r.summary}`),
        ...(holds.length ? [`Hold or avoid: ${holds.map((r) => `${r.name} (${r.status})`).join('; ')}.`] : []),
        `Next best test: ${p.precision.next_best_test.name} — ${p.precision.next_best_test.rationale}`,
      ],
      sources: [src('Precision engine', 'precision'), src('Synthesis picture', 'synthesis')],
    };
  },
  why(p, message) {
    const r = findRoute(p, message) ?? p.precision.routes[0];
    const refs = resolveReferences(r.refs);
    return {
      lines: [
        `**#${r.rank} ${r.name}** — score ${r.score}/100, evidence level ${r.evidence_level}, ${r.status}.`,
        r.description,
        'Why it applies to this patient:',
        ...r.why_patient.map((w) => `• ${w.finding}`),
        `Strongest dimensions: ${[...r.dimensions].sort((a, b) => b.score * b.weight - a.score * a.weight).slice(0, 2).map((d) => `${d.dimension} ${d.score} — ${d.note}`).join(' ')}`,
        `Key literature: ${refs.slice(0, 3).map((x) => `${x.authors.split(',')[0]} (${x.journal} ${x.year})`).join('; ')}.`,
      ],
      sources: [src('Precision engine', 'precision'), ...refs.slice(0, 3).map((x) => src(`${x.authors.split(',')[0]} ${x.year}`, 'references'))],
      data: { route_id: r.id },
    };
  },
  sleep(p) {
    const s = p.sleep;
    return {
      lines: [`Sleep (${p.data_sources.find((d) => d.id === 'sleep')?.source ?? 'wearable'}): average **${s.avg_hours} h**, efficiency ${s.efficiency_pct}%, latency ${s.latency_min} min, quality ${s.quality_avg}/5.`, `• Pattern: bedtime ${s.bedtime}, wake ${s.wake}. ${s.notes}.`, `• Screening: ${s.screening.tool} ${s.screening.score} — ${s.screening.interpretation}.`, `• Last 3 nights: ${s.series.slice(-3).map((n) => `${n.hours} h`).join(', ')}.`],
      sources: [src('Sleep', 'reported')],
    };
  },
  fitness(p) {
    const f = p.fitness;
    return {
      lines: [`Activity: **${f.steps_avg.toLocaleString('en-US')} steps/day**, ${f.active_minutes_week} active min/week, resting HR ${f.resting_hr}, VO₂max ≈${f.vo2max_est}${f.hrv_ms ? `, HRV ${f.hrv_ms} ms` : ''}.`, `• ${f.notes}.`, `• Last 3 days: ${f.series.slice(-3).map((d) => `${d.steps.toLocaleString('en-US')} steps`).join(', ')}.`],
      sources: [src('Fitness & activity', 'reported')],
    };
  },
  nutrition(p) {
    const n = p.nutrition;
    return {
      lines: [`Nutrition (14-day food log): ${n.pattern}.`, `• ≈${n.kcal_avg.toLocaleString('en-US')} kcal/day — carbs ${n.carbs_pct}%, protein ${n.protein_pct}%, fat ${n.fat_pct}%. Sodium ≈${n.sodium_mg.toLocaleString('en-US')} mg, fibre ${n.fiber_g} g, added sugar ${n.added_sugar_g} g, caffeine ≈${n.caffeine_mg} mg, alcohol ${n.alcohol_units_week} units/week.`, `• Concerns: ${n.concerns.join('; ')}.`, `• Strengths: ${n.highlights.join('; ')}.`],
      sources: [src('Nutrition profile', 'reported')],
    };
  },
  wellness(p) {
    const w = p.wellness;
    const symptoms = p.reported.filter((e) => e.category === 'symptom').slice(-4);
    return {
      lines: [`Wellbeing check-ins: mood ${w.mood_avg}/5, stress ${w.stress_avg}/5, energy ${w.energy_avg}/5.`, `• Screening: ${w.screening.map((s) => `${s.tool} ${s.score} (${s.interpretation})`).join('; ')}.`, ...(symptoms.length ? [`• Recent symptoms: ${symptoms.map((s) => `${s.title} (${fmtDate(s.at)})`).join('; ')}.`] : [])],
      sources: [src('Wellness & symptoms', 'reported')],
    };
  },
  work(p) {
    const w = p.work;
    return { lines: [`Work: ${w.role}. ${w.schedule}; ${w.hours_week} h/week, ${w.sedentary_hours_day} h sedentary/day, stress ${w.stress}/10.`, `• Exposures: ${w.exposures}. Travel: ${w.travel}.`], sources: [src('Work & occupational', 'reported')] };
  },
  lifestyle(p) {
    const l = p.lifestyle;
    return { lines: [`Lifestyle: smoking — ${l.smoking}; alcohol — ${l.alcohol}; caffeine — ${l.caffeine}; screen time ≈${l.screen_time_h} h/day.`, `• Stressors: ${l.stressors.join(', ')}. Social: ${l.social}.`], sources: [src('Lifestyle profile', 'reported')] };
  },
  reported(p) {
    const recent = [...p.reported].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 6);
    const counts = p.reported.reduce((m, e) => ({ ...m, [e.category]: (m[e.category] ?? 0) + 1 }), {});
    return {
      lines: [`${p.reported.length} patient-reported entries in the last 14 days: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')}.`, 'Most recent:', ...recent.map((e) => `• ${fmtDate(e.at)} · ${e.category}: ${e.title} — ${e.detail} (${e.source})`)],
      sources: [src('User-reported data', 'reported')],
    };
  },
  allergies(p) {
    return { lines: [p.allergies.length ? `Allergies: ${p.allergies.map((a) => `${a.substance} (${a.reaction}, ${a.severity})`).join('; ')}.` : 'No known drug allergies.'], sources: [src('Allergies', 'overview')] };
  },
  conditions(p) {
    return { lines: ['Problem list:', ...p.conditions.map((c) => `• ${c.name} (${c.code}) — ${c.status}, since ${c.since}.`)], sources: [src('Problem list', 'overview')] };
  },
  appointments(p) {
    return { lines: ['Appointments:', ...p.appointments.map((a) => `• ${fmtDate(a.start)} ${a.start.slice(11, 16)} — ${a.reason} (${a.channel}, ${a.status}).`)], sources: [src('Appointments', 'overview')] };
  },
  risk(p) {
    const check = checkInteractions(p);
    return {
      lines: [`Risk ${p.risk.level} (${p.risk.score}/100). Drivers: ${p.risk.drivers.join('; ')}.`, ...p.worklist.flags.map((f) => `• ${f.severity === 'critical' ? '**Critical**' : f.severity === 'warning' ? 'Warning' : 'Note'}: ${f.label}.`), `• Interactions: ${check.counts.major} major, ${check.counts.moderate} moderate in the current list.`, `• Act first: ${p.precision.routes[0].name}.`],
      sources: [src('Worklist flags', 'overview'), src('Interaction checker', 'interactions'), src('Precision engine', 'precision')],
    };
  },
  synthesis(p) {
    const cov = Math.round(p.data_sources.reduce((s, d) => s + d.completeness, 0) / p.data_sources.length);
    return { lines: [`${p.data_sources.length} data sources, average completeness ${cov}%:`, ...p.data_sources.map((d) => `• ${d.label} — ${d.source}, updated ${fmtDate(d.updated)}, ${d.completeness}% complete. ${d.signals.slice(0, 2).join('; ')}.`)], sources: [src('Synthesis picture', 'synthesis')] };
  },
};

function dedupeRefs(refs) {
  const seen = new Set();
  return refs.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}

// ---------- cohort-level answers ----------

function cohortAnswer(cohort, intents) {
  const rows = [...cohort.patients].sort((a, b) => a.worklist.time.localeCompare(b.worklist.time));
  if (intents.includes('risk')) {
    const ranked = [...cohort.patients].sort((a, b) => b.risk.score - a.risk.score);
    return {
      lines: ['Who needs attention first, by risk score:', ...ranked.map((p) => `• **${p.display_name}** (${p.risk.score}) — ${p.worklist.flags[0]?.label ?? p.risk.drivers[0]}. First action: ${p.precision.routes[0].name}.`)],
      sources: [src('Worklist', 'cohort'), src('Precision engine', 'precision')],
      suggestions: ranked.slice(0, 2).map((p) => `Summarise ${p.given_name}`),
    };
  }
  return {
    lines: [`Today's list for Dr. Mansour — ${rows.length} patients:`, ...rows.map((p) => `• ${p.worklist.time} **${p.display_name}** (${p.age}${p.sex === 'female' ? 'F' : 'M'}) — ${p.worklist.reason} [${p.worklist.channel}]. ${p.worklist.flags.find((f) => f.severity === 'critical')?.label ?? ''}`.trim())],
    sources: [src('Worklist', 'cohort')],
    suggestions: ['Who needs attention first?', ...rows.slice(0, 2).map((p) => `Summarise ${p.given_name}`)],
  };
}

const HELP = {
  lines: [
    'I retrieve and organise what is in the MEDX record. Try:',
    '• “Summarise Robert” or “What are Eleni’s labs?”',
    '• “Can Tariq take ibuprofen?” — runs the interaction checker',
    '• “What is the treatment plan?” or “Why is apixaban ranked first?”',
    '• “How has she been sleeping?” or “Show the user-reported data”',
    '• “Who needs attention first today?”',
  ],
  sources: [],
};

/** Suggested prompts for a patient (or the cohort). */
export function suggestionsFor(patient) {
  if (!patient) return ['Who needs attention first today?', 'Show today’s schedule', 'Summarise Robert Hale', 'Can Eleni take St John’s wort?'];
  const top = patient.precision.routes[0];
  const candidate = { 'p-tariq': 'ibuprofen', 'p-eleni': 'St John’s wort', 'p-robert': 'clarithromycin', 'p-noura': 'berberine' }[patient.id];
  return [`Summarise ${patient.given_name}`, 'What is the treatment plan?', `Why is “${top.name.split(/[(:;]/)[0].trim()}” ranked first?`, `Can ${patient.given_name} take ${candidate}?`, 'Show the user-reported data', 'Key out-of-range labs'];
}

/**
 * Answer a clinician question.
 * @param {{ patients: any[], byId: Map<string, any> }} cohort
 * @param {{ message: string, patient_id?: string|null }} input
 */
export function askCindy(cohort, { message, patient_id = null }) {
  const text = String(message ?? '').slice(0, 1000).trim();
  if (!text) return { text: 'Ask me about a patient, their plan, results or interactions.', sources: [], suggestions: suggestionsFor(null), patient_id, intents: [], disclaimer: DISCLAIMER };
  const named = findPatient(cohort, text);
  const patient = named ?? (patient_id ? cohort.byId.get(patient_id) : null) ?? null;
  let intents = INTENTS.filter(([, re]) => re.test(text)).map(([id]) => id);
  if (LAB_ALIASES.some(([, re]) => re.test(text)) && !intents.includes('labs')) intents.push('labs');
  if (findAgentsInMessage(text).length && /\b(take|add|start|with|safe|use|try)\b/i.test(text) && !intents.includes('interactions')) intents.push('interactions');

  if (intents.includes('help')) return { ...joinAnswer(HELP), suggestions: suggestionsFor(patient), patient_id: patient?.id ?? null, intents, disclaimer: DISCLAIMER };

  if (!patient) {
    const answer = cohortAnswer(cohort, intents);
    return { ...joinAnswer(answer), suggestions: answer.suggestions, patient_id: null, intents: intents.length ? intents : ['cohort'], disclaimer: DISCLAIMER };
  }

  // Order of precedence; at most three sections per answer.
  const order = ['risk', 'interactions', 'why', 'plan', 'labs', 'genomics', 'meds', 'sleep', 'fitness', 'nutrition', 'wellness', 'work', 'lifestyle', 'reported', 'synthesis', 'allergies', 'conditions', 'appointments', 'overview'];
  let chosen = order.filter((id) => intents.includes(id) && build[id]);
  if (chosen.includes('why') && chosen.includes('plan')) chosen = chosen.filter((c) => c !== 'plan');
  if (!chosen.length) chosen = ['overview'];
  chosen = chosen.slice(0, 3);
  const parts = chosen.map((id) => build[id](patient, text));
  const merged = {
    lines: parts.flatMap((p, i) => (i ? ['', ...p.lines] : p.lines)),
    sources: parts.flatMap((p) => p.sources).filter((s, i, all) => all.findIndex((x) => x.label === s.label) === i),
    data: Object.assign({}, ...parts.map((p) => p.data ?? {})),
  };
  return { ...joinAnswer(merged), suggestions: suggestionsFor(patient).filter((s) => !s.toLowerCase().startsWith(text.toLowerCase().slice(0, 12))).slice(0, 4), patient_id: patient.id, patient_name: patient.display_name, intents: chosen, disclaimer: DISCLAIMER };
}

function joinAnswer({ lines, sources, data }) {
  return { text: lines.join('\n'), sources, ...(data && Object.keys(data).length ? { data } : {}) };
}
