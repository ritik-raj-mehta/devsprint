import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/app/layouts/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

const DailyPlannerPage = lazy(() =>
  import('@/features/daily-planner/DailyPlannerPage').then((m) => ({
    default: m.DailyPlannerPage,
  }))
);
const RoadmapPage = lazy(() =>
  import('@/features/roadmap/RoadmapPage').then((m) => ({ default: m.RoadmapPage }))
);
const DsaPage = lazy(() =>
  import('@/features/dsa/DsaPage').then((m) => ({ default: m.DsaPage }))
);
const SyllabusTrackerPage = lazy(() =>
  import('@/features/development/SyllabusTrackerPage').then((m) => ({
    default: m.SyllabusTrackerPage,
  }))
);
const RevisionPage = lazy(() =>
  import('@/features/revision/RevisionPage').then((m) => ({ default: m.RevisionPage }))
);
const ProjectsPage = lazy(() =>
  import('@/features/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const StudyTimerPage = lazy(() =>
  import('@/features/study-timer/StudyTimerPage').then((m) => ({ default: m.StudyTimerPage }))
);
const AnalyticsPage = lazy(() =>
  import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const CalendarPage = lazy(() =>
  import('@/features/calendar/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const NotesPage = lazy(() =>
  import('@/features/notes/NotesPage').then((m) => ({ default: m.NotesPage }))
);
const ResourcesPage = lazy(() =>
  import('@/features/resources/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);
const InterviewsPage = lazy(() =>
  import('@/features/interviews/InterviewsPage').then((m) => ({ default: m.InterviewsPage }))
);
const JobsPage = lazy(() =>
  import('@/features/job-applications/JobsPage').then((m) => ({ default: m.JobsPage }))
);
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const HabitsPage = lazy(() =>
  import('@/features/habits/HabitsPage').then((m) => ({ default: m.HabitsPage }))
);
const AllTopicsPage = lazy(() =>
  import('@/features/topics/AllTopicsPage').then((m) => ({ default: m.AllTopicsPage }))
);

function RouteLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-text-secondary">
      Loading module...
    </div>
  );
}

// Compute router basename from Vite BASE_URL so both root "/" and GitHub Pages "/devsprint/" work cleanly
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export function AppRouter() {
  return (
    <BrowserRouter basename={basename === '/' ? undefined : basename}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="today"
            element={
              <Suspense fallback={<RouteLoader />}>
                <DailyPlannerPage />
              </Suspense>
            }
          />
          <Route
            path="habits"
            element={
              <Suspense fallback={<RouteLoader />}>
                <HabitsPage />
              </Suspense>
            }
          />
          <Route
            path="roadmap"
            element={
              <Suspense fallback={<RouteLoader />}>
                <RoadmapPage />
              </Suspense>
            }
          />
          <Route
            path="topics"
            element={
              <Suspense fallback={<RouteLoader />}>
                <AllTopicsPage />
              </Suspense>
            }
          />
          <Route
            path="dsa"
            element={
              <Suspense fallback={<RouteLoader />}>
                <DsaPage />
              </Suspense>
            }
          />
          <Route
            path="development"
            element={
              <Suspense fallback={<RouteLoader />}>
                <SyllabusTrackerPage domain="dev" />
              </Suspense>
            }
          />
          <Route
            path="cs"
            element={
              <Suspense fallback={<RouteLoader />}>
                <SyllabusTrackerPage domain="cs" />
              </Suspense>
            }
          />
          <Route
            path="revision"
            element={
              <Suspense fallback={<RouteLoader />}>
                <RevisionPage />
              </Suspense>
            }
          />
          <Route
            path="projects"
            element={
              <Suspense fallback={<RouteLoader />}>
                <ProjectsPage />
              </Suspense>
            }
          />
          <Route
            path="timer"
            element={
              <Suspense fallback={<RouteLoader />}>
                <StudyTimerPage />
              </Suspense>
            }
          />
          <Route
            path="analytics"
            element={
              <Suspense fallback={<RouteLoader />}>
                <AnalyticsPage />
              </Suspense>
            }
          />
          <Route
            path="calendar"
            element={
              <Suspense fallback={<RouteLoader />}>
                <CalendarPage />
              </Suspense>
            }
          />
          <Route
            path="notes"
            element={
              <Suspense fallback={<RouteLoader />}>
                <NotesPage />
              </Suspense>
            }
          />
          <Route
            path="resources"
            element={
              <Suspense fallback={<RouteLoader />}>
                <ResourcesPage />
              </Suspense>
            }
          />
          <Route
            path="interviews"
            element={
              <Suspense fallback={<RouteLoader />}>
                <InterviewsPage />
              </Suspense>
            }
          />
          <Route
            path="jobs"
            element={
              <Suspense fallback={<RouteLoader />}>
                <JobsPage />
              </Suspense>
            }
          />
          <Route
            path="settings"
            element={
              <Suspense fallback={<RouteLoader />}>
                <SettingsPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
