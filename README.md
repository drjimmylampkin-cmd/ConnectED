# ConnectED LMS

ConnectED is a multi-tenant Learning Management System built with Next.js App Router, TypeScript, Prisma, PostgreSQL, Redis/BullMQ, JWT sessions, tenant-scoped RBAC, AI provider adapters, Tailwind, next-intl, and Storybook.

## Runtime requirements

- Node.js 20+
- npm 10+
- PostgreSQL 16 with `pgvector` and `uuid-ossp`
- Redis 7+

## Required environment

Create `.env.local` with real operational values before running production-like commands:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/connected"
JWT_SECRET="$(openssl rand -hex 32)"
ENCRYPTION_KEY="$(openssl rand -hex 32)"
NEXTAUTH_URL="http://localhost:3000"
REDIS_URL="redis://localhost:6379"
ANTHROPIC_API_KEY=""
OPENAI_API_KEY=""
NEXT_PUBLIC_DEMO_MODE="false"
```

Demo-only Faker/MSW behavior must be enabled explicitly with `NEXT_PUBLIC_DEMO_MODE=true`. Production paths should use persisted database records and real adapters.

## Setup

```bash
npm install
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/connected" npx prisma generate
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/connected" npm run db:migrate
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/connected" npm run db:seed
npm run dev
```

## Verification commands

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/connected" npx prisma validate
npm run type-check
npm test
npm run lint
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/connected" \
JWT_SECRET="$(openssl rand -hex 32)" \
ENCRYPTION_KEY="$(openssl rand -hex 32)" \
NEXTAUTH_URL="http://localhost:3000" \
npm run build
```

`npm run build` requires `npx prisma generate` to have been run after schema changes.

## Storybook

```bash
npm run storybook
```

Reusable UI stories currently cover Badge, Card, and ProgressBar components with the Storybook a11y addon.


## Domain API surface

The generic domain API exposes persisted, tenant-scoped CRUD for the core LMS resources through:

```bash
GET    /api/domain/:resource?page=1&limit=25&search=term
POST   /api/domain/:resource
GET    /api/domain/:resource/:id
PATCH  /api/domain/:resource/:id
DELETE /api/domain/:resource/:id
```

Each domain route resolves the active JWT session, validates input with the resource Zod schema, applies school tenant scoping, enforces RBAC, and writes audit logs for mutations.

## Primary application areas

- Auth: login, logout, refresh, and current-session APIs
- Dashboards: student, teacher, parent, admin, and counselor surfaces
- Courses, course units, assignments, submissions, gradebook, and SpeedGrader
- Attendance, messages, notifications, announcements, discussions, library, writing center, video sessions, accessibility hub, analytics, integrity workflows, and AI tutor/essay/risk routes

## Operational integrations

The repository contains adapter foundations and encrypted integration storage patterns for SIS/roster, LTI, integrity, meeting, email/SMS, webhook, analytics, and AI provider workflows. Configure provider credentials through encrypted storage or environment-backed secret management before enabling these capabilities in production.
