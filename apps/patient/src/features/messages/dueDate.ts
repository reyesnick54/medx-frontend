/** Plain-language due date for patients ("due tomorrow", etc.). */
export function formatDueDateWords(dueAtIso: string, locale: 'en' | 'ar', now = new Date()): string {
  const due = new Date(dueAtIso);
  if (Number.isNaN(due.getTime())) return dueAtIso;

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfDay(due).getTime() - startOfDay(now).getTime()) / 86_400_000);

  if (locale === 'ar') {
    if (diffDays < 0) return diffDays === -1 ? 'كان مستحقاً أمس' : `كان مستحقاً قبل ${Math.abs(diffDays)} أيام`;
    if (diffDays === 0) return 'مستحق اليوم';
    if (diffDays === 1) return 'مستحق غداً';
    if (diffDays <= 7) return `مستحق خلال ${diffDays} أيام`;
    return new Intl.DateTimeFormat('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' }).format(due);
  }

  if (diffDays < 0) return diffDays === -1 ? 'Was due yesterday' : `Was due ${Math.abs(diffDays)} days ago`;
  if (diffDays === 0) return 'Due today';
  if (diffDays === 1) return 'Due tomorrow';
  if (diffDays <= 7) return `Due in ${diffDays} days`;
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(due);
}