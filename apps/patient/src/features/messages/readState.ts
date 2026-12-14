const KEY = 'medx.patient.messages.read';

function load(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function save(ids: Set<string>) {
  localStorage.setItem(KEY, JSON.stringify([...ids]));
}

export function isMessageRead(messageId: string): boolean {
  return load().has(messageId);
}

export function markMessageRead(messageId: string): void {
  const ids = load();
  ids.add(messageId);
  save(ids);
}