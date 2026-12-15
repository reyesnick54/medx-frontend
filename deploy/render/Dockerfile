# syntax=docker/dockerfile:1.7
# MEDX synthetic demo for Render: one container, one public port.
#   - the three web apps, built from this repo
#   - the S3M-Core MEDX API (pinned commit), on localhost only
#   - deploy/render/gate.mjs in front: access code, static files, /api proxy
#   - services/demo-api: the synthetic demo cohort (fictional patients), served by the gate
# The access code is supplied at runtime as MEDX_ACCESS_CODE (Render secret). Never bake it in.

ARG S3M_CORE_REF=6ea9af3fa4d360cdfd251fcf8ce21c17736c89df
ARG NODE_IMAGE=node:22-bookworm-slim

# ---- web apps ----
FROM ${NODE_IMAGE} AS web
WORKDIR /app
RUN corepack enable
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
COPY apps/clinician/package.json apps/clinician/
COPY apps/patient/package.json apps/patient/
COPY apps/console/package.json apps/console/
COPY packages/tokens/package.json packages/tokens/
COPY packages/ui/package.json packages/ui/
COPY packages/clinical/package.json packages/clinical/
COPY packages/api-client/package.json packages/api-client/
COPY packages/i18n/package.json packages/i18n/
COPY packages/app-kit/package.json packages/app-kit/
COPY packages/video/package.json packages/video/
COPY packages/cohort/package.json packages/cohort/
RUN pnpm install --frozen-lockfile
COPY . .
ENV VITE_MEDX_DEMO=true
RUN pnpm build \
 && find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.svg' -o -name '*.json' -o -name '*.map' \) \
      -size +1k -exec gzip -k -9 {} +

# ---- S3M-Core source (public repo, pinned) ----
FROM debian:bookworm-slim AS core
ARG S3M_CORE_REF
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /src
RUN curl -fsSL "https://codeload.github.com/Abraxas-S3M/S3M-Core/tar.gz/${S3M_CORE_REF}" \
      | tar -xz --strip-components=1 \
 && rm -rf tests docs .github \
 && echo "${S3M_CORE_REF}" > S3M_CORE_REF

# ---- runtime ----
FROM ${NODE_IMAGE} AS node
FROM python:3.11-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PORT=10000 \
    MEDX_STATIC_DIR=/opt/medx/dist \
    MEDX_GATE_PUBLIC_DIR=/opt/medx/gate/public \
    MEDX_DEMO_API_MODULE=/opt/medx/services/demo-api/index.mjs \
    S3M_MEDX_DEPLOYMENT_PROFILE=synthetic_demo
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY deploy/render/requirements-api.txt /tmp/requirements-api.txt
RUN pip install -r /tmp/requirements-api.txt && rm /tmp/requirements-api.txt \
 && useradd --system --uid 10001 --home /var/lib/medx --shell /usr/sbin/nologin medx \
 && mkdir -p /var/lib/medx && chown medx:medx /var/lib/medx
COPY --from=core --chown=10001:10001 /src/ /opt/s3m/
COPY --from=web /app/dist/ /opt/medx/dist/
COPY deploy/render/gate.mjs /opt/medx/gate/gate.mjs
COPY deploy/render/public/ /opt/medx/gate/public/
COPY services/demo-api/ /opt/medx/services/demo-api/
COPY --chmod=0755 deploy/render/start.sh /opt/medx/start.sh
USER medx
WORKDIR /opt/s3m
EXPOSE 10000
CMD ["/opt/medx/start.sh"]
