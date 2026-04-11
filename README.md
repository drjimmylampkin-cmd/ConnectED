# ConnectED — Chicago Public Schools LMS

A mobile-first, accessibility-first Learning Management System prototype for Chicago Public Schools, built as a Progressive Web App.

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI primitives (Tabs, Switch, Slider, Select, Progress, Dialog, etc.)
- **Icons**: Lucide React
- **Localization**: next-intl (English, Spanish, Arabic with RTL support)
- **Mock Data**: @faker-js/faker for deterministic generators
- **API Mocking**: MSW (Mock Service Worker) for OneRoster, LTI, Turnitin, Teams/Zoom, SendGrid/Twilio
- **Component Dev**: Storybook 8 with a11y addon
- **PWA**: Web App Manifest for installability

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server (port 5000)
npm run dev

# Start Storybook (port 6006)
npm run storybook

# Build for production
npm run build
```

## Pages

| Route | Role | Description |
|-------|------|-------------|
| `/student` | Student | Dashboard with stats, upcoming assignments, to-do list, announcements, course cards |
| `/teacher` | Teacher | Class selector, submission list, grading studio with Turnitin scores, student roster |
| `/parent` | Parent | Family View with student switcher, grades, attendance, message threads with auto-translate |
| `/tutor` | Tutor | AI-recommended study plan with mastery bars, interactive practice drills |
| `/live` | All | Live session viewer with captions, transcript panel, mic/camera/CC controls, Teams/Zoom links |
| `/accessibility-hub` | All | Accessibility settings: high contrast, font scale, reduced motion, screen reader mode, keyboard guide |

## Accessibility (WCAG 2.2)

- **Skip links**: "Skip to main content" and "Skip to navigation" focus links
- **ARIA landmarks**: `role="main"`, `role="navigation"`, `aria-label` on all sections
- **ARIA APG patterns**: Radix UI components follow APG (tabs, switches, sliders, radio groups)
- **Keyboard navigation**: Full tab order, arrow key support in tabs/radio groups
- **Screen reader labels**: `aria-label`, `aria-labelledby`, `aria-live` for dynamic content
- **High contrast mode**: Toggle in Accessibility Hub, persisted in localStorage
- **Font scale**: 4-step slider (Small → Extra Large), applied globally
- **Reduced motion**: Disables animations when toggled
- **Captions/Transcripts**: Live session page has real-time captions overlay and transcript panel

All settings are persisted in localStorage via the Accessibility Hub.

## Localization

- **Languages**: English (en), Spanish (es), Arabic (ar)
- **RTL support**: Arabic locale sets `dir="rtl"` on `<html>`
- **Language selector**: Available in sidebar and mobile header
- **Auto-translate**: Message threads store both original and translated content; toggle to view either
- **Implementation**: next-intl with server-side locale detection via cookies

## Mock Data & API

### Faker Generators (`lib/data/generators.ts`)

Deterministic generators (seeded) for:
- Students, Teachers, Courses, Assignments, Announcements
- To-do items, Live sessions, Drill questions, Study plans
- Message threads with translated content

### MSW Handlers (`lib/mocks/handlers.ts`)

Mock API endpoints for integration simulation:
- `GET /api/oneroster/classes` — OneRoster class listing
- `GET /api/oneroster/enrollments` — OneRoster enrollments
- `GET /api/oneroster/users/:id` — OneRoster user lookup
- `POST /api/lti/launch` — LTI 1.3 launch simulation
- `POST /api/turnitin/check` — Turnitin similarity check
- `POST /api/teams/meeting` — Microsoft Teams meeting creation
- `POST /api/zoom/meeting` — Zoom meeting creation
- `POST /api/notifications/email` — SendGrid email notification
- `POST /api/notifications/sms` — Twilio SMS notification
- `GET /api/courses`, `GET /api/assignments`, `GET /api/grades`, etc.

### Mock AI Route (`/api/mock-ai`)

`GET /api/mock-ai?type=<type>` returns deterministic JSON:

| Type | Description |
|------|-------------|
| `study-plan` | AI-generated study plan with priorities, activities, mastery targets |
| `drills` | Practice drill questions with options, answers, hints |
| `translate` | Translation pairs with confidence scores |
| `transcript` | Session transcript segments with timestamps and speakers |
| `asl` | ASL placeholder with video URL and confidence score |

`POST /api/mock-ai` accepts `{ type, text, targetLocale }` for translation requests.

## Storybook

```bash
npm run storybook
```

Component stories with a11y addon:
- `UI/Badge` — All badge variants
- `UI/Card` — Card with header/content sections
- `UI/ProgressBar` — Progress bars with labels and colors

## Project Structure

```
app/
  layout.tsx              # Root layout with i18n, a11y, sidebar
  page.tsx                # Redirect to /student
  student/page.tsx        # Student dashboard + to-do
  teacher/page.tsx        # Teacher class list + grading studio
  parent/page.tsx         # Family view + student switcher
  tutor/page.tsx          # AI study plan + practice drills
  live/page.tsx           # Live sessions with captions/transcript
  accessibility-hub/page.tsx  # Accessibility settings
  api/mock-ai/route.ts    # Mock AI API endpoint
  globals.css             # Tailwind + custom properties
components/
  accessibility/
    A11yProvider.tsx       # Context for a11y settings
  layout/
    Sidebar.tsx           # Responsive sidebar navigation
    LanguageSelector.tsx  # Locale switcher (Radix Select)
  ui/
    Badge.tsx             # Status badge component
    Card.tsx              # Card container
    ProgressBar.tsx       # Radix progress bar
    *.stories.tsx         # Storybook stories
lib/
  accessibility.ts        # Settings load/save/apply
  i18n/
    config.ts             # Locale list, RTL detection
    request.ts            # next-intl server config
  data/
    generators.ts         # Faker data generators
  mocks/
    handlers.ts           # MSW request handlers
    browser.ts            # MSW browser worker setup
messages/
  en.json                 # English translations
  es.json                 # Spanish translations
  ar.json                 # Arabic translations (RTL)
public/
  manifest.json           # PWA manifest
.storybook/
  main.ts                 # Storybook config
  preview.ts              # Global decorators + a11y
```
