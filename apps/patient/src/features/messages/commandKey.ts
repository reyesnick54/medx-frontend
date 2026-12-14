const ledger = new Map<string, string>();

/** Fresh UUID for idempotent submits (reused per scope on mutation retry). */
export function newCommandKey(): string {
  return globalThis.crypto?.randomUUID?.() ?? `cmd-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function commandKeyForScope(scope: string): string {
  let key = ledger.get(scope);
  if (!key) {
    key = newCommandKey();
    ledger.set(scope, key);
  }
  return key;
}

export function clearCommandKeyScope(scope: string): void {
  ledger.delete(scope);
}