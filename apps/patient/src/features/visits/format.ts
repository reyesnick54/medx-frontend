import { formatDate } from '@medx/i18n';
import type { AppointmentChannel, AppointmentStatus, MeAppointment } from './guards';

export function formatAppointmentWhen(iso: string, locale: string): string {
  const d = new Date(iso);
  return formatDate(d, locale === 'ar' ? 'ar' : 'en', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function statusKey(status: AppointmentStatus): string {
  switch (status) {
    case 'booked':
      return 'statusBooked';
    case 'checked_in':
      return 'statusCheckedIn';
    case 'completed':
      return 'statusCompleted';
    case 'cancelled':
      return 'statusCancelled';
    case 'no_show':
      return 'statusNoShow';
  }
}

export function channelKey(channel: AppointmentChannel): string {
  return channel === 'telehealth' ? 'channelTelehealth' : 'channelClinic';
}

export function modalityIsTelehealth(appt: MeAppointment): boolean {
  return appt.channel === 'telehealth';
}