# MEDX front-end

The web front-end for Abraxas MEDX: the clinician workspace, the patient app and the operations console. Private repository: it carries Abraxas product design. The MEDX backend lives in [S3M-Core](https://github.com/Abraxas-S3M/S3M-Core).

> **Synthetic data only.** Every screen in this repository uses synthetic demo data. No real patient data, credentials or API keys may ever be committed.

## What's here (Wave F0: foundation)

| Path | What |
|---|---|
| `apps/clinician` | Clinician workspace, served at `/`. Worklist, Precision Engine preview. |
| `apps/patient` | Patient app, served at `/patient/`. Home screen, English and Arabic. |
| `apps/console` | Operations console, served at `/console/`. Overview: safety gates, break-glass review, model monitoring. |
| `packages/tokens` | Design tokens from the **Abraxas MEDX design system** (`tokens.json`), compiled to CSS variables. Self-hosted fonts. |
| `packages/ui` | Shell and UI components: AppShell, nav, hero card, quick actions, tiles, stat tiles, timeline, tabs, badges, icons. |
| `packages/clinical` | Clinical safety components: DraftBanner, ApprovalActions, BasisPanel, EvidenceChip, RouteScoreTable, DifferentialChart (always shows "Other / not listed"), RegulatoryGate. |
| `packages/api-client` | Typed client generated from the MEDX OpenAPI spec (`openapi/medx-openapi.json`, 401 paths). Cookie sessions + CSRF, no tokens in JavaScript. |
| `packages/i18n` | English and Arabic shell strings, loader for S3M-Core's per-domain catalogs, Hijri (Umm al-Qura) dates. |
| `packages/app-kit` | App bootstrap: providers, language/theme/solid-mode controls, demo banner. |
| `deploy/` | nginx (security headers, `/api` proxy), Cloudflare Tunnel example, demo compose file. |

Design references: the design system (tokens, components, rules) and the screen mockups are Claude artifacts linked in the first pull request. `packages/tokens/tokens.json` is copied verbatim from the design system; change it there first.

## Run it

```bash
corepack enable
pnpm install
pnpm dev            # clinician on http://localhost:5173
pnpm dev:patient    # patient on http://localhost:5174/patient/
pnpm dev:console    # console on http://localhost:5175/console/
```

`/api` is proxied to `http://127.0.0.1:8000` (an S3M-Core API running locally). Set `MEDX_API` to point elsewhere. Screens use synthetic fixtures while `VITE_MEDX_DEMO` is not `false`.

## Check it

```bash
pnpm check   # tokens, API types in sync, typecheck, unit tests
pnpm build   # all three apps into dist/ (one origin)
pnpm e2e     # Playwright + axe (WCAG 2.2 AA), English and Arabic, light/dark, solid mode, phone
```

## Keeping the API types in sync

The client is generated from a snapshot of the S3M-Core spec, pinned to a commit in `openapi/SOURCE.json`. To update:

```bash
# in S3M-Core: python -c "import json; from src.api.server import app; json.dump(app.openapi(), open('/tmp/openapi.json','w'))"
pnpm --filter @medx/api-client filter /tmp/openapi.json <s3m-core-sha>
pnpm api:types
```

CI fails if `src/schema.d.ts` doesn't match the committed spec.

## Rules every screen follows

- AI output shows the **DRAFT banner** until a clinician approves it; approval needs an explicit attestation and is audited.
- Every recommendation has a **basis panel** (inputs, logic, regulatory basis, model path, evidence with tiers T1–T5).
- Differentials always include **"Other / not listed"**.
- Device-candidate features are hidden in clinical mode (`RegulatoryGate`).
- Patients only see clinician-released content.
- **Logical CSS only** (start/end), so Arabic mirrors automatically. All user-facing strings go through i18n.
- **WCAG 2.2 AA** in both themes; axe runs on every screen in CI.
- **Solid mode** replaces glass with solid surfaces for thin clients, virtual desktops and reduced transparency.
- No CDNs at runtime: fonts and assets are self-hosted so the same build runs air-gapped.

## Deployment

`medx.abraxas-eu.com` is the **synthetic demo**: Cloudflare DNS and Access (allow-list) → Cloudflare Tunnel → the Hetzner MEDX host running `medx-web` (this image) and the S3M-Core API with the `synthetic_demo` profile. See `docs/deployment.md`. Real-patient deployments are customer-hosted from the same image under the S3M-Core deployment profiles.
