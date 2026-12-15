# syntax=docker/dockerfile:1.7
# Builds the three MEDX web apps and serves them with nginx (unprivileged, port 8080).
FROM node:22-alpine AS build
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
ARG MEDX_DEMO=true
ENV VITE_MEDX_DEMO=$MEDX_DEMO
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.27-alpine
ENV MEDX_API_UPSTREAM=http://medx-api:8000 \
    MEDX_MEDIA_ORIGIN=""
COPY deploy/nginx/templates/ /etc/nginx/templates/
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
