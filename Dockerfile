# Either Femxo site as a Next.js standalone server. Build from the repo root (the pnpm workspace):
#
#   Website + admin (apps/web, port 3001):
#   docker build -t femxo-web \
#     --build-arg FEMXO_API_ORIGIN=https://api.femxo.in \
#     --build-arg NEXT_PUBLIC_STORE_URL=https://shop.femxo.in .
#
#   Storefront (apps/web-customer, port 3002):
#   docker build -t femxo-shop --build-arg APP=web-customer --build-arg PORT=3002 \
#     --build-arg FEMXO_API_ORIGIN=https://api.femxo.in \
#     --build-arg NEXT_PUBLIC_SITE_URL=https://shop.femxo.in \
#     --build-arg NEXT_PUBLIC_ALLOW_INDEXING=true .
#
# Rewrites, image hosts and NEXT_PUBLIC_* are baked in at build time, so pass them as build args:
# one image per environment. No secrets belong here.

FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@11.20.0 --activate
WORKDIR /app

FROM base AS build
ARG APP=web
# Workspace manifests first, so dependency layers stay cached across code changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/web-customer/package.json apps/web-customer/
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile --filter "@femxo/${APP}..."
COPY . .
# No default: the build refuses to run without the API's address (see next.config.ts).
ARG FEMXO_API_ORIGIN
ARG FEMXO_IMAGE_ORIGIN=
ARG NEXT_PUBLIC_API_BASE_URL=
ARG NEXT_PUBLIC_STORE_URL=
ARG NEXT_PUBLIC_SITE_URL=
ARG NEXT_PUBLIC_ALLOW_INDEXING=false
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter "@femxo/${APP}" build

FROM node:24-alpine AS runtime
WORKDIR /app
ARG APP=web
ARG PORT=3001
# Read again at run time: server components call the API directly, and the CSP names the storage origins.
ARG FEMXO_API_ORIGIN
ARG FEMXO_IMAGE_ORIGIN=
ARG FEMXO_UPLOAD_ORIGIN=
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    APP=$APP \
    PORT=$PORT \
    HOSTNAME=0.0.0.0 \
    FEMXO_API_ORIGIN=$FEMXO_API_ORIGIN \
    FEMXO_IMAGE_ORIGIN=$FEMXO_IMAGE_ORIGIN \
    FEMXO_UPLOAD_ORIGIN=$FEMXO_UPLOAD_ORIGIN
# Traced from the workspace root, the standalone server sits at apps/<app>/ and
# serves public/ and .next/static once they sit beside it.
COPY --from=build --chown=node:node /app/apps/${APP}/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=build --chown=node:node /app/apps/${APP}/public ./apps/${APP}/public
USER node
EXPOSE $PORT
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" > /dev/null || exit 1
# exec: node replaces the shell as PID 1, so it gets the stop signal.
CMD ["sh", "-c", "exec node apps/$APP/server.js"]
