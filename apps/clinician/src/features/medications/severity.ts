import type { Tone } from '@medx/ui';

export type InteractionSeverity = 'info' | 'caution' | 'major' | 'contraindicated' | string;

export function normalizeSeverity(value: string): InteractionSeverity {
  const v = value.trim().toLowerCase();
  if (v === 'info' || v === 'caution' || v === 'major' || v === 'contraindicated') return v;
  return value;
}

export function severityTone(severity: InteractionSeverity): Tone {
  switch (severity) {
    case 'contraindicated':
      return 'critical';
    case 'major':
      return 'warning';
    case 'caution':
      return 'warning';
    case 'info':
    default:
      return 'neutral';
  }
}

export function severityLabelKey(severity: InteractionSeverity): 'severityInfo' | 'severityCaution' | 'severityMajor' | 'severityContraindicated' | 'unknown' {
  switch (severity) {
    case 'info':
      return 'severityInfo';
    case 'caution':
      return 'severityCaution';
    case 'major':
      return 'severityMajor';
    case 'contraindicated':
      return 'severityContraindicated';
    default:
      return 'unknown';
  }
}

export function severityShowsAlert(severity: InteractionSeverity): boolean {
  return severity === 'major' || severity === 'contraindicated';
}