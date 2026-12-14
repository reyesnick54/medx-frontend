export interface BreakGlassItem {
  grant_id: string;
  tenant_id: string;
  actor_id: string;
  patient_id: string;
  reason: string;
  created_at: string;
  expires_at: string;
  review_status: string;
}

export interface BreakGlassQueue {
  tenant_id: string;
  items: BreakGlassItem[];
}

export function parseBreakGlassQueue(raw: unknown): BreakGlassQueue {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_break_glass_queue');
  const o = raw as Record<string, unknown>;
  if (typeof o.tenant_id !== 'string' || !Array.isArray(o.items)) throw new Error('invalid_break_glass_queue');
  const items = o.items.map(parseBreakGlassItem);
  return { tenant_id: o.tenant_id, items };
}

function parseBreakGlassItem(raw: unknown): BreakGlassItem {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_break_glass_item');
  const o = raw as Record<string, unknown>;
  const fields = ['grant_id', 'tenant_id', 'actor_id', 'patient_id', 'reason', 'created_at', 'expires_at', 'review_status'] as const;
  for (const f of fields) {
    if (typeof o[f] !== 'string') throw new Error('invalid_break_glass_item');
  }
  return {
    grant_id: o.grant_id,
    tenant_id: o.tenant_id,
    actor_id: o.actor_id,
    patient_id: o.patient_id,
    reason: o.reason,
    created_at: o.created_at,
    expires_at: o.expires_at,
    review_status: o.review_status,
  } as BreakGlassItem;
}

export interface GrantRow {
  user_name: string;
  external_id: string;
  active: boolean;
  grant_count: number;
  grant_ids: string[];
}

export interface AccessGrantsReport {
  tenant_id: string;
  active_grants: GrantRow[];
}

export function parseAccessGrants(raw: unknown): AccessGrantsReport {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_access_grants');
  const o = raw as Record<string, unknown>;
  if (typeof o.tenant_id !== 'string' || !Array.isArray(o.active_grants)) throw new Error('invalid_access_grants');
  return {
    tenant_id: o.tenant_id,
    active_grants: o.active_grants.map((row) => {
      if (!row || typeof row !== 'object') throw new Error('invalid_grant_row');
      const r = row as Record<string, unknown>;
      if (
        typeof r.user_name !== 'string' ||
        typeof r.external_id !== 'string' ||
        typeof r.active !== 'boolean' ||
        typeof r.grant_count !== 'number' ||
        !Array.isArray(r.grant_ids)
      ) {
        throw new Error('invalid_grant_row');
      }
      return {
        user_name: r.user_name,
        external_id: r.external_id,
        active: r.active,
        grant_count: r.grant_count,
        grant_ids: r.grant_ids.map(String),
      };
    }),
  };
}

export interface InactiveAccount {
  user_name: string;
  external_id: string;
  tenant_id: string;
  last_active_at: string;
  groups: string[];
}

export function parseInactiveAccounts(raw: unknown): { tenant_id: string; inactive_accounts: InactiveAccount[] } {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_inactive');
  const o = raw as Record<string, unknown>;
  if (typeof o.tenant_id !== 'string' || !Array.isArray(o.inactive_accounts)) throw new Error('invalid_inactive');
  return {
    tenant_id: o.tenant_id,
    inactive_accounts: o.inactive_accounts.map((row) => {
      if (!row || typeof row !== 'object') throw new Error('invalid_inactive_row');
      const r = row as Record<string, unknown>;
      if (
        typeof r.user_name !== 'string' ||
        typeof r.external_id !== 'string' ||
        typeof r.tenant_id !== 'string' ||
        typeof r.last_active_at !== 'string' ||
        !Array.isArray(r.groups)
      ) {
        throw new Error('invalid_inactive_row');
      }
      return {
        user_name: r.user_name,
        external_id: r.external_id,
        tenant_id: r.tenant_id,
        last_active_at: r.last_active_at,
        groups: r.groups.map(String),
      };
    }),
  };
}

export interface ScimUser {
  id: string;
  externalId: string;
  userName: string;
  active: boolean;
  tenantId: string;
  groups: string[];
}

export function parseScimList(raw: unknown): ScimUser[] {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_scim_list');
  const resources = (raw as { Resources?: unknown }).Resources;
  if (!Array.isArray(resources)) throw new Error('invalid_scim_list');
  return resources.map((r) => {
    if (!r || typeof r !== 'object') throw new Error('invalid_scim_user');
    const u = r as Record<string, unknown>;
    if (typeof u.id !== 'string' || typeof u.userName !== 'string' || typeof u.active !== 'boolean') {
      throw new Error('invalid_scim_user');
    }
    return {
      id: u.id,
      externalId: typeof u.externalId === 'string' ? u.externalId : '',
      userName: u.userName,
      active: u.active,
      tenantId: typeof u['urn:medx:tenantId'] === 'string' ? (u['urn:medx:tenantId'] as string) : '',
      groups: Array.isArray(u.groups) ? u.groups.map(String) : [],
    };
  });
}

export interface ConsentGrant {
  grant_id: string;
  category: string;
  purpose: string;
  status: string;
  granted_at: string;
}

export function parseConsentGrants(raw: unknown): { patient_id: string; grants: ConsentGrant[] } {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_consent_grants');
  const o = raw as Record<string, unknown>;
  if (typeof o.patient_id !== 'string' || !Array.isArray(o.grants)) throw new Error('invalid_consent_grants');
  return {
    patient_id: o.patient_id,
    grants: o.grants.map((g) => {
      if (!g || typeof g !== 'object') throw new Error('invalid_consent_grant');
      const r = g as Record<string, unknown>;
      const fields = ['grant_id', 'category', 'purpose', 'status', 'granted_at'] as const;
      for (const f of fields) {
        if (typeof r[f] !== 'string') throw new Error('invalid_consent_grant');
      }
      return {
        grant_id: r.grant_id,
        category: r.category,
        purpose: r.purpose,
        status: r.status,
        granted_at: r.granted_at,
      } as ConsentGrant;
    }),
  };
}

export interface ConsentAccessEntry {
  accessed_at: string;
  actor_id: string;
  category: string;
  purpose: string;
  via_break_glass: boolean;
}

export function parseConsentAccessLog(raw: unknown): { patient_id: string; entries: ConsentAccessEntry[] } {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_consent_access_log');
  const o = raw as Record<string, unknown>;
  if (typeof o.patient_id !== 'string' || !Array.isArray(o.entries)) throw new Error('invalid_consent_access_log');
  return {
    patient_id: o.patient_id,
    entries: o.entries.map((e) => {
      if (!e || typeof e !== 'object') throw new Error('invalid_consent_access_entry');
      const r = e as Record<string, unknown>;
      if (
        typeof r.accessed_at !== 'string' ||
        typeof r.actor_id !== 'string' ||
        typeof r.category !== 'string' ||
        typeof r.purpose !== 'string' ||
        typeof r.via_break_glass !== 'boolean'
      ) {
        throw new Error('invalid_consent_access_entry');
      }
      return {
        accessed_at: r.accessed_at,
        actor_id: r.actor_id,
        category: r.category,
        purpose: r.purpose,
        via_break_glass: r.via_break_glass,
      };
    }),
  };
}

export interface AuditEvent {
  seq: number;
  recorded_at: string;
  domain: string;
  event: string;
  actor_id: string;
  patient_ref: string | null;
  summary: string;
  entry_hash: string;
  prev_hash: string;
}

export interface AuditChain {
  verified: boolean;
  verified_through_seq: number;
  break_at_seq: number | null;
}

export interface AuditEventsPage {
  items: AuditEvent[];
  next_cursor: string | null;
  chain: AuditChain;
}

export function parseAuditEventsPage(raw: unknown): AuditEventsPage {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_audit_page');
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.items)) throw new Error('invalid_audit_page');
  const chain = o.chain;
  if (!chain || typeof chain !== 'object') throw new Error('invalid_audit_chain');
  const c = chain as Record<string, unknown>;
  if (typeof c.verified !== 'boolean' || typeof c.verified_through_seq !== 'number') throw new Error('invalid_audit_chain');
  return {
    items: o.items.map((item) => {
      if (!item || typeof item !== 'object') throw new Error('invalid_audit_event');
      const r = item as Record<string, unknown>;
      if (
        typeof r.seq !== 'number' ||
        typeof r.recorded_at !== 'string' ||
        typeof r.domain !== 'string' ||
        typeof r.event !== 'string' ||
        (r.actor_id !== null && r.actor_id !== undefined && typeof r.actor_id !== 'string') ||
        typeof r.summary !== 'string' ||
        typeof r.entry_hash !== 'string' ||
        typeof r.prev_hash !== 'string'
      ) {
        throw new Error('invalid_audit_event');
      }
      return {
        seq: r.seq,
        recorded_at: r.recorded_at,
        domain: r.domain,
        event: r.event,
        // System events (scheduling, seeding) have no human actor in S3M-Core's audit chain.
        actor_id: typeof r.actor_id === 'string' ? r.actor_id : 'system',
        patient_ref: r.patient_ref === null || typeof r.patient_ref === 'string' ? (r.patient_ref as string | null) : null,
        summary: r.summary,
        entry_hash: r.entry_hash,
        prev_hash: r.prev_hash,
      };
    }),
    next_cursor: o.next_cursor === null || typeof o.next_cursor === 'string' ? (o.next_cursor as string | null) : null,
    chain: {
      verified: c.verified,
      verified_through_seq: c.verified_through_seq,
      break_at_seq: c.break_at_seq === null || typeof c.break_at_seq === 'number' ? (c.break_at_seq as number | null) : null,
    },
  };
}

const ELEVATED_GRANT_COUNT = 8;

export function isElevatedGrant(row: GrantRow): boolean {
  return row.grant_count >= ELEVATED_GRANT_COUNT || row.grant_ids.some((id) => /admin|breakglass|policy/i.test(id));
}