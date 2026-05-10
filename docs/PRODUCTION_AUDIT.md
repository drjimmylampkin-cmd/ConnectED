# ConnectED — Production Readiness Audit

> **Scope.** Evidence-based audit of every route, service, and library in the
> ConnectED LMS at `/home/user/ConnectED`. Synthesis of 7 parallel subsystem
> audits (auth/RBAC/tenancy/crypto, courses/assessment/gradebook, messaging,
> AI + integrity, library/writing/video/attendance/admin, frontend, ops).
>
> **Method.** For each file: read in full, classify as REAL / PARTIAL / STUB /
> MOCK-ONLY / MISSING with file:line citations. No speculation.
>
> **Date.** 2026-05-10. **Branch.** `claude/analyze-app-docs-DAFYL`.

---

## TL;DR

The repo looks like a polished mid-sized application, but a large fraction of
its surface is **scaffolding wired for production but not yet plugged in**.

- **8 production-blocking bugs** are present today (one breaks the type-check
  job; one persists Claude-invented source titles to the database; one routes
  every tenant-less session to a single hardcoded UUID).
- **~20 API routes** write to in-memory arrays in `lib/data/*` and lose all
  data on restart. The corresponding read routes use Prisma. The two halves
  cannot see each other.
- **~9 persona pages** (`/student`, `/teacher`, `/parent`, `/profile`,
  `/calendar`, `/progress-reports`, `/messages`, `/notifications`,
  `/discussions`, `/integrity`, `/counselor`, `/library`, `/writing-center`,
  `/video`, `/live`) render purely from `lib/data/generators` (faker) or
  inline literals. A working API exists but the page doesn't call it.
- **0 tests** exist in the repo (`*.test.ts` / `*.spec.ts`). CI has
  type-check + lint + build but **no `npm test` job**.
- **Two cornerstone modules are dead code**: `lib/crypto/encrypt.ts` (AES-GCM
  envelope encryption) and `lib/tenant/index.ts` (`requireSchoolId`) have
  **zero callers** anywhere in the repo. So `User.mfaSecret` and
  `Integration.config` are stored plaintext, and tenant isolation is enforced
  ad-hoc with a hardcoded fallback UUID.

The cryptographic primitives, the RBAC matrix, the Prisma schema, the
edge-middleware pipeline, and the dashboard analytics service are competently
built. The integrity-detection algorithms (`lib/integrity/ai-detection.ts`)
are real, not hallucinated. But the integration glue connecting them all to
HTTP, to the UI, and to each other is roughly half-finished.

**Aggregate effort to bring all subsystems to production-grade: ~3–6 months
for one senior engineer.**

---

## 1. Production-Blocking Bugs (P0)

These break correctness or security today.

| # | Bug | Files | Impact |
|---|---|---|---|
| 1 | `getEvents` imported from `lib/analytics/track.ts` but only `getBufferedEvents` is exported | `app/api/admin/analytics/route.ts:14`, `app/api/analytics/events/route.ts:12` | Type-check job fails; admin dashboard 500s on first hit |
| 2 | `session.schoolId ?? '00000000-0000-0000-0000-000000000099'` fallback to a hardcoded sentinel UUID | `app/api/courses/route.ts:37,100`, `app/api/admin/users/route.ts:36,103`, `app/api/analytics/events/route.ts:32` (empty-string variant) | Every session that lacks a `schoolId` claim writes/reads data scoped to a single fake "demo school" — silent cross-tenant data fusion |
| 3 | `lib/tenant/index.ts` and `lib/crypto/encrypt.ts` have **zero callers** | verified `grep -rln "from '@/lib/tenant'" / "@/lib/crypto"` returns only the modules themselves | Field-level encryption documented in schema (`User.mfaSecret`, `Integration.config`) is **not applied**; tenancy enforced inconsistently per route |
| 4 | `getSession()` (nullable) passed unchecked to `assertCan(session, …)` | `app/api/messages/route.ts:19-22`, `app/api/discussions/route.ts:20-23` | Unauthenticated calls TypeError before returning 401 |
| 5 | Plagiarism "web check" asks Claude (no web access) to invent source titles | `lib/integrity/plagiarism.ts:204-256, 267` | Hallucinated `MatchedSource.title` strings persisted to `plagiarismReport.matchedSources` JSON; composite score `Math.max(peer, web)` lets fabrications dominate |
| 6 | Risk scoring takes signals from request body, not DB; Claude JSON parsed without zod; never persisted | `app/api/ai/risk/route.ts:21-28, 53, 68-77` | "Risk scores" shown in UI are caller-supplied numbers round-tripped through Claude; `RiskScore` table never written |
| 7 | `app/api/uploads/route.ts:65-73` reads bytes into memory and discards them; DB row points to `/uploads/${mockKey}` that does not exist | `app/api/uploads/route.ts` | Every upload creates phantom metadata; consuming surfaces (writing-center, library, discussions) cannot work end-to-end |
| 8 | Webhook dispatch reads from hardcoded `WEBHOOKS` array, not the `Webhook` table | `app/api/webhooks/dispatch/route.ts:27-36` | `Webhook` rows created via admin tooling are never delivered; secrets in code, not DB |

**Honourable mentions** (high-severity but not strictly P0):

- Tenant scope absent on discussion read/write paths
  (`app/api/discussions/[threadId]/replies/route.ts:28, 92`) — cross-school
  thread leak by id.
- `app/api/auth/refresh/route.ts:53-61` fail-opens on DB error so a *revoked*
  refresh token can mint new sessions during a Postgres hiccup.
- `lib/rate-limit.ts:39-41,63-66` fail-opens without Redis or on Redis error
  → effectively no brute-force protection unless Redis is provisioned.
- `lib/auth/jwt.ts` does not validate the JWT `alg` header — algorithm
  confusion on RS256 migration.
- `app/api/mock-ai/route.ts` POST handler is unauthenticated in any
  non-production environment (dev/preview).
- Sidebar Cmd+K hotkey uses `useState(() => …)` instead of `useEffect`
  (`components/layout/Sidebar.tsx:129`) — global listener silently never
  attached.

---

## 2. Cross-Cutting Failures

Patterns that recur across subsystems.

### 2a. Two competing data sources

The application has **two parallel storage layers**:

1. **Prisma + Postgres** — used by `app/api/courses/route.ts` (list/create),
   `app/api/grades/route.ts`, `app/api/auth/*`, `app/api/admin/users/route.ts`,
   `app/api/library/resources/route.ts`, `app/api/attendance/route.ts`,
   `app/api/video/sessions/route.ts`, etc.
2. **In-memory arrays in `lib/data/`** — used by `app/api/courses/[id]/route.ts`
   (PATCH mutates `COURSES` array), `app/api/courses/[id]/assignments/route.ts`
   (`ASSIGNMENTS.push`), `app/api/courses/[id]/enrollments/route.ts`
   (`ENROLLMENTS.push`), `app/api/courses/[id]/units/route.ts`,
   `app/api/courses/[id]/units/[unitId]/content/route.ts`,
   `app/api/assignments/[id]/submissions/route.ts`,
   `app/api/writing/templates/route.ts` (mostly in-memory `SYSTEM_TEMPLATES`).

Result: a course **created** via `POST /api/courses` (Prisma) cannot be
**read back** by `GET /api/courses/[id]` (in-memory). An assignment created
via `POST /api/courses/[id]/assignments` is never seen by `GET /api/grades`
because the latter queries Prisma. **The subsystem is internally inconsistent.**

### 2b. Mocked frontend over real backend

A working API route exists, but the page doesn't call it:

| Page | Backing route | Page state |
|---|---|---|
| `app/student/page.tsx` | `/api/dashboard/student` (real) | `mockData` import |
| `app/teacher/page.tsx` | `/api/dashboard/teacher` (real) | `mockData` import |
| `app/parent/page.tsx` | `/api/dashboard/parent` (real) | `mockData` + literal arrays |
| `app/profile/page.tsx` | n/a real per-tab | Literal arrays for grades/integrity/notes/achievements |
| `app/calendar/page.tsx` | n/a | `mockData` + literal holidays |
| `app/progress-reports/page.tsx` | n/a | Index-arithmetic GPA fabrication |
| `app/messages/page.tsx` | `/api/messages` + `/api/messages/[threadId]` (real) | `mockData` |
| `app/notifications/page.tsx` | `/api/notifications` (real) | `SEED_NOTIFICATIONS` literal |
| `app/discussions/page.tsx` | `/api/discussions` (real) | `MOCK_THREADS` / `MOCK_REPLIES` literals |
| `app/integrity/page.tsx` | `/api/ai-detection/*`, `/api/plagiarism/*` (real, persisted) | `MOCK_AI_REPORTS` / `MOCK_PLAGIARISM_REPORTS` literals |
| `app/library/page.tsx` | `/api/library/resources` (real) | `MOCK_RESOURCES` literal |
| `app/writing-center/page.tsx` | `/api/writing/generate` + `/api/writing/templates` (real) | Literal templates + `setTimeout(1200)` fake AI |
| `app/video/page.tsx` | `/api/video/sessions` (real but no provider integration) | `MOCK_SESSIONS` literal |
| `app/live/page.tsx` | n/a | `mockData.liveSessions` + hardcoded captions |
| `app/attendance/page.tsx` | `/api/attendance` (real, fully bulk-upsert capable) | `mockData` + `handleSave()` is a no-op |
| `app/speedgrader/page.tsx` | n/a | `Math.round(60 + Math.random() * 35)` |
| `app/counselor/page.tsx` | **none** | All literal arrays |
| `app/admin/page.tsx` | `/api/admin/analytics` (PARTIAL/buggy) + `/api/admin/users` | Partial — KPIs + integrity tab still mocked |

The accessibility hub, courses list, courses detail (wired to mock backend),
gradebook (wired to real `/api/grades`) and login page are the few
fully-wired pages.

### 2c. Submission lifecycle gaps

The `Submission` lifecycle in the schema is `DRAFT → SUBMITTED → LATE →
GRADED → RETURNED → EXCUSED`. In practice:

- **No DRAFT path**: `app/api/assignments/[id]/submissions/route.ts:60-65`
  POST jumps straight to `SUBMITTED`/`LATE`. There is no "save draft" endpoint.
- **No `RETURNED` resubmit path**: `attemptNumber` is hardcoded `1`
  (`route.ts:72`); resubmission would conflict with the `@@unique([assignmentId,
  studentId, attemptNumber])` constraint.
- **No rubric scoring**: schema has `Rubric`, `Submission.rubricScores Json?`,
  but `gradeSchema` (lines 21-26) accepts only `score`/`feedback`/`status`.
  No `/api/rubrics` route at all. SpeedGrader has no rubric column.
- **No `latePenaltyPct` application**: `Assignment.latePenaltyPct` (schema
  line 64) is read but never used to adjust the score on grade.
- **No `aiGradeSuggestion` write**: schema has the column; AI essay route
  streams markdown and discards it.
- **Three competing `computeGrade` implementations**: `app/api/grades/route.ts:47-84`
  weighted by `pointsPossible*weight`; `lib/data/assessments.ts:168-198` weighted
  differently; `app/gradebook/page.tsx:99-103` re-derives letter grade with a
  different ladder (90/80/70/60 vs 97/93/90/87). Three sources of truth.

### 2d. Notification fanout absent

Notifications never get created from server-side events. Repo-wide grep for
`db.notification.create`, `Notification.create`, `createNotification`,
`notify(` returns **zero matches** in `app/` or `lib/` outside the analytics
dashboard read at `lib/analytics/dashboard.ts:635`. The only writes to the
table are the `updateMany(readAt: …)` calls in
`app/api/notifications/route.ts`. No notification fires on `assignment.graded`,
`message.new`, or `announcement.posted`. There is **no real-time delivery**
path either — no SSE/WebSocket/polling for messages or notifications.

### 2e. AI hallucination patterns

- **Plagiarism web check**: Claude is asked to fabricate suspicious phrases
  and source titles (`lib/integrity/plagiarism.ts:204-256`). Output is
  `JSON.parse`'d without schema validation and persisted to
  `plagiarismReport.matchedSources` with no flag distinguishing real Jaccard
  matches from AI-imagined web sources. Composite score
  (`plagiarism.ts:267`) takes `Math.max(peer, web)` so a 60% confabulated
  web score dominates a 5% real peer match.
- **Risk scoring**: `app/api/ai/risk/route.ts:21-28` requires the caller to
  pass attendance/grade/submission counts as **request inputs**. There is no
  DB lookup of `Attendance`, `Grade`, `Submission`, `ContentProgress`. Claude
  is asked to invent risk factors from numbers the caller already has, then
  the JSON is `as typeof DEMO_RISK` cast without validation, then never
  written to `RiskScore`. Any caller omitting fields gets zod defaults
  (`attendance: 90%, grade: 80, …`) which produce a "happy student" risk
  score regardless of reality.
- **AI essay feedback**: real Anthropic streaming, but output is unstructured
  markdown — not JSON, not validated, not persisted to
  `Submission.aiGradeSuggestion`.
- **AI tutor**: real streaming, but `body.context.courseId` is parsed and
  ignored. **No retrieval/RAG**: zero references to `ContentEmbedding` or
  `pgvector` in any code path. The tutor cannot ground answers in course
  content.
- **`computeBaselineUpdate`** (`lib/integrity/ai-detection.ts:476-522`)
  implements a real EMA writing-baseline updater — and is **never called**.
  The writing-history-deviation signal therefore degrades to its 0.5
  neutral default for every student without seeded data.
- **Default model id**: `lib/ai/client.ts:15` defaults to `'claude-opus-4-5'`,
  which is not a valid Anthropic model slug — production will fail with
  `model_not_found` until `ANTHROPIC_MODEL` is set explicitly.

The AI-detection signal computations themselves (perplexity bigram proxy,
burstiness CoV, stylometric paragraph consistency, sliding-window TTR,
sentence-length variance, history z-score deviation) are **real algorithms**
and competently weighted. The hallucination problem is in the surrounding
glue, not the math.

### 2f. No queue consumers

`lib/jobs/queues.ts` defines six BullMQ queues (analytics / notifications /
grading / risk / webhooks / sis) and a typed `enqueue*` API. **No `Worker` /
`Processor` exists anywhere.** No worker entrypoint, no separate process, no
Dockerfile target, no k8s Deployment. Producers exist; jobs accumulate in
Redis with no consumer. Fortunately `enqueueWebhook` is currently unused
(webhook dispatch is in-request fan-out), so this lag has not yet bitten.

### 2g. No tests

Zero `*.test.ts` / `*.spec.ts` files. CI has type-check / lint / build /
storybook jobs but **no `test` job**. No migrations are run in CI either, so
schema drift between `prisma/schema.prisma` and the migration history is
undetectable. No Docker image is built — `connected:latest` referenced in
`k8s/deployment.yaml:33` is unbuildable from CI.

### 2h. Hardcoded tenant strings

- `app/api/admin/analytics/route.ts:44` — `'Abraham Lincoln High School'`
- `app/api/writing/generate/route.ts:128` — system prompt hardcodes
  `"…students at Lincoln Park High School."`
- `app/parent/page.tsx:87` — `'Lincoln Park High School'`
- `prisma/seed.prod.ts:38` — default `'Abraham Lincoln High School'`
  (overridable via env)

The two demo school names don't even agree.

---

## 3. Subsystem Grades

| Subsystem | Real | Partial | Stub / Mock-only | Missing | Estimate |
|---|---|---|---|---|---|
| Auth / RBAC / Tenancy / Crypto | 6 | 8 | 0 | 0 (`lib/tenant`/`lib/crypto` dead) | **L** (~2-3 wk) |
| Courses / Assessment / Gradebook / SpeedGrader | 3 | 3 | 8 | 5 (rubrics, submission detail, assignment detail/publish, `/assignments/[id]` page, grade write) | **XL** (~4-8 wk) |
| Communication (msg/notif/disc/announce) | 0 | 5 | 3 | 4 (announcements route, upvotes route, attachments route, real-time) | **XL** (~4-6 wk) |
| AI + Integrity | 4 | 6 | 1 | 0 | **L** (~3-5 wk) |
| Library / Writing / Video / Attendance / Admin / Counselor | 3 | 6 | 7 | 7 (all `[id]` detail/edit routes; counselor backend; storage adapter; Zoom/Teams/Meet/SFU; ASR; aggregations) | **XL** (Video alone is XL) |
| Frontend dashboards / UI / i18n / a11y / Storybook | 16 | 6 | 6 | 8 missing Storybook stories | **L** (mostly page data wiring + i18n) |
| Ops (webhooks / analytics / uploads / health / queues / CI) | 6 | 6 | 1 (uploads) | 1 (workers, broadly) | **XL** (workers + CI test/migrate/image is the bulk) |

---

## 4. Subsystem Findings

Per-subsystem highlights. Per-file blocks live in the underlying agent
reports; this section keeps only what's actionable.

### 4.1 Auth / RBAC / Tenancy / Crypto

**What's real.** `lib/auth/jwt.ts` (HS256 via Web Crypto, hashed `jti`),
`lib/auth/session.ts` (httpOnly+secure+lax cookies, refresh rotation),
`lib/crypto/encrypt.ts` (AES-256-GCM with rotation support), 7-role × 19-resource
permission matrix in `lib/rbac/permissions.ts`, edge middleware with CSRF
allowlist + nonced CSP + correlation ID. Login/logout/refresh do real Prisma
work with bcrypt-12 password compare and `UserSession` row persistence.

**What's broken.** Two cornerstone modules are dead (`lib/tenant`, `lib/crypto`).
Routes use `session.schoolId ?? '00000000-…-099'` everywhere instead of
`requireSchoolId()`. The `tutor` role is path-guarded in middleware but absent
from the permission map — `resolvePermissions(['tutor'])` returns `[]`. JWT
header `alg` is not validated. `session.sub` vs `session.userId` are used
inconsistently in the same handler in some places. Logout silent-catches
errors so an expired access token short-circuits revocation. Refresh
fail-opens on DB error. Rate limiter fail-opens without Redis. `keepSignedIn`
sent by client is ignored by login route. MFA mentioned in docstrings but
unimplemented; `user.mfaEnabled` never consulted.

**Concrete fixes (in priority order).**
1. Replace every `session.schoolId ?? '…-099'` with `await requireSchoolId()`.
2. Apply `encrypt`/`decrypt` to `User.mfaSecret`, `Integration.config`,
   `Webhook.secret` at the Prisma `$use` middleware level (so consumers don't
   forget).
3. Fix null-session bugs in messages/discussions: replace `getSession()` +
   `assertCan(session, …)` pattern with `requireSession()`.
4. Add `tutor` role to `lib/rbac/permissions.ts`; add resources for `webhook`,
   `upload`, `ai_essay`, `ai_tutor`, `ai_risk`, `plagiarism`, `ai_detection`.
5. Validate JWT `alg` header; add `iss`/`aud` claims; reject `none`.
6. Switch refresh-token cookie to `sameSite: 'strict'` and `__Host-` prefix.
7. Fail-closed on DB error in refresh and Redis error in rate-limit.
8. Login: add Zod, audit-log success+failure, honour `keepSignedIn`, MFA
   challenge, account-lockout after N failures.
9. Strip inbound `x-user-*` / `x-school-id` headers in middleware before
   re-injecting trusted ones (currently a misconfigured proxy lets clients
   spoof).
10. Build forgot-password / reset-password / signup routes (referenced from
    middleware allowlist but missing from the route tree).

### 4.2 Courses / Assessment / Gradebook / SpeedGrader

**What's real.** `app/api/courses/route.ts` list/create — Prisma, role-branched
filtering, Zod, RBAC, pagination. `app/api/grades/route.ts` — Prisma,
server-side weighted compute, batched no-N+1 queries.
`components/courses/CourseCard.tsx` and `ContentViewer.tsx` — sandboxed
iframe, `URL`-validated YouTube embed, DOMPurify-sanitised HTML.
`app/courses/page.tsx`, `app/courses/[id]/page.tsx`, `app/gradebook/page.tsx`
— wired to those APIs.

**What's broken.** Detail routes for course/[id], assignments, enrollments,
units, content, and submissions all push to **in-memory arrays** in
`lib/data/`. `/app/assignments/[id]` page does not exist (student dashboard
links to it). SpeedGrader is `Math.round(60 + Math.random() * 35)`. Teacher
dashboard's Grading Studio body literally says *"Student submission content
would appear here. This is a mock of the grading interface."* Three
competing `computeGrade` implementations. No rubric routes. No publish flow.
No DRAFT path. No tenant filter on `/api/grades` Prisma queries.

**Concrete fixes.**
1. Migrate every `lib/data/*` route to Prisma. (5 routes × M effort.)
2. Add `/api/submissions/[id]` (GET/PATCH/DELETE), `/api/submissions/[id]/return`,
   `/api/assignments/[id]` (GET/PATCH/DELETE), `/api/assignments/[id]/publish`.
3. Build `/api/rubrics` and `/api/rubrics/[id]` (none exist).
4. Add `/api/grades` POST/PATCH path (currently no grade write at all).
5. Build `/app/assignments/[id]/page.tsx`.
6. Implement DRAFT → SUBMITTED → RETURNED → resubmit lifecycle with
   `attemptNumber` increment, `latePenaltyPct` application,
   `rubricScores` persistence.
7. Rewrite SpeedGrader and teacher dashboard against real APIs (incl. rubric
   UI, submission viewer, "next ungraded" workflow).
8. Wire student dashboard to `/api/grades` + `/api/courses`; add `/api/todos`
   route and table.
9. Add `schoolId` predicate to every Prisma query in `/api/grades`; remove
   hardcoded fallback UUIDs; consolidate the three `computeGrade`
   implementations into one canonical `lib/grading/` service.

### 4.3 Communication (Messages / Notifications / Discussions / Announcements)

**What's real.** `MessageThread`, `Message`, `Notification` HTTP routes
(GET/POST) with Zod, RBAC, tenant scope on most paths, rate limits, atomic
reply+thread bump in `$transaction`. `DiscussionThread` create/list with
pagination, `DiscussionReply` post with optimistic counter increment.

**What's broken.**
- **Tenant leak**: `app/api/discussions/[threadId]/replies/route.ts:28, 92`
  uses `findUnique({ where: { id: threadId, isDeleted: false } })` with **no
  `schoolId`** filter. A user can read/reply to any school's thread by id.
- **No notification fanout** anywhere (see §2d).
- `Notification` schema has `isRead Boolean` (with `@@index([userId, isRead, …])`)
  but the route only updates `readAt` — schema/code drift, queries never use
  the index.
- `Announcement` model has no HTTP route.
- `DiscussionUpvote` and `DiscussionAttachment` models have no routes.
- `Message` model has no `translatedBody` / `originalLocale` columns despite
  the parent UI's auto-translate toggle (`app/parent/page.tsx`,
  `app/messages/page.tsx`).
- All three pages (`/messages`, `/notifications`, `/discussions`) are
  client-mock with no API integration.
- No real-time delivery for either messages or notifications. The only SSE
  in the repo is for AI streaming.

**Concrete fixes.**
1. Build `/api/announcements` (CRUD + publish/expire + audience targeting).
2. Add `lib/notifications/fanout.ts` helper; invoke from grading,
   message create/reply, announcement publish.
3. Reconcile `Notification.isRead` vs `readAt` (pick one source of truth).
4. Add `Message.translatedBody` + `originalLocale` columns + persistence path.
5. Add `DiscussionUpvote` POST/DELETE, `DiscussionAttachment` upload-binding
   to `/api/uploads`.
6. Fix tenant scope on discussion read/write paths; validate
   `parentId.threadId === threadId`; cap nesting depth.
7. Add SSE `/api/notifications/stream` for real-time delivery.
8. Wire all three pages to real APIs and remove `mockData`/`MOCK_*`/`SEED_*`.
9. Audit-log writes on all mutations.

### 4.4 AI + Academic Integrity

**What's real.** `lib/integrity/ai-detection.ts` — six genuinely-implemented
signals (Laplace-smoothed bigram perplexity, sentence-length CoV burstiness,
paragraph-consistency stylometry, sliding-window TTR vocabulary richness,
sentence-length variance, baseline z-score deviation), composite weights
sum to 1.0. `lib/integrity/plagiarism.ts` — real n-gram fingerprinting (5-gram
shingles, Jaccard, 8-word LCS for excerpts) for **peer** similarity. `analyze`
and `report` PATCH routes for both AI detection and plagiarism: real Prisma
persistence with proper tenant + student-self gates.

**What's broken.**
- **Plagiarism web check is Claude-fabricated** (see §2e). Highest-priority
  fix in the subsystem.
- **Risk endpoint takes signals from request body, not DB; never persists**
  (see §2e).
- **AI tutor has no RAG** — `body.context.courseId` parsed and ignored;
  `ContentEmbedding`/`pgvector` never referenced.
- **Essay feedback output is unstructured markdown** — never written to
  `Submission.aiGradeSuggestion`.
- **`AIConversation` is never persisted** — model exists but no writers.
- **`computeBaselineUpdate` is never called** (see §2e).
- **`lib/ai/client.ts`**: no retry/backoff, no per-request timeout, no
  OpenAI fallback adapter, default model id is invalid.
- **`/api/mock-ai` POST is unauthenticated** in dev/preview environments.
- **`/integrity` page is fully mocked**: PATCH endpoints exist but no UI
  calls them.

**Concrete fixes.**
1. Replace plagiarism web check with either a real external API (Copyleaks /
   Originality.ai) or remove the feature and document. Stop persisting
   Claude-invented sources.
2. Rewrite `/api/ai/risk` to pull signals from
   `db.attendanceRecord` + `db.submission` + `db.enrollment` + `db.contentProgress`,
   zod-validate Claude output, persist to `RiskScore`, audit-log access.
3. Implement structured JSON output for essay feedback; persist to
   `Submission.aiGradeSuggestion`.
4. Add embedding pipeline: `ContentEmbedding` writer (background job on
   content publish), `lib/ai/retrieval.ts` for pgvector similarity search,
   wire `/api/ai/tutor` to call it with `body.context.courseId`.
5. Persist `AIConversation` rows (mode, context, messages JSON, tokenCount).
6. Trigger `computeBaselineUpdate` on `Submission` finalize and on
   teacher-confirmed-human override.
7. Add retry/backoff/timeout/zod-validation wrapper around Anthropic calls;
   build OpenAI fallback adapter.
8. Fix default `ANTHROPIC_MODEL` to a valid id.
9. Require session in `/api/mock-ai` POST.
10. Wire `/integrity` page to real APIs (list, detail, PATCH review).
11. Add golden-text fixtures (one human / one Claude-generated essay per
    grade level) to lock in score thresholds.

### 4.5 Library / Writing / Video / Attendance / Admin / Counselor

**Library.** Backend has list/search/create with Zod + RBAC + tenant scope.
No PATCH/DELETE, no `[id]` detail, no upload pipeline, no view/download
counter increments, no `gradeLevel` filter despite the index. Frontend is
all `MOCK_RESOURCES` literals and never calls the API. **Estimate: M.**

**Writing center.** Templates GET works (with platform-wide via
`schoolId: null` correctly handled). Generate route is real Anthropic but
parses output as `JSON.parse(content.text.trim())` with `catch { parsed = { raw } }`
— no schema. Writes nothing to `WritingDocument`. Citations are unstructured
strings, not CSL-JSON. System prompt hardcodes one school name. UI never
calls the API; `runAIAssist` is `setTimeout(1200)` + canned 4-bullet response.
"Start Writing with this Template" has no handler. **Estimate: L.**

**Video sessions.** This is the weakest subsystem. **No provider integration
whatsoever.** No Janus/LiveKit/mediasoup, no signaling server, no TURN, no
token-mint. The "internal" call UI is a circular avatar with the host's first
letter. The `platform: ZOOM | TEAMS | MEET` enum implies multi-provider
support but no provider SDK is installed and no OAuth flow exists — the route
just stores `externalJoinUrl` from the request body. No
`POST /api/video/sessions/[id]/join` or `/leave` writing `VideoAttendanceLog`.
No ASR pipeline; transcripts on `/live` are 4 hardcoded strings.
**Estimate: XL.**

**Attendance.** Backend is the cleanest piece in the audit: real bulk upsert
with composite-unique key, Zod, tenant scope, RBAC. UI doesn't call it
(`handleSave()` is `// In production: POST /api/attendance with records`
followed by `setSaved(true)`). Aggregation endpoints (term percent, chronic
absence) are missing — page summary tab uses literal "94% / 3 / 7" KPIs.
**Estimate: M (the wire-up is small).**

**Admin.** User CRUD has only Create + List (no PATCH/deactivate, no
DELETE, no password reset). `/api/admin/analytics` has the broken `getEvents`
import (P0) plus 70% hardcoded KPIs. Admin page is ~30% wired (users list,
real analytics call) and 70% mock (`getMockAdminDashboard` for KPIs and
integrity tab). **Estimate: M.**

**Counselor.** No `/api/counselor` directory exists at all. The page is
three hardcoded literal arrays. **Estimate: L** (build the entire backend:
risk scores, caseload assignments, check-in scheduling, attendance alert
thresholds, the page wiring).

### 4.6 Frontend / Dashboards / UI / a11y / i18n / Storybook

**What's real.** All four `/api/dashboard/{student,teacher,parent,admin}`
routes do real Prisma calls via `lib/analytics/dashboard.ts`. Complete UI
component library: `Card`, `Badge`, `ProgressBar`, `Breadcrumb`, `KPICard`,
`AtRiskStudentsList`, `GradeDistributionChart`, `IntegrityMetrics`,
`CommandPalette`, `UserAvatar`, `ProfileCard` — all theme-aware via CSS
custom properties. `A11yProvider` does real localStorage persistence and DOM
class application for high-contrast / font-scale / reduced-motion / 21
themes / 6 accent colors / sidebar opacity. `next-intl` request config is
correct; `en.json` / `es.json` / `ar.json` have **identical 158 deep-key
parity**. Skip links, ARIA landmarks, RTL via `<html dir>` all present.

**What's broken.**
- **None of the persona pages call their dashboard API** (see §2b table).
- Parent dashboard route has duplicated/dead RBAC block referencing two
  different table names (`parentStudentLink` vs `studentParentMap`).
- Sidebar Cmd+K hotkey uses `useState` instead of `useEffect` — globally
  silent.
- Sidebar Messages/Notifications nav badges are static literals
  (`badge: 3`, `badge: 7`).
- `screenReaderMode` toggle exists but `applyA11ySettings` never reads it.
- `LanguageSelector` uses literal `bg-white text-gray-600` Tailwind classes —
  not theme-aware; breaks visually in dark mode.
- Error boundary not localized.
- Storybook coverage ~27% (3 of 11 reusable components have stories). No
  theme/locale decorators.
- Several hardcoded hex colors leak into theme-aware components
  (`GradeDistributionChart.tsx:11-15`, `IntegrityMetrics.tsx:77`).
- Localization is not threaded through `parent`, `profile`, `calendar`,
  `progress-reports`, `accessibility-hub`, `error` pages despite all keys
  being present in the translation files.

**Concrete fixes.**
1. Wire each persona page to its dashboard API (8 pages).
2. Fix Sidebar Cmd+K (1-line bug).
3. Replace static badge counts with `unreadCount` from `/api/messages` and
   `/api/notifications`.
4. Implement or remove `screenReaderMode`.
5. Theme-up `LanguageSelector` and replace literal hex in dashboard charts.
6. Thread `useTranslations` through the 6 unlocalized pages.
7. Add 8 missing Storybook stories + a `withTheme`/`withLocale` decorator.
8. Resolve duplicated RBAC block in parent dashboard route.

### 4.7 Operations (Webhooks / Analytics / Uploads / Health / Queues / CI)

**What's real.** Edge middleware, Prisma singleton with soft-delete and
`withTenant` Proxy, NDJSON Pino-shape logger, env-validation at boot,
`lib/api/response.ts` + `validate.ts` (zod + standard envelopes), perf
helpers (`withCache`, `retryWithBackoff`, `chunk`), Dockerfile (multi-stage,
non-root, standalone), k8s deployment (read-only FS, dropped caps,
seccomp:RuntimeDefault), husky pre-commit, dev seed (single tenant, six
users) and prod seed (no PII, idempotent).

**What's broken.**
- **Uploads have no storage backend** (P0) — bytes read into memory, DB row
  points at `/uploads/${mockKey}` that doesn't exist.
- **Webhook dispatch reads from hardcoded array** (P0) — never queries
  `db.webhook`, no retry, no `failCount` increment, plaintext secrets.
- **No BullMQ workers anywhere** — producers exist; consumers don't.
- **Health check hits paid Anthropic API on every probe** and instantiates
  a fresh `PrismaClient`. Liveness == readiness.
- **CI has no `npm test` / `prisma migrate deploy` / docker build steps**.
  `connected:latest` in k8s is unbuildable from CI.
- **Logger is a shim, not real Pino** — no transport, no async, no PII
  redaction, no request-id correlation via AsyncLocalStorage.
- **`MetricsSnapshot` model exists, no writer** — dashboards recompute
  heavy aggregates inline on every request.
- **Analytics events ingested one-at-a-time** with empty-string tenant
  fallback; in-memory buffer is per-pod with `replicas: 2`.
- **`getEvents` import bug** in `/api/admin/analytics` and
  `/api/analytics/events` (P0).
- **`lib/env.ts`** is custom validator, not Zod. Misses
  `INTERNAL_WEBHOOK_SECRET`, `ANTHROPIC_API_KEY`, `S3_BUCKET`/`CDN_HOST`,
  `OPENAI_API_KEY`. Allows `http://` `NEXTAUTH_URL` in prod.
- **Husky pre-commit** comment claims secret-scan but only runs lint-staged.

**Concrete fixes.**
1. Real S3/R2 adapter for uploads (pre-signed PUT URLs preferred over
   upload-through-server). Add magic-byte sniff. Add antivirus hook.
2. Webhook dispatch: read from DB, encrypt `Webhook.secret` at rest, switch
   to `enqueueWebhook` + worker that retries with backoff and updates
   `failCount` / `lastCalledAt`.
3. Worker entrypoint (`worker.ts`), Dockerfile target, k8s Deployment, BullMQ
   `Worker` classes for each of six queues. Default `attempts`/`backoff` on
   `Queue` instantiation.
4. Split health into `/api/live` (process-only) and `/api/ready` (DB+Redis).
   Cache results 5-10 s. Remove paid AI ping. Reuse Prisma singleton.
5. CI: add `test` job (vitest + pg service container), `migrate` job
   (`prisma migrate deploy --exit-code`), `docker` job (`docker/build-push-action`
   tagged `${{ github.sha }}`), security scans (`npm audit`, gitleaks).
6. Replace logger shim with real `pino` + `pino-http`; add AsyncLocalStorage
   request-id propagation; configure redaction for `authorization`,
   `password`, `email`, `ssn`.
7. Build `lib/jobs/workers/risk.worker.ts` that materializes `MetricsSnapshot`
   nightly; rewrite dashboard reads to query snapshots.
8. Switch `lib/env.ts` to Zod + add missing variables.
9. Husky: actually run secret scan + `tsc --noEmit` (already present in
   `lint-staged` config — wire to commit hook).

---

## 5. The Recommended First Slice

Two reasonable orderings for the rebuild. The recommendation is **#1**.

### Recommended: P0 stabilization pack (1-2 weeks, S/M)

Before any feature work, ship a small bundle that fixes the eight P0 bugs and
removes the dead-code modules. This is the highest-leverage move because:

- It unblocks the `type-check` CI job (which is currently failing on the
  `getEvents` import).
- It eliminates the silent cross-tenant data fusion via the
  `'…-099'` fallback.
- It activates `lib/crypto` and `lib/tenant` — both are already production-grade
  code that just isn't wired in.
- It removes the only AI-hallucination path that writes to the database
  (plagiarism web check).
- It surfaces the real shape of the codebase before we layer features on top.
- It fits in one PR cycle and creates a clean baseline for the slice that
  follows.

**Concrete deliverables for the slice:**

| Deliverable | Files | Effort |
|---|---|---|
| Fix `getEvents` → `getBufferedEvents` (or export alias) | `lib/analytics/track.ts`, `app/api/admin/analytics/route.ts:14`, `app/api/analytics/events/route.ts:12` | XS |
| Replace `session.schoolId ?? '…-099'` everywhere with `requireSchoolId()` from `lib/tenant` | ~6 routes | S |
| Wire `lib/crypto.encrypt`/`decrypt` via Prisma `$use` middleware on `User.mfaSecret`, `Integration.config`, `Webhook.secret` | `lib/db/client.ts`, schema migration | S |
| Fix null-session bugs in messages/discussions (use `requireSession()`) | `app/api/messages/route.ts`, `app/api/discussions/route.ts` | XS |
| Remove plagiarism Claude web check; make composite score = peer score only; document in UI | `lib/integrity/plagiarism.ts`, `app/integrity/page.tsx` | S |
| Rewrite `/api/ai/risk` to pull signals from DB, zod-validate Claude output, persist to `RiskScore`, audit-log access | `app/api/ai/risk/route.ts`, new `lib/risk/signals.ts` | M |
| Wire S3 (or local-fs in dev, R2 in prod) into `/api/uploads`; magic-byte sniff; remove the mock URL | `app/api/uploads/route.ts`, new `lib/storage/s3.ts` | M |
| Wire webhook dispatch to `db.webhook.findMany`; store `secret` encrypted via `lib/crypto`; switch to `enqueueWebhook` + a real `lib/jobs/workers/webhook.worker.ts` | `app/api/webhooks/dispatch/route.ts`, `lib/jobs/workers/webhook.worker.ts`, `Dockerfile` (worker target), `k8s/worker.yaml` | M |
| Add `npm test` job + first vitest run (auth jwt round-trip, RBAC scope escalation, crypto round-trip, withTenant isolation, hmac sign deterministic) | `.github/workflows/ci.yml`, `vitest.config.ts`, `tests/**/*.test.ts` | M |
| Fix Sidebar Cmd+K (`useState` → `useEffect`) | `components/layout/Sidebar.tsx:129` | XS |

**Aggregate**: ~1-2 weeks. Lands a green CI pipeline (with tests), real
storage + crypto + tenancy, and removes the highest-severity hallucination
path. Now we can pick a feature slice.

### Alternative: Auth + persona-1 vertical slice (3-4 weeks, L)

If the goal is to ship a usable product faster than fix the foundation,
the right vertical is **Auth + Student persona end-to-end**:

- All P0 fixes above
- Real `Submission` lifecycle (DRAFT → SUBMITTED → GRADED → RETURNED)
- `/api/submissions/[id]`, `/api/assignments/[id]`, `/api/rubrics`
- Wire `/student` page to `/api/dashboard/student`
- Wire `/courses/[id]` and `/gradebook` to real submissions data
- Notification fanout on `submission.graded`
- SSE `/api/notifications/stream` for real-time
- Wire `/notifications` page

But this skips half the foundation work, and the half it skips
(communication fanout, queue workers, video, integrity UI) bleeds into
every future vertical. Pick this only if there's a hard demo deadline.

---

## 6. Roadmap to "all of it"

If "everything in scope" is the actual goal, here's the rough sequencing:

```
Phase 1 — P0 stabilization (1-2 wk)              ← recommended starting slice
Phase 2 — Tenancy + Auth + Crypto integration (2 wk)
Phase 3 — Storage + Workers + CI test+migrate+image (2 wk)
Phase 4 — Assessment lifecycle + Gradebook + SpeedGrader (4 wk)
Phase 5 — Communication (announcements, fanout, SSE, attachments, upvotes) (3 wk)
Phase 6 — AI: RAG for tutor, structured essay output, real risk, baseline updater (3 wk)
Phase 7 — Library + Writing center + Attendance UI wiring + Counselor backend (4 wk)
Phase 8 — Video (provider integration: pick LiveKit or Zoom+Teams+Meet) (4 wk)
Phase 9 — Analytics rollups (MetricsSnapshot writer, dashboard caching) (1 wk)
Phase 10 — Persona page rewrites (8 pages × 2-3 days) (3 wk)
Phase 11 — i18n threading, Storybook coverage, screen-reader mode (1 wk)
Phase 12 — E2E tests (Playwright), security review, soak test (2 wk)
                                                  ────────
                                          Total: ~25-30 weeks
```

That is on the order of 6-8 months for a single senior engineer working
full-time, or ~3 months for a 3-person team. The estimates above include
test authoring; without tests it would be ~40% faster but not shippable.

---

## 7. What is already shippable

Files / modules that the audit found genuinely production-ready (modulo
adding tests):

- `prisma/schema.prisma` — comprehensive multi-tenant schema.
- `prisma/seed.prod.ts` — clean, no PII, idempotent.
- `lib/auth/jwt.ts` (modulo `alg` validation), `lib/auth/session.ts`
  (modulo `sameSite: 'strict'` for refresh).
- `lib/crypto/encrypt.ts` — once wired.
- `lib/tenant/index.ts` — once wired.
- `lib/rbac/check.ts`, `lib/rbac/permissions.ts` (modulo `tutor` role
  + missing resources).
- `lib/db/client.ts` — Prisma singleton + `withTenant` Proxy.
- `lib/api/response.ts`, `lib/api/validate.ts`.
- `lib/perf/index.ts`.
- `lib/integrity/ai-detection.ts` — six real signal computations.
- `lib/integrity/plagiarism.ts` — peer-similarity layer (web check should
  be removed).
- `lib/analytics/dashboard.ts` — real Prisma rollups (modulo caching).
- `app/api/auth/me/route.ts`, `app/api/auth/logout/route.ts`.
- `app/api/courses/route.ts` (list/create), `app/api/grades/route.ts`.
- `app/api/attendance/route.ts` (the cleanest single route in the audit).
- `app/api/dashboard/{student,teacher,admin}/route.ts`.
- `app/api/ai-detection/analyze/route.ts`, `app/api/ai-detection/report/[id]/route.ts`,
  `app/api/plagiarism/check/route.ts`, `app/api/plagiarism/report/[id]/route.ts`
  (modulo the upstream plagiarism web check fix).
- All UI primitives: `components/ui/{Card,Badge,ProgressBar,Breadcrumb,
  CommandPalette,KPICard,AtRiskStudentsList,GradeDistributionChart,
  IntegrityMetrics,UserAvatar,ProfileCard}`.
- `components/accessibility/A11yProvider.tsx`, `lib/accessibility.ts`.
- `lib/i18n/{config,request}.ts` and `messages/{en,es,ar}.json` with full
  158-key parity.
- `app/layout.tsx`, `app/accessibility-hub/page.tsx`, `app/courses/page.tsx`,
  `app/courses/[id]/page.tsx`, `app/gradebook/page.tsx`, `app/login/page.tsx`,
  `components/layout/Sidebar.tsx` (modulo Cmd+K bug).
- `Dockerfile`, `k8s/deployment.yaml` (modulo liveness/readiness split).
- `middleware.ts`, `middleware/auth.ts` (modulo header-stripping fix).

That's a meaningful skeleton. The rebuild is about wiring what exists,
not rebuilding from zero.
