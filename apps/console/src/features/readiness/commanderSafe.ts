const FORBIDDEN_KEYS = new Set([
  'conditions',
  'diagnosis_codes',
  'condition_id',
  'code_system',
  'display',
]);

const FORBIDDEN_TOKENS = ['icd-', 'diagnosis'];

/** Returns leaked field names/tokens that must not appear in commander-facing payloads. */
export function commanderPayloadLeaks(payload: unknown, path = ''): string[] {
  const leaks: string[] = [];
  if (payload === null || payload === undefined) return leaks;
  if (typeof payload === 'string') {
    const lower = payload.toLowerCase();
    for (const token of FORBIDDEN_TOKENS) {
      if (lower.includes(token)) leaks.push(`${path}:${token}`);
    }
    return leaks;
  }
  if (Array.isArray(payload)) {
    payload.forEach((item, i) => leaks.push(...commanderPayloadLeaks(item, `${path}[${i}]`)));
    return leaks;
  }
  if (typeof payload === 'object') {
    for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
      const full = path ? `${path}.${key}` : key;
      if (FORBIDDEN_KEYS.has(key)) leaks.push(full);
      leaks.push(...commanderPayloadLeaks(value, full));
    }
  }
  return leaks;
}

export function isCommanderSafePayload(payload: unknown): boolean {
  return commanderPayloadLeaks(payload).length === 0;
}