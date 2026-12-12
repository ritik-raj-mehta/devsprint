# DevSprint — Development Plan

## 1. Overview
**DevSprint — My Developer Journey** is a local-first, offline-capable Personal Preparation Management Platform designed for Ritik Raj Mehta's 16-week (112-day) transition from Game Developer to Full Stack Web Developer / SDE-1 (14 Dec 2026 – 4 Apr 2027).

## 2. Architecture & Tech Stack
- **Frontend:** React 19 / 18 (stable Vite template), TypeScript (`strict: true`), Vite
- **Styling:** Tailwind CSS, custom shadcn/ui-style accessible primitives (Dialog, Sheet, Tabs, Select, Switch, Badge, Card, Button, Input, Progress, Toast/Sonner-style feedback), Lucide React
- **Routing:** React Router (`HashRouter` or `BrowserRouter` with SPA fallback compatible with GitHub Pages — using `BrowserRouter` with `404.html` redirect or `HashRouter`; note: `BrowserRouter` with GitHub Pages `404.html` + `basename` ensures clean nested routes and PWA start_url)
- **State Management:** Zustand (UI state, active timer state, notifications/toasts, settings cache)
- **Persistence:** Dexie.js (IndexedDB) with repository abstractions, schema versioning, safe migrations, idempotent seeding, JSON backup/restore (merge & replace with preview), and CSV/ICS exports
- **Charts & Dates:** Recharts, `date-fns` (timezone-safe YYYY-MM-DD calendar arithmetic for `Asia/Kolkata` and configurable timezones/formats)
- **Forms & Validation:** React Hook Form + Zod
- **PWA:** `vite-plugin-pwa` (Workbox offline shell + precaching, custom SVG/PNG icons, manifest, update prompt)
- **Testing & Quality:** Vitest, React Testing Library, `@playwright/test`, ESLint, Prettier

## 3. Application Routes
- `/` — Dashboard (summary KPIs, streak, today's focus, charts, heatmap, upcoming items)
- `/today` — Daily Planner & Timetable (routine vs study blocks, task CRUD, subtasks, undo, reschedule)
- `/roadmap` — 16-Week Roadmap (4-month overview, expandable months/weeks, timeline, Gantt-style bar view, filters)
- `/dsa` — Striver A2Z DSA Tracker (17 topics / 247 allocation vs 220-250 overall target, problem CRUD, notes, charts)
- `/development` — Web Development Syllabus (18 subjects, expandable checkable topics, confidence, notes)
- `/cs` — CS Fundamentals & System Design (OOP, DBMS, OS, CN, LLD, HLD — 32h target)
- `/revision` — Spaced Repetition System (Day 1/3/7/15 configurable intervals, queue, history)
- `/projects` — Project Tracker (Cook Track, TaskForge, PulseAPI, custom projects, milestones, Kanban)
- `/timer` — Persistent Study Timer (Stopwatch, Pomodoro 25m, 50m Focus, Custom, breaks, manual logs)
- `/analytics` — Study Analytics (actual vs planned, subject breakdown, weekly DSA/tasks, heatmap)
- `/calendar` — Monthly & Weekly Calendar + ICS export
- `/notes` — Markdown Notes (sanitized rendering, tags, categories, linked entities, autosave, export)
- `/resources` — Searchable Learning Resources Library
- `/interviews` — Interview Prep (14 categories Q&A, 8 Machine Coding challenges, Mock Interviews, Readiness Checklist)
- `/jobs` — Job Application Tracker (Kanban & table/cards, 9 statuses, follow-ups, CSV export)
- `/settings` — Preparation Config, Schedule, Theme/Accent, Revision Intervals, Backup/Restore, Data Reset

## 4. Data Models (IndexedDB Tables via Dexie)
1. `settings`: Singleton configuration record (`id: 'default'`)
2. `roadmapDays`: 112 day metadata records (`day-001` .. `day-112`)
3. `tasks`: Predefined roadmap tasks + custom daily tasks (`id`, `dayNumber`, `scheduledDate`, `title`, `category`, `priority`, `status`, `estimatedMinutes`, `actualMinutes`, `subtasks`, `linkedSyllabusIds`, `linkedDsaTopicId`, `linkedProjectId`, `isCustom`, `isRoutine`, etc.)
4. `routineCompletions`: Daily routine activity states keyed by `date + routineId` (kept strictly separate from study calculations)
5. `dsaTopics`: 17 Striver A2Z topic definitions & targets
6. `dsaProblems`: User/seeded problems (`id`, `topicId`, `title`, `url`, `difficulty`, `status`, `attempts`, `timeTakenMinutes`, `bruteForceNotes`, `optimalNotes`, `timeComplexity`, `spaceComplexity`, `cppNotes`, `confidence`, `bookmarked`, `dateAttempted`, `dateSolved`, `needsRevision`)
7. `syllabusTopics`: All Web Dev + CS Fundamentals topics (`id`, `domain`: `'dev' | 'cs'`, `subject`, `title`, `completed`, `confidence`, `notes`, `resourceUrls`, `needsRevision`, `timeSpentMinutes`, `completedAt`)
8. `revisions`: Spaced repetition entries (`id`, `entityType`, `entityId`, `title`, `category`, `stepIndex`, `intervalDays`, `dueDate`, `status`, `confidence`, `notes`, `history`, `createdAt`, `updatedAt`)
9. `projects`: Cook Track, TaskForge, PulseAPI, and custom projects
10. `projectTasks`: Milestones, feature checklists, and Kanban items for projects
11. `studySessions`: Completed/manual study logs (`id`, `date`, `category`, `durationMinutes`, `startedAt`, `endedAt`, `mode`, `taskId`, `notes`)
12. `activeTimer`: Persisted singleton active timer state (`id: 'active'`, `mode`, `status`, `startedAtMs`, `accumulatedMs`, `targetMs`, `category`, `taskId`, `phase`)
13. `notes`: Personal markdown notes with tags, pin, and linked IDs
14. `resources`: Curated + custom learning resources
15. `interviewQuestions`: Categorized Q&A items
16. `machineCoding`: Preloaded + custom machine coding challenges
17. `mockInterviews`: Mock interview logs
18. `readinessChecklist`: 10 interview readiness items
19. `jobApplications`: Job pipeline records

## 5. Design System
- **Theme:** Dark default (`#09090B` background, `#18181B` surface, `#27272A` borders), clean Light mode (`#FAFAFA` / `#FFFFFF`), System auto-detection
- **Accents:** Indigo (`#6366F1`) primary default, plus selectable Blue, Emerald, Violet, Amber presets
- **Semantic Colors:** Emerald/Green (completed), Amber (pending/revision), Red (overdue), Zinc/Slate muted secondary
- **Typography:** Inter / system sans-serif stack, tabular numerals for timers & KPIs
- **Mobile First-Class:** Bottom nav (Home, Today, Roadmap, Timer, More), >=44px touch targets, safe-area padding, zero horizontal overflow across 320px–1920px.

## 6. Conflict & Requirement Resolutions
- **247 Topic Allocation vs 220–250 Target:** Both are tracked transparently — topic targets sum to 247 while the user-editable overall DSA target defaults to 235 (within 220–250) or displays the 220–250 range clearly alongside the 247 topic breakdown.
- **Daily Schedule Study Minutes:** Mon–Fri study blocks total 180 min (90m DSA + 90m Dev/Projects/CS), Sat–Sun total 300 min (90m DSA + 120m Dev/Projects + 90m Projects/CS/Mocks), yielding 25h/week and 400h over 16 weeks.
- **Routine vs Academic Progress:** Gym, Office, Breakfast, Dinner, Sleep are stored in routine slots and never counted in study hours or academic completion metrics.
- **Revision vs Unique DSA Solved:** Completing a revision updates the revision schedule/history without incrementing the count of unique DSA problems solved.
