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

## Theme System
- **3 built-in themes**: CPS Classic, Neon Future (PlayStation/gaming), Glass (iOS)
- **Dark/Light mode**: Toggle in sidebar + Accessibility Hub; supports System preference
- **Accent colors**: 6 presets (Blue, Purple, Teal, Rose, Amber, Emerald)
- **Card styles**: Flat, Elevated, Frosted (glass blur)
- **Sidebar opacity**: Adjustable 50-100%
- **CSS architecture**: Theme variants defined as CSS custom properties (`--t-*`) in `app/globals.css`, applied via classes on `<html>` (e.g., `.theme-neon.dark`)
- **Settings persistence**: All theme/a11y settings stored in `connected-a11y-settings` localStorage key
- **High-contrast override**: Works on top of any theme combination

## Key Files
- `app/layout.tsx` — Root layout with NextIntlClientProvider, A11yProvider, Sidebar
- `app/student/page.tsx` — Student dashboard with to-do list
- `app/teacher/page.tsx` — Teacher view with grading studio
- `app/parent/page.tsx` — Parent Family View with student switcher
- `app/tutor/page.tsx` — AI tutor with study plan and drills
- `app/live/page.tsx` — Live session viewer with captions/transcript
- `app/accessibility-hub/page.tsx` — Theme picker + accessibility settings hub
- `app/api/mock-ai/route.ts` — Mock AI API (study-plan, drills, translate, transcript, asl)
- `lib/data/generators.ts` — Faker generators for all mock data
- `lib/mocks/handlers.ts` — MSW handlers (OneRoster, LTI, Turnitin, Teams, Zoom, etc.)
- `lib/accessibility.ts` — Theme + A11y settings types, load/save/apply with localStorage
- `lib/i18n/` — next-intl configuration
- `messages/en|es|ar.json` — Translation files
- `app/globals.css` — Theme CSS variables for all 6 variants (3 themes × light/dark)

## Components
- `components/ui/Card.tsx` — Theme-aware card with dynamic shadow, blur, radius
- `components/ui/Badge.tsx` — Theme-aware badge with dark mode support
- `components/ui/ProgressBar.tsx` — Theme-aware progress bar (Radix)
- `components/layout/Sidebar.tsx` — Theme-aware sidebar with dark toggle + theme link
- `components/accessibility/A11yProvider.tsx` — React context for all settings

## Accessibility
- Skip links, ARIA landmarks, keyboard navigation
- High contrast mode, font scale (4 levels), reduced motion
- Screen reader optimized mode
- Dark/Light/System color scheme with proper contrast
- All settings persisted in localStorage via Accessibility Hub

## Deployment
Configured as autoscale deployment: `npm run build` / `npm run start`
