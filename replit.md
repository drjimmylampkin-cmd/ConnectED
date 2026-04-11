# ConnectED — Chicago Public Schools LMS

## Overview

A Learning Management System (LMS) for Chicago Public Schools built as a React + Vite single-page application.

## Architecture

- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- **Routing**: React Router v7
- **Icons**: Lucide React
- **Data**: Mock data in `src/data/mockData.ts` (no backend)
- **Port**: 5000 (dev server binds to 0.0.0.0:5000)

## Project Structure

```
src/
  data/
    mockData.ts       # All mock LMS data (users, courses, assignments, grades, announcements)
  components/
    Layout.tsx        # Sidebar navigation + top header layout
  pages/
    Dashboard.tsx     # Home dashboard with stats, upcoming assignments, announcements
    Courses.tsx       # Course grid view
    CourseDetail.tsx  # Individual course detail page
    Assignments.tsx   # Assignment list with filters
    Grades.tsx        # Grade summary and detailed grade view
    Announcements.tsx # District/school/course announcements
  App.tsx             # BrowserRouter + Routes
  main.tsx            # React entry point
  index.css           # Tailwind base styles
```

## Workflows

- **Start application**: `npm run dev` on port 5000 (webview)

## Deployment

Configured as a **static** deployment:
- Build: `npm run build`
- Public dir: `dist`

## Key Features

- Responsive sidebar navigation with CPS blue branding (#003087)
- Student dashboard with stats, upcoming work, and announcements
- Course browser with progress bars and grade tracking
- Assignment management with status filters (pending/submitted/graded/missing)
- Grade overview with letter grade calculations
- Announcement feed filtered by type (district/school/course)
