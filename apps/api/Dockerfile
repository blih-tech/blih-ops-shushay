# ── Stage 1: Dependencies ──────────────────────────────────────────────────────
FROM node:22-alpine AS deps
WORKDIR /repo

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy workspace manifests (enables pnpm workspace filtering)
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY tsconfig.base.json ./

# Copy package manifests for all workspace members
COPY apps/api/package.json ./apps/api/
COPY packages/validation/package.json ./packages/validation/
COPY packages/types/package.json ./packages/types/

# Install prod dependencies only for the API
RUN pnpm install --frozen-lockfile --filter @blih/api... --prod

# ── Stage 2: Build ─────────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /repo

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY tsconfig.base.json ./
COPY apps/api/package.json ./apps/api/
COPY packages/validation/package.json ./packages/validation/
COPY packages/types/package.json ./packages/types/

# Install ALL deps (including dev) for the build step
RUN pnpm install --frozen-lockfile --filter @blih/api...

# Copy source code
COPY apps/api ./apps/api
COPY packages ./packages

# Generate Prisma client
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
    pnpm --filter @blih/api exec prisma generate

# Compile TypeScript
RUN pnpm --filter @blih/api build

# ── Stage 3: Production Image ──────────────────────────────────────────────────
# Keep the pnpm workspace layout produced by the builder. Prisma's generated
# client lives inside pnpm's content-addressed store and must retain those links.
FROM builder AS runner
WORKDIR /repo/apps/api

# Security: run as non-root
RUN addgroup --system --gid 1001 blih \
 && adduser --system --uid 1001 blih \
 && mkdir -p uploads \
 && chown -R blih:blih uploads

USER blih

EXPOSE 4000

ENV NODE_ENV=production

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4000/api/v1/health || exit 1

# Run migrations then start the server
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node dist/server.js"]

