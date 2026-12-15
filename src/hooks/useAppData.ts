import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS } from '@/constants';
import { db } from '@/database/db';
import { getBacklogCutoffDate, getTodayInTimezone } from '@/utils/date';
import { useLiveQuery } from './useLiveQuery';

export function useSettings() {
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  return settings ?? DEFAULT_SETTINGS;
}

export function useRoadmapDays() {
  return useLiveQuery(() => db.roadmapDays.orderBy('dayNumber').toArray(), []) ?? [];
}

export function useTasks() {
  return useLiveQuery(() => db.tasks.toArray(), []) ?? [];
}

export function useDsaTopics() {
  return useLiveQuery(() => db.dsaTopics.orderBy('order').toArray(), []) ?? [];
}

export function useDsaProblems() {
  return useLiveQuery(() => db.dsaProblems.toArray(), []) ?? [];
}

export function useSyllabusTopics() {
  return useLiveQuery(() => db.syllabusTopics.toArray(), []) ?? [];
}

export function useRevisions() {
  return useLiveQuery(() => db.revisions.toArray(), []) ?? [];
}

export function useProjects() {
  return useLiveQuery(() => db.projects.toArray(), []) ?? [];
}

export function useProjectTasks() {
  return useLiveQuery(() => db.projectTasks.toArray(), []) ?? [];
}

export function useStudySessions() {
  return useLiveQuery(() => db.studySessions.toArray(), []) ?? [];
}

export function useNotes() {
  return useLiveQuery(() => db.notes.toArray(), []) ?? [];
}

export function useResources() {
  return useLiveQuery(() => db.resources.toArray(), []) ?? [];
}

export function useJobApplications() {
  return useLiveQuery(() => db.jobApplications.toArray(), []) ?? [];
}

export function useMockInterviews() {
  return useLiveQuery(() => db.mockInterviews.toArray(), []) ?? [];
}

export function useMachineCoding() {
  return useLiveQuery(() => db.machineCoding.toArray(), []) ?? [];
}

export function useReadinessChecklist() {
  return useLiveQuery(() => db.readinessChecklist.toArray(), []) ?? [];
}

export function useInterviewQuestions() {
  return useLiveQuery(() => db.interviewQuestions.toArray(), []) ?? [];
}

export function useHabits() {
  return useLiveQuery(() => db.habits.toArray(), []) ?? [];
}

export function useHabitLogs() {
  return useLiveQuery(() => db.habitLogs.toArray(), []) ?? [];
}

export function useBacklogCutoffDate(timezone: string): {
  today: string;
  backlogCutoffDate: string;
  isBeforeBacklogCutoff: boolean;
} {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => setNowMs(Date.now());
    const id = setInterval(refresh, 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const dt = new Date(nowMs);
  const today = getTodayInTimezone(timezone);
  const backlogCutoffDate = getBacklogCutoffDate(timezone, dt);
  return {
    today,
    backlogCutoffDate,
    isBeforeBacklogCutoff: backlogCutoffDate < today,
  };
}
