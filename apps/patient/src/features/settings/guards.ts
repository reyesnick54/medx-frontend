export interface ConsentGrantRow {
  grant_id: string;
  grantee: { type: string; ref: string };
  categories: string[];
  purposes: string[];
  valid_from: string;
  valid_to: string | null;
  status: string;
  revoked_at: string | null;
}

export interface AccessLogEntry {
  entry_id: string;
  accessor_actor_id: string;
  category: string;
  purpose: string;
  occurred_at: string;
  reason: string;
  break_glass: boolean;
}

export interface ConsentGrantsResponse {
  grants: ConsentGrantRow[];
}

export interface AccessLogResponse {
  entries: AccessLogEntry[];
}

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object';
}

export function parseConsentGrants(raw: unknown): ConsentGrantsResponse {
  if (!isObj(raw)) throw new Error('Invalid grants');
  const grants = Array.isArray(raw.grants)
    ? raw.grants
        .map((g) => {
          if (!isObj(g) || typeof g.grant_id !== 'string') return null;
          const grantee = isObj(g.grantee) ? g.grantee : {};
          return {
            grant_id: g.grant_id,
            grantee: { type: String(grantee.type ?? ''), ref: String(grantee.ref ?? '') },
            categories: Array.isArray(g.categories) ? g.categories.map(String) : [],
            purposes: Array.isArray(g.purposes) ? g.purposes.map(String) : [],
            valid_from: String(g.valid_from ?? ''),
            valid_to: typeof g.valid_to === 'string' ? g.valid_to : null,
            status: String(g.status ?? ''),
            revoked_at: typeof g.revoked_at === 'string' ? g.revoked_at : null,
          };
        })
        .filter((x): x is ConsentGrantRow => x !== null)
    : [];
  return { grants };
}

export function parseAccessLog(raw: unknown): AccessLogResponse {
  if (!isObj(raw)) throw new Error('Invalid access log');
  const entries = Array.isArray(raw.entries)
    ? raw.entries
        .map((e) => {
          if (!isObj(e) || typeof e.entry_id !== 'string') return null;
          const reason = String(e.reason ?? '');
          return {
            entry_id: e.entry_id,
            accessor_actor_id: String(e.accessor_actor_id ?? ''),
            category: String(e.category ?? ''),
            purpose: String(e.purpose ?? ''),
            occurred_at: String(e.occurred_at ?? ''),
            reason,
            break_glass: /break.?glass/i.test(reason) || reason === 'break_glass_access',
          };
        })
        .filter((x): x is AccessLogEntry => x !== null)
    : [];
  return { entries };
}

export function parseConsentUiStrings(raw: unknown): Record<string, string> {
  if (!isObj(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
}