// Synthetic demo data. Never real patients. Replaced by API queries in Wave F1/F2.
export const demoPatient = {
  firstName: { en: 'Sara', ar: 'سارة' },
  fullName: { en: 'Sara Al-Mutairi', ar: 'سارة المطيري' },
  initials: { en: 'SA', ar: 'س م' },
  role: { en: 'Synthetic demo patient', ar: 'مريضة تجريبية' },
};

export const demoVisit = {
  clinician: { en: 'Dr. Layla Haddad', ar: 'د. ليلى حداد' },
  initials: { en: 'LH', ar: 'ل ح' },
  specialty: { en: 'Endocrinology · video visit', ar: 'الغدد الصماء · زيارة بالفيديو' },
  startsAt: new Date('2026-12-14T09:30:00+03:00'),
  visitId: 'V-1214-0930',
  queue: { number: 'E07', position: 3, of: 9 },
};

type L = { en: string; ar: string };
export interface TodayItem {
  id: string;
  title: L;
  detail: L;
  done: boolean;
  when: L;
}

export const demoToday: TodayItem[] = [
  { id: 'met-am', title: { en: 'Metformin 500 mg', ar: 'ميتفورمين ٥٠٠ ملغ' }, detail: { en: 'With breakfast', ar: 'مع الإفطار' }, done: true, when: { en: 'Taken 08:04', ar: 'أُخذ ٨:٠٤' } },
  { id: 'bp', title: { en: 'Blood pressure', ar: 'ضغط الدم' }, detail: { en: '128/82 mmHg · home cuff', ar: '128/82 mmHg · جهاز منزلي' }, done: true, when: { en: 'Logged', ar: 'سُجّل' } },
  { id: 'lis-pm', title: { en: 'Lisinopril 10 mg', ar: 'ليسينوبريل ١٠ ملغ' }, detail: { en: 'Evening', ar: 'مساءً' }, done: false, when: { en: '20:00', ar: '٨:٠٠ م' } },
  { id: 'walk', title: { en: '30-minute walk', ar: 'مشي ٣٠ دقيقة' }, detail: { en: 'From your care plan', ar: 'من خطة رعايتك' }, done: false, when: { en: 'Any time', ar: 'أي وقت' } },
];

export const demoHistory = [
  { id: 'a1c', tone: 'warning' as const, category: { en: 'Lab result', ar: 'نتيجة مختبر' }, title: { en: 'HbA1c 7.8%', ar: 'السكر التراكمي HbA1c 7.8%' }, flag: { en: 'Above your target', ar: 'أعلى من هدفك' }, date: new Date('2026-12-12') },
  { id: 'met', tone: undefined, category: { en: 'Medication', ar: 'دواء' }, title: { en: 'Metformin 500 mg twice daily', ar: 'ميتفورمين ٥٠٠ ملغ مرتين يومياً' }, date: new Date('2026-12-05') },
  { id: 'cbc', tone: 'normal' as const, category: { en: 'Lab result', ar: 'نتيجة مختبر' }, title: { en: 'Full blood count normal', ar: 'تعداد الدم الكامل طبيعي' }, date: new Date('2026-11-28') },
  { id: 'visit', tone: 'info' as const, category: { en: 'Visit', ar: 'زيارة' }, title: { en: 'Dr. Haddad · follow-up', ar: 'د. حداد · متابعة' }, date: new Date('2026-11-21') },
];

export const demoEducation = {
  title: { en: 'Why your HbA1c matters, and three things that help', ar: 'لماذا يهمّ السكر التراكمي، وثلاثة أمور تساعدك' },
  approvedBy: { en: 'Approved for you by Dr. Layla Haddad on 12 Dec. Written in plain language from current diabetes guidance.', ar: 'اعتمدته لك د. ليلى حداد في ١٢ ديسمبر. مكتوب بلغة واضحة وفق إرشادات السكري الحالية.' },
  source: { id: 'ada-2026', tier: 1 as const, title: 'ADA Standards of Care 2026' },
};

export const demoReadings = [
  { id: 'bp', label: { en: 'Blood pressure', ar: 'ضغط الدم' }, value: '128/82' },
  { id: 'glu', label: { en: 'Fasting glucose', ar: 'سكر الصيام' }, value: '142 mg/dL' },
  { id: 'wt', label: { en: 'Weight', ar: 'الوزن' }, value: '78.4 kg' },
];

export const demoSpecialties = [
  { id: 'general', icon: 'plus' as const, label: { en: 'General', ar: 'عام' } },
  { id: 'diabetes', icon: 'drop' as const, label: { en: 'Diabetes', ar: 'السكري' } },
  { id: 'cardio', icon: 'heart' as const, label: { en: 'Cardiology', ar: 'القلب' } },
  { id: 'eye', icon: 'eye' as const, label: { en: 'Eye care', ar: 'العيون' } },
  { id: 'mental', icon: 'brain' as const, label: { en: 'Mental health', ar: 'الصحة النفسية' } },
  { id: 'labs', icon: 'flask' as const, label: { en: 'Lab tests', ar: 'تحاليل' } },
];
