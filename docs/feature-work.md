# Building a feature (rules for every build agent)

The clinician app is split into feature folders so several agents can build in parallel without conflicts.

## Ownership

| Folder | Owner | Routes / slots |
|---|---|---|
| `apps/clinician/src/features/worklist/` | Worklist agent | `/`, `/approvals`, rail for the worklist |
| `apps/clinician/src/features/chart/` | Chart agent | `/patients`, `/patients/:patientId` (owns the chart page and its Summary tab) |
| `apps/clinician/src/features/precision/` | Precision agent | `/precision`, `/precision/:caseId` |
| `apps/clinician/src/features/medications/` | Medications agent | `MedicationsTab` in the chart |
| `apps/clinician/src/features/followups/` | Follow-ups agent | `/follow-ups`, `FollowUpsTab` in the chart |

A feature agent edits **only** its own folder and its own `e2e/clinician-<feature>.spec.ts`.
It must not edit: `App.tsx`, `features/registry.ts`, `features/types.ts`, anything under `packages/`, the shared locale files, other features' folders, CI, or `openapi/`. Keep each feature's `index.tsx` export name and signature as they are (other folders import them).
If a shared component would help, build it inside the feature folder first; promotion to `packages/` happens in a later consolidation step.

## Data

- Call the API through `useApp().api` (typed from `openapi/medx-openapi.json`) inside TanStack Query, with `unwrap()`:
  `useQuery({ queryKey: ['precision', caseId], queryFn: () => unwrap(api.GET('/api/medical/precision/cases/{case_id}/clinician', { params: { path: { case_id: caseId } } })) })`
- Render every query through `<QueryState>` (loading, error with retry, empty). Never fall back to invented data when the API fails.
- Mutations: `useMutation` + `unwrap(api.POST(...))`, then invalidate the affected queries. The client already sends cookies and the CSRF header.
- Response shapes: if a response type in `packages/api-client/src/schema.d.ts` is loose (`Record<string, unknown>` or `unknown`), read the handler in S3M-Core (public: github.com/Abraxas-S3M/S3M-Core, `src/api/*_routes.py`) and write a narrow TypeScript type plus a runtime guard in the feature folder. Do not edit S3M-Core.
- All data in this repo is synthetic. No real patient data, credentials or keys, ever.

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
