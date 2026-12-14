import { unwrap, useApp } from '@medx/app-kit';
import { parseJoinTokenMx54, type TelehealthJoinToken } from './guards';

/**
 * POST /api/medx/workflow/telehealth/visits/{visit_id}/join-token (S3M-Core MX-54).
 * The server takes the participant's identity from the session and checks they belong to the visit;
 * it returns provider and media_url (null media_url → VideoRoom runs in its labelled simulated mode).
 */
export async function fetchJoinToken(api: ReturnType<typeof useApp>['api'], visitId: string): Promise<TelehealthJoinToken> {
  const raw = await unwrap(
    api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/join-token', {
      params: { path: { visit_id: visitId } },
      body: { ttl_seconds: 600 },
    }),
  );
  return parseJoinTokenMx54(raw);
}

/** Live since MX-54. */
export function joinTokenUsesDemoContract(): boolean {
  return false;
}
