# syntax=docker/dockerfile:1
# Build from the repository root: docker build -f docker/web.Dockerfile .

FROM node:22-slim AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0 CI=1 NEXT_TELEMETRY_DISABLED=1
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .pnpmfile.cjs ./
RUN corepack enable && corepack install
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --filter "@unboxtalent/web..."
COPY tsconfig*.json ./
COPY packages/shared packages/shared
COPY apps/web apps/web
# Next writes the API address into its routing table while building, so it is fixed per image.
ARG API_URL=http://api:4000
RUN pnpm --filter @unboxtalent/shared build && API_URL=$API_URL NEXT_OUTPUT=standalone pnpm --filter @unboxtalent/web build

FROM node:22-slim AS runtime
ARG API_URL=http://api:4000
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1 API_URL=$API_URL
WORKDIR /app
COPY --link --from=build --chown=1000:1000 /repo/apps/web/.next/standalone ./
COPY --link --from=build --chown=1000:1000 /repo/apps/web/.next/static ./apps/web/.next/static
USER 1000:1000
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:3000/robots.txt').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "apps/web/server.js"]
