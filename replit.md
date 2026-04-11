# ConnectED — Chicago Public Schools LMS

## Overview
Mobile-first PWA Learning Management System for Chicago Public Schools. Built with Next.js App Router, TypeScript, Tailwind CSS v4, and Radix UI.

## Architecture
- **Framework**: Next.js 15 (App Router), server components + client components
- **Styling**: Tailwind CSS v4 via @tailwindcss/postcss
- **UI Primitives**: Radix UI (Tabs, Switch, Slider, Select, Progress, etc.)
- **Localization**: next-intl with en/es/ar locales, RTL support for Arabic
- **Mock Data**: @faker-js/faker (seeded) + MSW handlers
- **Components**: Storybook 8 with a11y addon
- **Port**: 5000 (dev server binds to 0.0.0.0)

## Key Files
- `app/layout.tsx` — Root layout with NextIntlClientProvider, A11yProvider, Sidebar
- `app/student/page.tsx` — Student dashboard with to-do list
- `app/teacher/page.tsx` — Teacher view with grading studio
- `app/parent/page.tsx` — Parent Family View with student switcher
- `app/tutor/page.tsx` — AI tutor with study plan and drills
- `app/live/page.tsx` — Live session viewer with captions/transcript
- `app/accessibility-hub/page.tsx` — Accessibility settings hub
- `app/api/mock-ai/route.ts` — Mock AI API (study-plan, drills, translate, transcript, asl)
- `lib/data/generators.ts` — Faker generators for all mock data
- `lib/mocks/handlers.ts` — MSW handlers (OneRoster, LTI, Turnitin, Teams, Zoom, etc.)
- `lib/accessibility.ts` — A11y settings load/save/apply with localStorage
- `lib/i18n/` — next-intl configuration
- `messages/en|es|ar.json` — Translation files

## Accessibility
- Skip links, ARIA landmarks, keyboard navigation
- High contrast mode, font scale (4 levels), reduced motion
- Screen reader optimized mode
- All settings persisted in localStorage via Accessibility Hub

## Deployment
Configured as static deployment: `npm run build` → `dist` output
