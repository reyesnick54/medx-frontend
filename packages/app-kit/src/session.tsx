import { useQuery } from '@tanstack/react-query';
import { ApiError, unwrap } from './data';
import { useApp } from './index';

export type RegulatoryClass = 'non_device_cds' | 'general_wellness' | 'administrative' | 'research_only' | 'device_candidate';

/** Signed-in user, from GET /api/medical/identity/session (S3M-Core MX-53). */
export interface SessionUser {
  id: string;
  display_name: string;
  roles: string[];
  capabilities: string[];
  tenant?: string;
  locale?: string;
  mfa?: { satisfied: boolean; method?: string | null };
}

export interface SessionInfo {
  user: SessionUser;
  session?: { idle_expires_at?: string; absolute_expires_at?: string };
  break_glass?: unknown[];
}

function isSession(v: unknown): v is SessionInfo {
  if (!v || typeof v !== 'object') return false;
  const u = (v as { user?: unknown }).user;
  return !!u && typeof u === 'object' && typeof (u as SessionUser).id === 'string' && typeof (u as SessionUser).display_name === 'string';
}

/**
 * The signed-in user. In the synthetic demo a missing session (401) or an unreachable API
 * resolves to null and screens fall back to their demo persona; outside the demo a 401 sends
 * the user to sign-in (handled by the API client's onUnauthorized).
 */
export function useSession() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['identity', 'session'],
    staleTime: 60_000,
    retry: false,
    queryFn: async (): Promise<SessionInfo | null> => {
      try {
        const raw = await unwrap(api.GET('/api/medical/identity/session'));
        return isSession(raw) ? raw : null;
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status >= 500)) return null;
        throw e;
      }
    },
  });
}

/** True when the signed-in user has a capability (from the session); false while unknown. */
export function useHasCapability(capability: string): boolean {
  const { data } = useSession();
  return !!data?.user.capabilities.includes(capability);
}

export interface RegulatoryFunction {
  function: string;
  module: string;
  audience: string;
  regulatory_class: string;
  device_candidate_allowed: boolean;
}

/** Regulatory classes from GET /api/medical/regulatory/functions (MX-53), for RegulatoryGate. */
export function useRegulatoryFunctions() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['regulatory', 'functions'],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<RegulatoryFunction[]> => {
      // Response shape: { functions: [...] }
      const raw = (await unwrap(api.GET('/api/medical/regulatory/functions'))) as { functions?: unknown };
      const list = Array.isArray(raw?.functions) ? raw.functions : [];
      return list.filter((f): f is RegulatoryFunction => !!f && typeof f === 'object' && typeof (f as RegulatoryFunction).module === 'string');
    },
  });
}

/**
 * Regulatory class for a module, as RegulatoryGate expects. Unknown modules and failed lookups
 * resolve to 'device_candidate' so a gated feature stays hidden in clinical mode until the server says otherwise.
 */
export function useRegulatoryClass(module: string): RegulatoryClass {
  const { data } = useRegulatoryFunctions();
  const hit = data?.find((f) => f.module === module);
  const c = hit?.regulatory_class;
  if (c === 'non_device_cds' || c === 'general_wellness' || c === 'administrative' || c === 'research_only') return c;
  return 'device_candidate';
}

/** The patient the patient app is acting for: always derived from the server-side session, never the URL. */
export interface CurrentPatient {
  patient_id: string;
  display_name?: string;
  tenant_id?: string;
  language_preference?: string;
  layout_direction?: 'ltr' | 'rtl';
  synthetic: boolean;
}

/**
 * Current patient for the patient app, from GET /api/medx/me (S3M-Core MX-54): the verified patient
 * binding of the signed-in session. 403 (not a patient) surfaces as an error state, never as a guess.
 */
export function useCurrentPatient() {
  const { api } = useApp();
  return useQuery({
    queryKey: ['patient', 'current'],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<CurrentPatient> => {
      const raw = (await unwrap(api.GET('/api/medx/me'))) as Record<string, unknown>;
      // MX-54 nests the patient as {patient: {id, display_name}}; the contract had them top level.
      const nested = raw?.patient && typeof raw.patient === 'object' ? (raw.patient as Record<string, unknown>) : {};
      const patientId = typeof raw?.patient_id === 'string' ? raw.patient_id : typeof nested.id === 'string' ? nested.id : null;
      if (!patientId) throw new ApiError(502, { detail: 'No patient binding in session' });
      const displayName =
        typeof raw.display_name === 'string' ? raw.display_name : typeof nested.display_name === 'string' ? nested.display_name : undefined;
      return {
        patient_id: patientId,
        display_name: displayName,
        tenant_id: typeof raw.tenant_id === 'string' ? raw.tenant_id : undefined,
        language_preference: typeof raw.language_preference === 'string' ? raw.language_preference : undefined,
        layout_direction: raw.layout_direction === 'rtl' ? 'rtl' : raw.layout_direction === 'ltr' ? 'ltr' : undefined,
        synthetic: raw.synthetic !== false,
      };
    },
  });
}
