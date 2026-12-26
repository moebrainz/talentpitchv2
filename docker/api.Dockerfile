# syntax=docker/dockerfile:1
# Build from the repository root: docker build -f docker/api.Dockerfile .

FROM node:22-slim AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0 CI=1
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .pnpmfile.cjs ./
RUN corepack enable && corepack install
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --filter "@unboxtalent/api..."
COPY tsconfig*.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @unboxtalent/shared build && pnpm --filter @unboxtalent/api build
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm --filter @unboxtalent/api deploy --legacy --prod /out

FROM node:22-slim AS runtime
# The migration tool needs openssl.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
WORKDIR /app
COPY --link --from=build /out ./
USER 1000:1000
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/v1/health/live').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "dist/main.js"]
