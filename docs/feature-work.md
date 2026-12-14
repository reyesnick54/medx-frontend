# Building a feature (rules for every build agent)

All three apps are split into feature folders so several agents can build in parallel without conflicts.
Each app has `src/features/registry.ts` (do not edit), `src/features/types.ts` (do not edit) and one folder per feature.

## Ownership

| Folder | Owner | Routes / slots |
|---|---|---|
| `apps/clinician/src/features/worklist/` | Worklist agent | `/`, `/approvals`, rail for the worklist |
| `apps/clinician/src/features/chart/` | Chart agent | `/patients`, `/patients/:patientId` (owns the chart page and its Summary tab) |
| `apps/clinician/src/features/precision/` | Precision agent | `/precision`, `/precision/:caseId` |
| `apps/clinician/src/features/medications/` | Medications agent | `MedicationsTab` in the chart |
| `apps/clinician/src/features/followups/` | Follow-ups agent | `/follow-ups`, `FollowUpsTab` in the chart |
| `apps/clinician/src/features/telehealth/` | Telehealth agent (F2) | `/telehealth`, `/telehealth/:visitId` |
| `apps/patient/src/features/home/` + `visits/` | Patient visits agent (F2) | `/`, `/visits`, `/visits/:visitId` |
| `apps/patient/src/features/health/` | Patient health agent (F2) | `/medications`, `/results`, `/care-plan`, `/readings` |
| `apps/patient/src/features/messages/` + `settings/` | Patient messages agent (F2) | `/messages`, `/support`, `/settings` |
| `apps/console/src/features/overview/` + `access/` | Console access agent (F2) | `/`, `/identity`, `/break-glass`, `/consent`, `/audit` |
| `apps/console/src/features/models/` + `evidence/` + `readiness/` | Console governance agent (F2) | `/models`, `/evidence`, `/readiness` |

A feature agent edits **only** its own folder(s) and its own `e2e/<app>-<feature>.spec.ts`.
It must not edit: `App.tsx`, `features/registry.ts`, `features/types.ts`, anything under `packages/`, the shared locale files, other features' folders, CI, or `openapi/`. Keep each feature's `index.tsx` export name and signature as they are (other folders import them).
If a shared component would help, build it inside the feature folder first; promotion to `packages/` happens in a later consolidation step.

## Data

- Call the API through `useApp().api` (typed from `openapi/medx-openapi.json`) inside TanStack Query, with `unwrap()`:
  `useQuery({ queryKey: ['precision', caseId], queryFn: () => unwrap(api.GET('/api/medical/precision/cases/{case_id}/clinician', { params: { path: { case_id: caseId } } })) })`
- Render every query through `<QueryState>` (loading, error with retry, empty). Never fall back to invented data when the API fails.
- Mutations: `useMutation` + `unwrap(api.POST(...))`, then invalidate the affected queries. The client already sends cookies and the CSRF header.
- Response shapes: if a response type in `packages/api-client/src/schema.d.ts` is loose (`Record<string, unknown>` or `unknown`), read the handler in S3M-Core (public: github.com/Abraxas-S3M/S3M-Core, `src/api/*_routes.py`) and write a narrow TypeScript type plus a runtime guard in the feature folder. Do not edit S3M-Core.
- All data in this repo is synthetic. No real patient data, credentials or keys, ever.

## Platform hooks (from `@medx/app-kit`)

- `useSession()` — the signed-in user (`GET /api/medical/identity/session`), or `null` in the demo when nobody is signed in. Never read a patient id from the URL for the patient app's own data when the session provides it.
- `useCurrentPatient()` — the patient the patient app acts for (`patient_id` from the server-side session binding). Patient screens use this id for every call; never take a patient id from the URL or user input.
- `useHasCapability('…')` — capability check for showing actions; the server still enforces.
- `useRegulatoryClass(module)` — the module's regulatory class for `RegulatoryGate` (unknown modules stay gated).
- `@medx/video` — `DeviceCheck` and `VideoRoom` for telehealth. Do not add another video library.
- Playwright `mockApi()` answers the session (401, demo persona) and regulatory list (empty) by default; pass the same keys to override.

## Strings

Put the feature's strings in `features/<feature>/strings.ts`:
```ts
import { registerStrings } from '@medx/i18n';
export const NS = 'precision';
export const strings = { en: { title: 'Precision Engine' }, ar: { title: 'محرك الطب الدقيق' } };
registerStrings(NS, strings);
```
Use `useTranslation(NS)`. Every English key needs a real Arabic translation (a unit test should call `missingArabicKeys(strings)`).

## Safety patterns (required)

- AI or engine output shows `DraftBanner` until approved; approval uses `ApprovalActions` (attestation checkbox) and calls the real approval endpoint.
- Every recommendation has a `BasisPanel` with its evidence (`EvidenceChip`, tiers T1–T5).
- Differentials use `DifferentialChart` (always shows "Other / not listed").
- Features the backend marks as device candidates are wrapped in `RegulatoryGate`.

## Tests

- Unit tests next to the code (`*.test.tsx`), run by `pnpm test`.
- One Playwright file `e2e/clinician-<feature>.spec.ts`. Use `mockApi(page, {...})` from `e2e/helpers.ts` with fixtures in `features/<feature>/__fixtures__/`, and assert `unmatched` is empty. Run `expectAccessible(page)` in English and in Arabic.
- Before opening the PR: `pnpm check && pnpm build && pnpm e2e` must pass.
