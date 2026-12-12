# DevSprint — My Developer Journey

**DevSprint** is a local-first, offline-capable personal productivity and interview preparation web application designed for a 16-week (112-day) transition into Full Stack Web Development and Software Development Engineer (SDE-1) roles.

---

## Overview

DevSprint organizes a structured four-month preparation roadmap (**14 December 2026 – 4 April 2027**, editable from Settings) into daily study schedules, a 112-day curriculum, a Striver A2Z DSA tracker in C++, Web Development and CS Fundamentals syllabi, spaced-repetition revisions, portfolio project boards, a persistent study timer, real analytics, Markdown notes, interview prep, and a job application pipeline.

---

## Key Features

- **Dashboard**: Real-time preparation day (`Day X / 112`), week (`Week X / 16`), month (`Month X / 4`), pre-start upcoming countdown, post-end continuous mode, streaks, daily progress, upcoming milestones, overdue queue, Recharts weekly/distribution charts, and a 16-week GitHub-style study activity heatmap.
- **Daily Planner & Timetable**: Preloaded weekday (180 min study) and weekend (300 min study) schedules keeping gym, office, meals, and sleep strictly separated from study-hour calculations; custom task CRUD, subtasks, rescheduling, move-unfinished, undo completion toast, and day reset confirmation.
- **16-Week (112-Day) Roadmap**: 4-month expandable overview, 7-day weekly view, filtered daily task view, timeline view, and interactive Gantt view across all 112 pre-seeded days.
- **Striver A2Z DSA Tracker (C++)**: Tracks 17 topic allocations (248 topic slots alongside the 220–250 selected problem target), full problem logging (brute-force/optimal notes, time/space complexity, C++ notes, confidence, bookmarks), difficulty/velocity charts, and CSV export.
- **Web Development & CS Fundamentals Trackers**: 18 Web Dev subjects and 6 CS Fundamentals subjects (OOP 5h, DBMS 7h, OS 5h, CN 5h, LLD 5h, HLD 5h = 32h total) linked by stable IDs to roadmap tasks.
- **Spaced Repetition Revision System**: Configurable intervals (default `Day 1 → 3 → 7 → 15`), duplicate prevention, overdue/today/upcoming queues, revision history, and cycle resets without inflating unique DSA solved counts.
- **Portfolio Projects Tracker**: Pre-seeded **Cook Track** (Weeks 5–8), **TaskForge** (Weeks 9–15 flagship), and optional **PulseAPI** (disabled by default), plus custom projects, milestones, checklists, and drag-and-drop Kanban boards.
- **Persistent Study Timer**: Timestamp-accurate Stopwatch, 25m Pomodoro, 50m Focus, Custom durations, Short/Long breaks, task linking, manual session logs, optional Web Audio chime/browser notifications, and CSV export.
- **Study Analytics & Calendar**: Recharts dashboards powered exclusively by stored user records, plus Monthly/Weekly Calendar with `.ics` ICS export.
- **Notes, Resources, Interview Prep & Job Tracker**: Autosaving sanitized Markdown notes, 23 curated resources, 14-category interview Q&A bank, 8 Machine Coding challenges, Mock Interview tracker (5+ target), 10-item Readiness Checklist, and Job Application pipeline (Kanban + Cards + CSV export).
- **Offline-First PWA & Backup/Restore**: IndexedDB via Dexie.js, JSON backup export/import with Zod validation, preview, Merge/Replace options, CSV/ICS exports, and installable PWA manifest & service worker.

---

## Technology Stack

- **Frontend:** React 19, TypeScript (`strict: true`), Vite
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Routing & State:** React Router, Zustand
- **Persistence & Validation:** Dexie.js (IndexedDB), React Hook Form, Zod
- **Charts, Dates & Markdown:** Recharts, `date-fns`, `marked`, `DOMPurify`
- **PWA & Testing:** `vite-plugin-pwa` (Workbox), Vitest, React Testing Library, `fake-indexeddb`, Playwright, ESLint, Prettier

---

## Architecture

```text
src/
├── app/            # Router (AppRouter) & responsive AppLayout
├── components/     # Reusable UI primitives, Navigation (Sidebar, TopBar, BottomNav), Charts, Shared dialogs
├── constants/      # Schedule templates, month definitions, theme presets
├── data/           # Pure seed datasets (112-day roadmap, 17 DSA topics, Web/CS syllabi, Projects, Resources)
├── database/       # Dexie schema (DevSprintDB) & idempotent seed logic
├── features/       # Feature-sliced pages (Dashboard, Daily Planner, Roadmap, DSA, Dev/CS, Revision, Projects, Timer, Analytics, Calendar, Notes, Resources, Interviews, Jobs, Settings)
├── hooks/          # Reactive Dexie liveQuery hooks
├── repositories/   # IndexedDB CRUD abstractions
├── services/       # Business services (settings start-date shifting, spaced repetition, JSON backup/restore)
├── stores/         # Zustand stores (UI/toast/PWA state, timestamp-accurate timer store)
├── styles/         # Dark/Light/Accent CSS variables & Tailwind styles
├── types/          # Strict TypeScript domain models
└── utils/          # Timezone-safe date math, progress calculators, CSV/ICS exporters
```

---

## Installation & Development Commands

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Type-check with TypeScript (strict mode)
npm run typecheck

# Lint codebase
npm run lint

# Run unit & integration tests (Vitest + fake-indexeddb)
npm test

# Build production bundle
npm run build

# Preview production build locally
npm run preview

# Run end-to-end tests (Playwright)
npx playwright install chromium
npm run test:e2e
```

---

## Deployment (GitHub Pages)

The repository includes `.github/workflows/deploy.yml` configured for GitHub Pages:

1. Push the repository to GitHub on the `main` branch (`devsprint` recommended).
2. In GitHub **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The workflow runs `typecheck`, `lint`, `test`, builds with `VITE_BASE_PATH=/<repo-name>/`, and deploys `dist/` with `404.html` SPA redirect support and scoped PWA manifest/service worker assets.

---

## Mobile Installation Instructions (PWA)

### Android (Chrome / Edge)
1. Open the hosted DevSprint URL in Chrome.
2. Tap the **Install App** banner (or Chrome menu `⋮` → **Add to Home screen / Install app**).
3. Launch DevSprint from your home screen in standalone mode.

### iPhone / iPad (Safari)
1. Open the hosted DevSprint URL in Safari.
2. Tap the **Share** button (`□↑`).
3. Select **Add to Home Screen** and tap **Add**.

---

## Backup, Restore & Cross-Device Cloud Sync

DevSprint runs with **no custom backend server** and stores your working data locally in IndexedDB. You can sync across desktop, mobile, or any browser in two ways:

### Option A — Private GitHub Gist Cloud Sync (With Credentials)
1. Generate a GitHub Personal Access Token (`gist` scope / Gists read & write).
2. Open **Settings & Backup → Cloud Sync (Private GitHub Gist)** on your laptop or phone, enter your token and an optional **Encryption Passphrase** (client-side AES-256-GCM encryption), and click **Connect & Detect Gist**.
3. Click **Push Local → Cloud** (or the **Sync** button in the top bar) on one device, and **Pull Cloud → Preview** (or enable **Auto-pull & merge on app open**) on any other device. Your token is stored only in that browser's `localStorage` and never committed or exported.

### Option B — Manual JSON File Transfer
- **Export:** Go to **Settings & Backup → Export JSON Backup** to download `devsprint-backup-YYYY-MM-DD.json`.
- **Transfer to another device:** Send the `.json` file to your phone/laptop, open **Settings & Backup → Import JSON Backup**, review the preview summary, choose **Merge** (non-destructive) or **Replace**, and confirm.
- **CSV / Calendar Exports:** Export study sessions, DSA problems, or job applications as CSV, or export Calendar views as `.ics`.

---

## Data Storage & Known Limitations

- **No Automatic Cloud Sync:** Local IndexedDB data stays per browser/device profile and does not automatically sync across devices; use JSON backup export/import to transfer progress.
- **Browser Eviction Risk:** Clearing browser site data deletes local progress unless backed up. Use the **Request Persistent Storage** button in Settings and export regular JSON backups.
- **Mobile Background Timer Alerts:** Elapsed study duration is computed accurately from persisted wall-clock timestamps even across refreshes or tab throttling; however, browser audio chimes or web notifications may not fire while a mobile OS completely suspends or closes the browser tab.
- **Striver A2Z Scope:** The DSA tracker ships with the 17 curated topic targets (248 slots alongside the 220–250 overall goal) and links to `takeuforward.org`; individual problem URLs/descriptions are not scraped and can be added manually as you solve problems.
