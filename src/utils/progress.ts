import type {
  DsaProblem,
  ProjectRecord,
  ProjectTask,
  StudyCategory,
  StudySession,
  StudyTask,
  SyllabusTopic,
  UserSettings,
} from '@/types';
import {
  addDaysToDateStr,
  diffCalendarDays,
  isValidISODate,
  isWeekendDate,
  resolveAttributionDateForTask,
} from './date';

export interface PreparationTimelineState {
  phase: 'upcoming' | 'active' | 'completed';
  currentDay: number; // 0 before start, 1..totalDays during, totalDays after
  currentWeek: number; // 0 before start, 1..16 during
  currentMonth: number; // 0 before start, 1..4 during
  daysUntilStart: number;
  daysRemaining: number;
  daysPastEnd: number;
}

export function getPreparationTimelineState(
  todayDate: string,
  settings: UserSettings
): PreparationTimelineState {
  const diffFromStart = diffCalendarDays(settings.startDate, todayDate);
  const totalDays = Math.max(1, settings.totalDays);

  if (diffFromStart < 0) {
    return {
      phase: 'upcoming',
      currentDay: 0,
      currentWeek: 0,
      currentMonth: 0,
      daysUntilStart: Math.abs(diffFromStart),
      daysRemaining: totalDays,
      daysPastEnd: 0,
    };
  }

  const dayNum = diffFromStart + 1;
  if (dayNum > totalDays) {
    const totalWeeks = Math.ceil(totalDays / 7);
    const totalMonths = Math.ceil(totalWeeks / 4);
    return {
      phase: 'completed',
      currentDay: totalDays,
      currentWeek: totalWeeks,
      currentMonth: totalMonths,
      daysUntilStart: 0,
      daysRemaining: 0,
      daysPastEnd: dayNum - totalDays,
    };
  }

  const currentWeek = Math.min(16, Math.ceil(dayNum / 7));
  const currentMonth = Math.min(4, Math.ceil(currentWeek / 4));
  return {
    phase: 'active',
    currentDay: dayNum,
    currentWeek,
    currentMonth,
    daysUntilStart: 0,
    daysRemaining: totalDays - dayNum + 1,
    daysPastEnd: 0,
  };
}

export function isDsaProblemCountedAsSolved(problem: DsaProblem): boolean {
  return (
    problem.status === 'Solved' ||
    problem.status === 'Mastered' ||
    problem.status === 'Needs Revision'
  );
}

export function isTaskBacklogOverdue(task: StudyTask, backlogCutoffDate: string): boolean {
  return (
    task.scheduledDate < backlogCutoffDate &&
    (task.status === 'pending' || task.status === 'in_progress' || task.status === 'postponed')
  );
}

export function calculateStudyStreaks(
  sessions: StudySession[],
  tasks: StudyTask[],
  todayDate: string,
  timezone = 'Asia/Kolkata'
): { currentStreak: number; longestStreak: number } {
  const activeDates = new Set<string>();
  for (const s of sessions) {
    if (s.durationMinutes > 0) activeDates.add(s.date);
  }
  for (const t of tasks) {
    if (t.status === 'completed' && t.completedAt) {
      const completedDate = isValidISODate(t.completedAt)
        ? t.completedAt
        : resolveAttributionDateForTask(t.scheduledDate, timezone, t.completedAt);
      if (isValidISODate(completedDate)) {
        activeDates.add(completedDate);
      }
    }
  }

  if (activeDates.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Current streak: consecutive days ending today (or yesterday if today has not started yet)
  let currentStreak = 0;
  let cursor = activeDates.has(todayDate) ? todayDate : addDaysToDateStr(todayDate, -1);
  while (activeDates.has(cursor)) {
    currentStreak++;
    cursor = addDaysToDateStr(cursor, -1);
  }

  // Longest streak across all recorded dates
  const sorted = Array.from(activeDates).sort();
  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (diffCalendarDays(sorted[i - 1], sorted[i]) === 1) {
      running++;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  return { currentStreak, longestStreak };
}

export function getPlannedMinutesForDate(dateStr: string, settings: UserSettings): number {
  return isWeekendDate(dateStr) ? settings.weekendStudyMinutes : settings.weekdayStudyMinutes;
}

export function calculateTotalPlannedHours(settings: UserSettings): number {
  let totalMinutes = 0;
  for (let i = 0; i < settings.totalDays; i++) {
    const dateStr = addDaysToDateStr(settings.startDate, i);
    totalMinutes += getPlannedMinutesForDate(dateStr, settings);
  }
  return Math.round(totalMinutes / 60);
}

export function calculateTotalCompletedStudyHours(sessions: StudySession[]): number {
  const totalMinutes = sessions.reduce((acc, s) => acc + Math.max(0, s.durationMinutes), 0);
  return Math.round((totalMinutes / 60) * 10) / 10;
}

export function calculateRoadmapCompletion(tasks: StudyTask[]): {
  total: number;
  completed: number;
  percentage: number;
} {
  const roadmapTasks = tasks.filter((t) => t.dayNumber !== null);
  const completed = roadmapTasks.filter((t) => t.status === 'completed').length;
  const total = roadmapTasks.length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percentage };
}

export function calculateSyllabusProgress(
  topics: SyllabusTopic[],
  domain?: 'dev' | 'cs'
): { total: number; completed: number; percentage: number } {
  const filtered = domain ? topics.filter((t) => t.domain === domain) : topics;
  const completed = filtered.filter((t) => t.completed).length;
  const total = filtered.length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percentage };
}

export function calculateProjectsProgress(
  projects: ProjectRecord[],
  projectTasks: ProjectTask[]
): { totalTasks: number; completedTasks: number; percentage: number } {
  const enabledProjectIds = new Set(projects.filter((p) => p.enabled).map((p) => p.id));
  const relevantTasks = projectTasks.filter((pt) => enabledProjectIds.has(pt.projectId));
  const completedTasks = relevantTasks.filter((pt) => pt.completed || pt.stage === 'done').length;
  const totalTasks = relevantTasks.length;
  const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  return { totalTasks, completedTasks, percentage };
}

export function getStudyDistributionByCategory(
  sessions: StudySession[]
): Record<StudyCategory, number> {
  const totals: Record<StudyCategory, number> = {
    DSA: 0,
    Development: 0,
    Project: 0,
    CS: 0,
    Interview: 0,
    Career: 0,
  };
  for (const s of sessions) {
    totals[s.category] = (totals[s.category] || 0) + Math.max(0, s.durationMinutes);
  }
  return totals;
}
