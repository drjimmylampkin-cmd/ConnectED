# syntax=docker/dockerfile:1
# Multi-stage build for ConnectED LMS (Next.js standalone output)

# ── Stage 1: production dependencies only ────────────────────────────────────
FROM node:22-alpine AS prod-deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# ── Stage 2: all dependencies (needed to build) ───────────────────────────────
FROM node:22-alpine AS all-deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json* ./
# devDependencies are required: TypeScript compiler, Prisma CLI, Next.js build tooling
RUN npm ci

# ── Stage 3: builder ─────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=all-deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma client (requires prisma CLI from devDeps)
RUN npx prisma generate

# Build Next.js (standalone output)
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ── Stage 4: runner ───────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && \
    adduser  --system --uid 1001 nextjs

# Copy standalone output (already contains prod node_modules via Next.js trace)
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static     ./.next/static
COPY --from=builder /app/public           ./public

# Prisma client (needed at runtime for db queries)
COPY --from=builder /app/node_modules/.prisma      ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma      ./node_modules/@prisma

USER nextjs

# Match the port used in package.json start script
EXPOSE 5000

ENV PORT=5000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
