# MEDX demo on Render (medx.abraxas-eu.com)

The fastest way to put the synthetic MEDX demo online. One Render web service runs everything:

```
Browser ──HTTPS──> Render (TLS, medx.abraxas-eu.com)
                     │
                     ▼  :$PORT  (only public listener)
              access gate  deploy/render/gate.mjs
                │   ├─ /__gate          access-code page (no code → nothing else is served)
                │   ├─ /__gate/portal   choose Clinician / Patient / Console
                │   ├─ /, /patient/, /console/   the three built apps
                │   └─ /api/*  ──> S3M-Core MEDX API on 127.0.0.1:8000 (synthetic_demo)
```

- **Synthetic only.** `start.sh` refuses to start unless `S3M_MEDX_DEPLOYMENT_PROFILE=synthetic_demo`, and seeds a fresh synthetic database on every boot. Nothing persists between deploys.
- **Personas.** After the access code, each app's API calls carry a synthetic fixture persona chosen from the `X-Medx-App` header: clinician → `demo-clinician`, patient → `synthetic-patient-demo`, console → `site-policy-operator`. Client-sent fixture headers are stripped. Turn this off with `MEDX_DEMO_PERSONAS=0`.
- **API pin.** The image downloads S3M-Core at the commit in `S3M_CORE_REF` (Dockerfile build arg). Bump it to pick up API changes.

## Synthetic demo cohort (services/demo-api)

The gate also serves a fictional cohort so every screen is populated: four patients (Tariq Al-Hamdan, Eleni Papadaki, Robert Hale, Noura Al-Harbi) and one clinician (Dr. Adel Mansour). All are invented.

| Path | What it serves |
|---|---|
| `/api/demo/v1/cohort`, `/patients/:id` | Patient list and full records: blood work, DNA, medicines, nutrition, lifestyle, work, sleep, fitness, wellness |
| `/api/demo/v1/patients/:id/reported` | User-reported data (14 days) plus anything the patient app has logged since the last restart |
| `/api/demo/v1/patients/:id/precision` | Ranked routes with weighted dimensions, patient-specific rationale, literature, synthesis picture |
| `/api/demo/v1/interactions/*` | Drug–drug, drug–nutraceutical and drug–food checker with gene/lab alerts |
| `/api/demo/v1/cindy/*` | Cindy: built-in retrieval over the record, with sources; no external AI service |
| `/api/demo/v1/me/reported` | The patient app's log (the patient app signs in as Tariq) |
| `/api/medx/me*`, reminders, timeline, `/api/medx/scheduling/worklist` | Answered from the cohort so the patient app and worklist show the same people |

Dates are anchored to today and patient-app entries are kept in memory, so a redeploy resets them. References are real publications cited by author, title, journal and year only. Turn the cohort off with `MEDX_DEMO_DATA=0`.

## Render service settings

| Setting | Value |
|---|---|
| Type / runtime | Web service, Docker |
| Repo / branch | `reyesnick54/medx-frontend`, `main`, auto-deploy on |
| Dockerfile / context | `deploy/render/Dockerfile`, `.` |
| Region / plan | Frankfurt, Starter (512 MB; the stack uses about 250 MB) |
| Health check path | `/healthz` (checks the API too) |

Environment variables (set in Render only, never in this repo):

| Name | Value |
|---|---|
| `MEDX_ACCESS_CODE` | the shared access code |
| `MEDX_GATE_SECRET` | 32+ random bytes (signs the session cookie) |
| `MEDX_GATE_TTL_HOURS` | optional, default 12 |

Changing `MEDX_ACCESS_CODE` or `MEDX_GATE_SECRET` signs everyone out. Ten wrong codes from one address within 15 minutes block that address until the window ends.

## Custom domain

1. Render → service → Settings → Custom Domains → add `medx.abraxas-eu.com`.
2. Cloudflare → abraxas-eu.com → DNS → add `CNAME medx → <service>.onrender.com`, **DNS only (grey cloud)** until Render shows the certificate as issued. You can switch the proxy on afterwards (SSL mode Full (strict)).
3. Render verifies the record and issues the certificate, usually within minutes.

## Limits of the shared code

A shared code is fine for a demo but is not identity: anyone who has it gets in, and there is no per-person audit. For named access, put Cloudflare Access (email one-time PIN or SSO) in front of the domain as described in `deployment.md`, and keep the gate as a second layer.

## Local run

```bash
pnpm build
PORT=10100 MEDX_ACCESS_CODE=local-test MEDX_GATE_SECRET=dev MEDX_API_UPSTREAM=http://127.0.0.1:8000 \
  MEDX_STATIC_DIR=$PWD/dist node deploy/render/gate.mjs
node --test deploy/render/gate.test.mjs
```
