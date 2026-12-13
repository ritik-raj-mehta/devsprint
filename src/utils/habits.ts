import type { HabitLog, HabitRecord } from '@/types';
import { addDaysToDateStr, diffCalendarDays, getDayOfWeekIndex } from './date';

export function isHabitScheduledOnDate(habit: HabitRecord, dateStr: string): boolean {
  if (habit.archived) return false;
  if (habit.startDate && dateStr < habit.startDate) return false;
  if (habit.frequency === 'daily') return true;
  const dow = getDayOfWeekIndex(dateStr);
  return habit.daysOfWeek.includes(dow);
}

export function calculateHabitStats(
  habit: HabitRecord,
  logs: HabitLog[],
  todayDate: string
): {
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  completionRate30d: number;
} {
  const completedDates = new Set(
    logs.filter((l) => l.habitId === habit.id && l.completed).map((l) => l.date)
  );

  const totalCompletions = completedDates.size;

  // Walk backwards from today (or yesterday if today isn't completed yet) skipping unscheduled weekdays
  let currentStreak = 0;
  let cursor = todayDate;
  if (!completedDates.has(todayDate)) {
    cursor = addDaysToDateStr(todayDate, -1);
  }
  const minDate = habit.startDate || addDaysToDateStr(todayDate, -365);
  for (let steps = 0; steps < 366 && cursor >= minDate; steps++) {
    const scheduled =
      habit.frequency === 'daily' || habit.daysOfWeek.includes(getDayOfWeekIndex(cursor));
    if (!scheduled) {
      cursor = addDaysToDateStr(cursor, -1);
      continue;
    }
    if (completedDates.has(cursor)) {
      currentStreak += 1;
      cursor = addDaysToDateStr(cursor, -1);
    } else {
      break;
    }
  }

  // Longest streak across scheduled dates between first log/startDate and today
  const sortedDates = Array.from(completedDates).sort();
  let longestStreak = 0;
  if (sortedDates.length > 0) {
    let run = 0;
    const scanStart = sortedDates[0];
    const totalSpan = Math.min(730, Math.max(0, diffCalendarDays(scanStart, todayDate)));
    for (let i = 0; i <= totalSpan; i++) {
      const d = addDaysToDateStr(scanStart, i);
      const scheduled =
        habit.frequency === 'daily' || habit.daysOfWeek.includes(getDayOfWeekIndex(d));
      if (!scheduled) continue;
      if (completedDates.has(d)) {
        run += 1;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 0;
      }
    }
  }

  // 30-day completion rate on scheduled days
  let scheduled30 = 0;
  let done30 = 0;
  for (let i = 0; i < 30; i++) {
    const d = addDaysToDateStr(todayDate, -i);
    if (habit.startDate && d < habit.startDate) break;
    const scheduled =
      habit.frequency === 'daily' || habit.daysOfWeek.includes(getDayOfWeekIndex(d));
    if (!scheduled) continue;
    scheduled30 += 1;
    if (completedDates.has(d)) done30 += 1;
  }
  const completionRate30d = scheduled30 > 0 ? Math.round((done30 / scheduled30) * 100) : 0;

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    totalCompletions,
    completionRate30d,
  };
}
