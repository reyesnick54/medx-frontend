# Front-end build waves

| Wave | Scope | Agents |
|---|---|---|
| **F0** (this PR) | Workspace, tokens, UI and clinical component libraries, typed API client, i18n, three app shells, home screens from the mockups, CI with axe, nginx, Docker, tunnel config | 1 |
| F1 | Clinician: worklist on live API, patient chart, Precision Engine on live API, medications/interactions/PGx, follow-ups and imaging | 4 in parallel |
| F2 | Patient app screens (visits, medications, readings, care plan, messages), telehealth room + ambient note review, console (identity, break-glass, consent, audit, model monitoring, evidence packs), commander readiness | 4 in parallel |
| F3 | SMART on FHIR embedded mode (per-tenant `frame-ancestors`), offline/PWA for field nodes, move S3M-Core's legacy static pages' journeys here and retire them | 2–3 |

## Backend additions the front-end needs (S3M-Core)

1. **`GET /api/medical/identity/session`**: returns the signed-in user (name, roles, tenant, locale, MFA state) or 401. There is no "who am I" endpoint today; the apps use a demo user until it exists.
2. **CSRF cookie**: a readable `medx_csrf` cookie set with the session, checked against the `X-CSRF-Token` header on unsafe methods (the client already sends it).
3. **`GET /api/medical/regulatory/functions`**: each feature's `regulatory_class`, so `RegulatoryGate` can hide device-candidate features in clinical mode from server truth, not a hard-coded list.
4. **OpenAPI export in CI**: publish `openapi.json` as a build artifact on every merge to main, so this repo's nightly job can open a PR when the API changes.
5. **Pin the Medplum image** in `docker-compose.medx-staging.yml` (the nightly `medplum-synthea-e2e` job fails on `latest`).
