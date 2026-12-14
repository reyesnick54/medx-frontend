# Deploying the MEDX demo on medx.abraxas-eu.com

The demo runs synthetic data only. It sits behind Cloudflare Access, so only invited people can open it.

For the quicker single-service hosting on Render with an access code, see [deploy-render.md](deploy-render.md).

```
Browser ──HTTPS──> Cloudflare (DNS, Access login, WAF, rate limits)
                       │ Cloudflare Tunnel (outbound from the host; no inbound web ports)
                       ▼
             Hetzner MEDX host ── medx-web (nginx :8080) ──/api──> medx-api (S3M-Core, synthetic_demo)
Browser ──WebRTC (UDP)──> media.medx.abraxas-eu.com (LiveKit, separate, direct)
```

## One-time setup (Cloudflare dashboard, abraxas-eu.com zone)

1. **Tunnel**: Zero Trust → Networks → Tunnels → Create tunnel (cloudflared). Install the connector on the Hetzner host; keep the credentials file on the host only.
2. **Public hostname**: `medx.abraxas-eu.com` → `http://medx-web:8080` (or use `deploy/cloudflare/config.example.yml`). The tunnel creates the DNS record.
3. **Access application**: Zero Trust → Access → Applications → Self-hosted → `medx.abraxas-eu.com`. Policy: allow emails on the demo list (Abraxas team plus invited prospects), one-time PIN or the Abraxas identity provider. Session length 8 hours.
4. **Security**: SSL/TLS mode Full (strict); minimum TLS 1.2; WAF managed rules on; a rate-limit rule on `/api/*`.
5. **Media**: `media.medx.abraxas-eu.com` as a DNS-only (grey cloud) record pointing at the LiveKit host, with UDP 50000–60000 and TCP 7881 open there, plus TURN on 443. The tunnel does not carry WebRTC media.

## On the host

```bash
export MEDX_API_IMAGE=<S3M-Core MEDX API image>
docker compose -f deploy/docker-compose.demo.yml up -d
```

## Checks after deploy

- `https://medx.abraxas-eu.com/healthz` returns `ok` after the Access login.
- Response headers include the CSP, HSTS and `X-Frame-Options: DENY` from `deploy/nginx/templates/default.conf.template`.
- The console's safety gates show real-patient inference **off** and synthetic data **on**.
