import { unwrap, useApp } from '@medx/app-kit';
import joinTokenFixture from './__fixtures__/join-token.json';
import { parseJoinTokenMx54, type TelehealthJoinToken } from './guards';

/** When false, POST join-token uses the live API and parseJoinTokenMx54 normalizes MX-54 fields. */
const USE_MX54_JOIN_TOKEN_FIXTURE = true; // TODO(MX-54): set to false when OpenAPI documents provider/media_url/participant_identity.

/**
 * POST /api/medx/workflow/telehealth/visits/{visit_id}/join-token
 * Demo: fixture until MX-54 lands in the committed OpenAPI snapshot.
 */
export async function fetchJoinToken(api: ReturnType<typeof useApp>['api'], visitId: string): Promise<TelehealthJoinToken> {
  if (USE_MX54_JOIN_TOKEN_FIXTURE) {
    return parseJoinTokenMx54({ ...joinTokenFixture, room_name: joinTokenFixture.room_name.replace('visit-synth-th-001', visitId) });
  }
  const raw = await unwrap(
    api.POST('/api/medx/workflow/telehealth/visits/{visit_id}/join-token', {
      params: { path: { visit_id: visitId } },
      body: { ttl_seconds: 600, participant_identity: 'session' },
    }),
  );
  return parseJoinTokenMx54(raw);
}

export function joinTokenUsesDemoContract(): boolean {
  return USE_MX54_JOIN_TOKEN_FIXTURE;
}