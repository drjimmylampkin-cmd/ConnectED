# ConnectED — App Analysis

> A snapshot analysis of the ConnectED LMS: what it is, how it's organized, what
> the data model looks like, and what each screen does.

---

## 1. Description

**ConnectED** is a mobile-first, accessibility-first, multi-tenant Learning
Management System (LMS) built for Chicago Public Schools. It is delivered as a
Progressive Web App (Next.js 15 App Router) and supports four primary personas
— **Student**, **Teacher**, **Parent**, and **Admin/Counselor** — plus shared
modules (Live Sessions, Library, Writing Center, Integrity Center).

Headline capabilities:

- **Multi-tenant schools** with per-school RBAC, departments, and academic terms
- **Courses, units, content items, assignments, rubrics, submissions, grades**
- **AI tutoring, AI essay feedback, AI study plans** (Anthropic SDK)
- **Academic integrity**: plagiarism reports + multi-signal AI-text detection
  with per-student writing baselines (perplexity, burstiness, stylometry, TTR)
- **Live video sessions** (internal + Zoom/Teams/Meet) with attendance logs,
  captions, and transcripts
- **Discussion boards** with nested replies, upvotes, and attachments
- **Digital library** + **writing center** with templates and citation styles
- **Analytics**: event stream, risk-score model, KPI metrics snapshots
- **Notifications**, message threads, announcements, gamification (badges)
- **Integrations**: OneRoster, LTI 1.3, Turnitin, Teams/Zoom, SendGrid/Twilio
  (mocked via MSW for local dev)
- **Accessibility**: WCAG 2.2, skip links, ARIA APG patterns, font-scale
  slider, high-contrast, reduced motion, screen-reader mode
- **Localization**: English, Spanish, Arabic (RTL) via `next-intl`
- **Theming**: 3 themes (CPS Classic, Neon Future, Glass) × Light/Dark with
  6 accent presets

---

## 2. Tech Stack

| Layer            | Choice                                                                |
| ---------------- | --------------------------------------------------------------------- |
| Framework        | Next.js 15 (App Router, standalone output) + TypeScript 5.7           |
| Runtime          | Node 22 (Alpine in production)                                        |
| Styling          | Tailwind CSS v4 (`@tailwindcss/postcss`)                              |
| UI primitives    | Radix UI (Tabs, Switch, Slider, Select, Progress, Dialog, ...)        |
| Icons            | Lucide React                                                          |
| i18n             | `next-intl` (en / es / ar with RTL)                                   |
| Database         | PostgreSQL 16+ with `pgvector` and `uuid-ossp` extensions             |
| ORM              | Prisma 5.22                                                           |
| Auth             | JWT (jti hash + refresh) + AES-256-GCM for sensitive fields           |
| Cache / queues   | Redis (ioredis) + BullMQ                                              |
| AI               | `@anthropic-ai/sdk` (+ `openai` SDK as fallback adapter)              |
| Mock data        | `@faker-js/faker` (seeded) + MSW handlers                             |
| Component dev    | Storybook 8 with a11y addon                                           |
| Validation       | Zod                                                                   |
| Container        | Multi-stage Dockerfile → Node 22 Alpine standalone                    |
| Orchestration    | Kubernetes (`k8s/deployment.yaml`, RollingUpdate, PDB, non-root)      |
| CI               | GitHub Actions (`.github/workflows/ci.yml`)                           |
| Hooks            | Husky + lint-staged (secret scan + `tsc --noEmit`)                    |

---

## 3. Repository

- **Remote**: `drjimmylampkin-cmd/connected`
- **Default branch**: `main`
- **This analysis branch**: `claude/analyze-app-docs-DAFYL`
- **Default port**: 5000 (`next dev -H 0.0.0.0`, container `EXPOSE 5000`)

### Top-level layout

```
ConnectED/
├── app/                        Next.js App Router pages + API routes
├── components/                 Reusable UI / layout / dashboard components
├── lib/                        Domain libraries (auth, rbac, ai, integrity, …)
├── middleware/                 Auth middleware module (used by middleware.ts)
├── middleware.ts               Edge middleware: CSRF, auth, CSP, request-id
├── messages/                   en.json / es.json / ar.json (next-intl)
├── prisma/                     schema.prisma, migrations/, seed.ts
├── public/                     manifest.json, icons, sw.js
├── figma/                      Figma plugin + design tokens (Tokens Studio)
├── k8s/                        Deployment, Service, PodDisruptionBudget
├── .github/workflows/ci.yml    CI pipeline
├── .storybook/                 Storybook config
├── Dockerfile                  4-stage build (deps → all-deps → builder → runner)
├── next.config.ts              Standalone output, security headers, /api/v1 alias
└── README.md, replit.md
```

### `app/` route tree

Pages (App Router):

```
/                       → redirect to /student
/login                  Auth
/student                Student dashboard
/teacher                Teacher class list + grading
/parent                 Parent family view
/tutor                  AI tutor (study plan + drills)
/admin                  Admin console
/counselor              Counselor view
/courses, /courses/[id] Course catalog + detail
/calendar               Calendar
/messages               Inbox / threads
/notifications          Notifications center
/discussions            Discussion boards
/gradebook              Gradebook
/speedgrader            SpeedGrader-style grading studio
/progress-reports       Progress reports
/attendance             Attendance
/library                Digital library
/writing-center         Writing center (templates + AI grammar)
/integrity              Academic integrity center
/video                  Video sessions
/live                   Live session viewer (captions + transcript)
/profile                User profile
/accessibility-hub      Theme + a11y settings
```

API routes (under `app/api/`):

```
/api/health                           liveness/readiness probe
/api/auth/{login,logout,refresh,me}   JWT auth
/api/users/[id]
/api/admin/{users,analytics}
/api/courses, /api/courses/[id]
/api/assignments/[id]
/api/grades
/api/attendance
/api/messages, /api/messages/[threadId]
/api/discussions, /api/discussions/[threadId]
/api/notifications
/api/dashboard/{student,teacher,parent,admin}
/api/library/resources
/api/writing/{templates,generate}
/api/video/sessions
/api/uploads
/api/analytics/events
/api/webhooks/dispatch
/api/ai/{tutor,essay,risk}            Anthropic-backed
/api/ai-detection/{analyze,report}    AI-text detection
/api/plagiarism/{check,report}
/api/mock-ai                          Deterministic mock AI for demo mode
```

### `lib/` modules

```
lib/
├── ai/client.ts            Anthropic client wrapper
├── analytics/              Event ingestion + KPI rollups
├── api/                    Shared API helpers (response envelopes, errors)
├── auth/                   JWT, session, login/logout helpers
├── crypto/                 AES-256-GCM (envelope encryption + key rotation)
├── data/generators.ts      Seeded Faker generators (demo mode)
├── db/                     Prisma client singleton
├── env.ts                  Zod-validated env loader
├── i18n/                   next-intl request config + locale list
├── integrity/              ai-detection.ts, plagiarism.ts
├── jobs/                   BullMQ queues / workers
├── logger.ts               Pino-style structured logger
├── mocks/                  MSW handlers + browser worker
├── perf/                   Perf measurement helpers
├── rate-limit.ts           Redis-backed rate limiter
├── rbac/                   Permission model + check()
├── server/                 Server-only utilities
├── tenant/                 Multi-tenant context helpers
└── accessibility.ts        Settings load/save/apply with localStorage
```

---

## 4. Data Model (Prisma → PostgreSQL)

The schema lives at `prisma/schema.prisma` (~1,260 lines). It is multi-tenant
on `schoolId` and uses `gen_random_uuid()` UUIDs everywhere. PostgreSQL
extensions used: `pgvector` (for `ContentEmbedding.embedding vector(1536)`)
and `uuid-ossp`.

### Domain map

```
                ┌──────────┐           ┌────────────┐
                │  School  │──┬───────▶│ Department │
                └─────┬────┘  │        └────────────┘
                      │       │        ┌────────────┐
                      │       └───────▶│AcademicTerm│
                      │                └────────────┘
                      ▼
            ┌────────────────────┐         ┌─────────────────────┐
            │     SchoolUser     │◀────────│        User         │
            └─────────┬──────────┘         └─┬───────┬─────┬─────┘
                      │                      │       │     │
                      ▼                      ▼       ▼     ▼
                ┌──────────┐         AdminProfile  TeacherProfile
                │  Course  │              StudentProfile  ParentProfile
                └────┬─────┘                       │
        ┌───────────┼──────────────┐               ▼
        ▼           ▼              ▼     ┌──────────────────┐
   CourseUnit   Assignment    Enrollment │ StudentParentMap │
        │           │              │     └──────────────────┘
        ▼           ▼              ▼
  ContentItem    Question     AttendanceRecord
        │           │              │
        ▼           ▼              ▼
ContentProgress Submission ───▶ SubmissionResponse
        │                          │
        ▼                          ▼
ContentEmbedding (pgvector) PlagiarismReport / AIDetectionReport
```

### Key entity groupings

#### Tenancy & identity
`School`, `Department`, `AcademicTerm`, `User`, `UserSession`, `SchoolUser`,
`Role`, `Permission`, `RolePermission`, `UserRole`,
`AdminProfile` / `TeacherProfile` / `StudentProfile` / `ParentProfile`,
`StudentParentMap`.

- `User.mfaEnabled` / `mfaSecret` (TOTP, encrypted at rest)
- `UserSession.token` stores hashed JWT `jti` + optional `refreshToken`
- `Role.schoolId = null` → global platform role
- `Permission` is `(resource, action, scope)` — scope ∈ `own | school | global`

#### Courses & content
`Course`, `TeacherCourseMap` (`primary | co-teacher | aide`), `Enrollment`
(enum `ACTIVE | COMPLETED | DROPPED | PENDING | WAITLISTED`), `CourseUnit`,
`ContentItem` (enum `PAGE | VIDEO | AUDIO | FILE | LINK | SCORM | H5P |
QUIZ_EMBED`), `ContentProgress` (`NOT_STARTED | IN_PROGRESS | COMPLETED`).

#### Assessment
`Assignment` (`HOMEWORK | QUIZ | TEST | PROJECT | LAB | DISCUSSION | ESSAY |
EXTRA_CREDIT`), `Rubric`, `Question` (`MULTIPLE_CHOICE | MULTIPLE_SELECT |
TRUE_FALSE | SHORT_ANSWER | ESSAY | FILL_IN | MATCHING | FILE_UPLOAD`),
`Submission` (`DRAFT | SUBMITTED | LATE | GRADED | RETURNED | EXCUSED`),
`SubmissionResponse`. `Submission.aiGradeSuggestion` and `plagiarismScore`
support AI-assisted grading.

#### Communication
`Announcement`, `MessageThread`, `Message`, `Notification`.

#### Analytics & AI
`AnalyticsEvent` (event name + JSON props), `RiskScore` (decimal score +
factor weights + tier `low|medium|high|critical`), `AIConversation` (modes:
`tutor | essay_feedback | study_plan`), `ContentEmbedding` (pgvector 1536-dim).

#### Gamification & paths
`Badge`, `UserAchievement`, `LearningPath`.

#### Integrity (ConnectED's most distinctive subsystem)
- `PlagiarismReport` — similarity %, matched sources, highlighted spans,
  reviewer state.
- `AIDetectionReport` — multi-signal scoring: `perplexityScore`,
  `burstinessScore`, `stylometricScore`, `vocabularyRichnessScore`,
  `sentenceLengthVariance`, `writingHistoryDeviation`. Stores a
  `textHash` (SHA-256), flagged excerpts, explanations, and teacher override.
- `StudentWritingBaseline` — per-student EMA of writing features used to
  detect stylistic drift in future submissions.

#### Live video & attendance
`VideoSession` (`INTERNAL | ZOOM | TEAMS | MEET`; status `SCHEDULED | LIVE |
ENDED | CANCELLED | RECORDING_PROCESSING`), `VideoAttendanceLog`,
`AttendanceRecord` (`PRESENT | ABSENT | LATE | EXCUSED | REMOTE`).

#### Discussions
`DiscussionThread`, `DiscussionReply` (self-referential nested),
`DiscussionUpvote` (unique per `(user, thread)` and `(user, reply)`),
`DiscussionAttachment`.

#### Library & writing
`LibraryResource` (enum 10 types: ebook, journal, dataset, …),
`WritingTemplate` (10 types incl. essay, dissertation, lab report),
`WritingDocument` (citations JSON, version history JSON, AI grammar issues).

#### Ops & integrations
`Integration` (config encrypted application-side), `Webhook` (HMAC secret +
fail counter), `AuditLog` (actor / target / before+after diff),
`MetricsSnapshot` (period-bucketed KPIs: enrollment, GPA, completion,
attendance, AI/plagiarism rates).

---

## 5. Wireframes

ASCII layouts of the primary screens. Sidebar is a fixed left rail on
desktop (≥ lg); on mobile it collapses behind a hamburger and the header
shows a 56 px top bar (`pt-14 lg:pt-0`).

### 5.1 Global shell

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [≡]  ConnectED                                          🔔  🌐 EN  👤    │  ← mobile header
├────────────┬─────────────────────────────────────────────────────────────┤
│            │                                                             │
│  CPS LOGO  │                                                             │
│            │                                                             │
│  ▸ Student │                                                             │
│  ▸ Teacher │              <main id="main-content">                       │
│  ▸ Parent  │                                                             │
│  ▸ Tutor   │            ROUTE-SPECIFIC CONTENT                           │
│  ▸ Live    │                                                             │
│  ─────     │                                                             │
│  Courses   │                                                             │
│  Calendar  │                                                             │
│  Messages  │                                                             │
│  Library   │                                                             │
│  ─────     │                                                             │
│  ☀ ⇄ ☾     │                                                             │
│  EN▾       │                                                             │
│  A11y      │                                                             │
└────────────┴─────────────────────────────────────────────────────────────┘
       Sidebar (240 px)        ↑
       Skip-links above sidebar focus first via Tab
```

### 5.2 `/student` — Student dashboard

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Welcome back, Maya  ·  Period 3 · Algebra II                             │
├─────────────────────────────────┬────────────────────────────────────────┤
│ KPI: GPA  3.62 ↑              │ KPI: Attendance  96% →                  │
├─────────────────────────────────┼────────────────────────────────────────┤
│ KPI: Assignments Due  4        │ KPI: Mastery Goals  7/10 ↑              │
├─────────────────────────────────┴────────────────────────────────────────┤
│ Upcoming                                                                  │
│  ▢ Algebra II — Quiz 5         due Tue       [Start]                     │
│  ▢ Bio — Lab Report            due Thu       [Open]                      │
│  ▢ ELA — Essay draft v2        due Fri       [Open]                      │
├──────────────────────────────────────────────────────────────────────────┤
│ Today's To-do                            Announcements                   │
│  ☐ Read Ch. 7 §3                          📌 School-wide: Picture day    │
│  ☐ Watch lecture clip (12 min)            📣 Algebra II: extra session   │
│  ☐ Practice drills (set B)                📣 Counselor: SAT signups      │
├─────────────────────────────────────────┴────────────────────────────────┤
│ Courses                                                                   │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐                      │
│ │ Algebra II│ │  Biology │ │   ELA    │ │  US Hist │                      │
│ │ ████░ 78 │ │ ██████ 91│ │ ████░ 80 │ │ ███░░ 67 │                      │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘                      │
└──────────────────────────────────────────────────────────────────────────┘
```

### 5.3 `/teacher` — Class + grading studio

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ▼ Algebra II · Period 3                                  [+ New Assign.] │
├──────────────────────────────────────────────────────────────────────────┤
│ Tabs:  Roster | Submissions | Gradebook | Materials | Discussion          │
├──────────────────────────────────────────────────────────────────────────┤
│ Submissions to grade (12)                  Filter: ▼ Late ▼ Ungraded     │
│ ┌────────────────────────────────────────────────────────────────────┐  │
│ │ Maya R.    Quiz 5         92  [Plag 4%]  [AI 12%]   ▶ Grade        │  │
│ │ Jamal T.   Quiz 5         —   [Plag 71%] [AI 88%]   ⚠ Review       │  │
│ │ ...                                                                 │  │
│ └────────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│ ┌──── SpeedGrader pane ──────────────────────────────────────────────┐  │
│ │  Submission preview              │  Rubric                         │  │
│ │                                  │  ▢ Conceptual    /4             │  │
│ │   …student text…                 │  ▢ Process       /4             │  │
│ │                                  │  ▢ Accuracy      /4             │  │
│ │                                  │  Comment: [______________]      │  │
│ │                                  │  [AI suggest] [Save] [Return]   │  │
│ └──────────────────────────────────┴──────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
```

### 5.4 `/parent` — Family view

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Family   ▼ Maya (10) ▾  ▼ Diego (7)                                      │
├────────────────────────────────────────┬─────────────────────────────────┤
│ Grades                                 │ Attendance                      │
│  Algebra II    A-                      │  Sept  ████████████ 96%         │
│  Biology       A                       │  Oct   ██████████░░ 88%         │
│  ELA           B+                      │                                 │
├────────────────────────────────────────┼─────────────────────────────────┤
│ Messages (auto-translate ✓)            │ Announcements                   │
│  Mr. Garcia → "Maya did great…"        │  📌 Conferences Nov 14          │
│  [Show original] [Show translated]     │  📣 Lunch menu update           │
└────────────────────────────────────────┴─────────────────────────────────┘
```

### 5.5 `/tutor` — AI tutor

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Study plan for: Algebra II                              Generated 8:42am │
├──────────────────────────────────────────────────────────────────────────┤
│ Mastery                                                                   │
│  Linear systems       ████████░░  82%                                    │
│  Quadratics           █████░░░░░  53%   ← focus                          │
│  Functions            ███████░░░  74%                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ Today's drills                                                            │
│  1. Factor x² + 5x + 6                                                   │
│     ( ) (x+2)(x+3)   ( ) (x+1)(x+6)   ( ) (x-2)(x-3)                     │
│     [Hint] [Skip]  [Submit]                                              │
└──────────────────────────────────────────────────────────────────────────┘
```

### 5.6 `/live` — Live session viewer

```
┌──────────────────────────────────────────────────────────────────────────┐
│  ●  LIVE  · Algebra II · Mr. Garcia                          12:05 / 45m │
├───────────────────────────────────────┬──────────────────────────────────┤
│                                       │ Transcript                       │
│         VIDEO STAGE                   │  12:01 Mr. G: "Today we…"        │
│                                       │  12:03 Maya:  "Question…"        │
│   ┌──────────── captions ────────┐    │  12:05 Mr. G: "Right, so…"       │
│   │ "…the discriminant is b²-4ac"│    │                                  │
│   └──────────────────────────────┘    │ Participants 24  ·  Hands  2     │
├───────────────────────────────────────┴──────────────────────────────────┤
│  🎤 OFF   📷 OFF   CC ON   ✋ Raise hand   ☎ Join Teams    ⤓ Recording   │
└──────────────────────────────────────────────────────────────────────────┘
```

### 5.7 `/integrity` — Integrity center

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Integrity Center                                                          │
├───────────────┬───────────────┬───────────────┬──────────────────────────┤
│ KPI Plagiarism│ KPI AI flagged│ KPI Reviewed  │ KPI Avg AI prob          │
│   23 / 412    │   18 / 412    │   31 / 41     │   34.2%                  │
├───────────────┴───────────────┴───────────────┴──────────────────────────┤
│ Tabs: Plagiarism | AI Detection                                          │
├──────────────────────────────────────────────────────────────────────────┤
│ Submission     Student   Score  Risk    Status    Action                 │
│ Essay #142     Jamal T.   88%   HIGH    pending   [Review]               │
│ Lab Rep #87    Riya P.    32%   LOW     reviewed  [Open]                 │
│ Essay #155     Sofia M.   71%   HIGH    pending   [Review]               │
├──────────────────────────────────────────────────────────────────────────┤
│ Detail (Essay #142)                                                      │
│  Perplexity   ████░░ 0.41                                                │
│  Burstiness   ██░░░░ 0.18                                                │
│  Stylometry   ████░  0.78                                                │
│  TTR          ████░  0.74                                                │
│  History dev. █████  0.88   ← differs sharply from baseline              │
│  Excerpts:  "It is widely understood that…" (high)                       │
│  Teacher decision: ( ) human  (•) ai  ( ) uncertain   [Save review]      │
└──────────────────────────────────────────────────────────────────────────┘
```

### 5.8 `/accessibility-hub`

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Accessibility & Theme                                                     │
├──────────────────────────────────────────────────────────────────────────┤
│ Theme       ( ) Classic   (•) Neon   ( ) Glass                           │
│ Mode        ( ) Light     (•) Dark   ( ) System                          │
│ Accent      [Blue][Purple][Teal][Rose][Amber][Emerald]                   │
├──────────────────────────────────────────────────────────────────────────┤
│ High contrast       [ OFF |•ON ]                                         │
│ Reduced motion      [•OFF | ON ]                                         │
│ Screen-reader mode  [•OFF | ON ]                                         │
│ Font scale          ─────●──────  (Small ─ Medium ─ Large ─ XL)          │
│ Sidebar opacity     ─────●──────  82%                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ Keyboard shortcuts                                                        │
│  G S → Student     G T → Teacher    G P → Parent    G L → Live           │
│  ?   → Help        /   → Command palette                                 │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Security, ops, and quality

- **Edge middleware** (`middleware.ts`):
  - CSRF origin check on all mutating `/api/*` routes (with allow-list)
  - Auth gate via `middleware/auth.ts`
  - Per-request `x-request-id` correlation
  - Strict CSP with per-request nonce, plus HSTS, `X-Frame-Options: DENY`,
    `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- **Encryption**: AES-256-GCM (`lib/crypto/`) for `User.mfaSecret` and
  `Integration.config`. `ENCRYPTION_KEY_PREVIOUS` enables online key rotation.
- **Rate limiting**: Redis-backed (`lib/rate-limit.ts`).
- **RBAC**: `lib/rbac/` — `permissions.ts` defines `(resource, action, scope)`,
  `check.ts` enforces per-request.
- **Audit log**: `AuditLog` records actor, target, before/after diff, IP, UA.
- **CI**: `.github/workflows/ci.yml`. Husky + lint-staged scans for AWS keys,
  Anthropic keys, and PEM private keys before every commit and runs
  `tsc --noEmit --skipLibCheck` on staged TS files.
- **Container**: read-only root FS, drops all caps, runs as uid 1001,
  `seccompProfile: RuntimeDefault`. Health probe at `/api/health`.
- **API versioning**: `/api/v1/*` is a stable rewrite alias for `/api/*`.

---

## 7. Local development

```bash
# 1. Install
npm install

# 2. Database
createdb connected
export DATABASE_URL=postgresql://localhost/connected
npm run db:push          # apply schema
npm run db:seed          # seed demo data

# 3. Required env (see .env.example)
JWT_SECRET=$(openssl rand -hex 32)
ENCRYPTION_KEY=$(openssl rand -hex 32)
NEXTAUTH_URL=http://localhost:5000

# 4. Run
npm run dev              # app on :5000
npm run storybook        # component lab on :6006

# 5. Quality gates
npm run type-check
npm run lint
```

---

## 8. Notable design decisions

1. **Demo mode** (`NEXT_PUBLIC_DEMO_MODE=true`) swaps real DB queries for
   seeded Faker generators + MSW handlers, so the whole app runs without a DB.
2. **Theming via CSS variables** (`app/globals.css`) rather than a runtime
   theme provider — applied via classes on `<html>` (e.g. `.theme-neon.dark`).
   All settings persist in the `connected-a11y-settings` localStorage key.
3. **Multi-signal AI detection** is intentionally explainable: every score is
   stored separately on `AIDetectionReport` so teachers can see *why* a piece
   was flagged, and `StudentWritingBaseline` provides the per-student baseline
   the report compares against.
4. **`pgvector` embeddings** are stored on `ContentEmbedding` for retrieval
   over course content (semantic search, RAG for the AI tutor).
5. **OneRoster + LTI 1.3** are wired through MSW today; the same handler shape
   is intended to be swapped for real upstream calls in production.
