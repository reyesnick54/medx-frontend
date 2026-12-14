// Synthetic persona for shell fallback when the patient session is unavailable.
export const demoPatient = {
  firstName: { en: 'Sara', ar: 'سارة' },
  fullName: { en: 'Sara Al-Mutairi', ar: 'سارة المطيري' },
  initials: { en: 'SA', ar: 'س م' },
  role: { en: 'Synthetic demo patient', ar: 'مريضة تجريبية' },
};

/** Queue position placeholders until scheduling exposes live queue data to patients. */
export const demoVisit = {
  visitId: 'V-1214-0930',
  queue: { number: 'E07', position: 3, of: 9 },
};

export const demoSpecialties = [
  { id: 'general', icon: 'plus' as const, label: { en: 'General', ar: 'عام' } },
  { id: 'diabetes', icon: 'drop' as const, label: { en: 'Diabetes', ar: 'السكري' } },
  { id: 'cardio', icon: 'heart' as const, label: { en: 'Cardiology', ar: 'القلب' } },
  { id: 'eye', icon: 'eye' as const, label: { en: 'Eye care', ar: 'العيون' } },
  { id: 'mental', icon: 'brain' as const, label: { en: 'Mental health', ar: 'الصحة النفسية' } },
  { id: 'labs', icon: 'flask' as const, label: { en: 'Lab tests', ar: 'تحاليل' } },
];