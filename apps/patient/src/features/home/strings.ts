import { registerStrings } from '@medx/i18n';

export const NS = 'patient-home';

export const strings = {
  en: {
    readingBp: 'Blood pressure',
    readingGlucose: 'Fasting glucose',
    readingWeight: 'Weight',
    educationApproved: 'Approved for you by {name} on {date}.',
    loadingNext: 'next visit',
    loadingToday: 'today',
    loadingHistory: 'results and history',
    loadingEducation: 'education',
    loadingReadings: 'readings',
    noNextVisit: 'No upcoming visits. You can book one from Visits.',
    resultValue: '{value} {unit}',
    askCareTeam: 'Ask your care team',
    historyResult: 'Lab result',
    historyVisit: 'Visit summary',
    flagHigh: 'Above your target',
    flagLow: 'Below your target',
    joinOpens: 'Join opens about 10 minutes before start',
    visitId: 'Visit ID',
  },
  ar: {
    readingBp: 'ضغط الدم',
    readingGlucose: 'سكر الصيام',
    readingWeight: 'الوزن',
    educationApproved: 'اعتمدته لك {name} في {date}.',
    loadingNext: 'الزيارة القادمة',
    loadingToday: 'اليوم',
    loadingHistory: 'النتائج والسجل',
    loadingEducation: 'التثقيف',
    loadingReadings: 'القراءات',
    noNextVisit: 'لا زيارات قادمة. يمكنك الحجز من الزيارات.',
    resultValue: '{value} {unit}',
    askCareTeam: 'اسأل فريق رعايتك',
    historyResult: 'نتيجة مختبر',
    historyVisit: 'ملخص زيارة',
    flagHigh: 'أعلى من هدفك',
    flagLow: 'أقل من هدفك',
    joinOpens: 'يفتح الانضمام قبل حوالي عشر دقائق',
    visitId: 'رقم الزيارة',
  },
};

registerStrings(NS, strings);