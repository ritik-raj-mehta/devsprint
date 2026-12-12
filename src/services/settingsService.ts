import { DEFAULT_SETTINGS } from '@/constants';
import { db } from '@/database/db';
import type { UserSettings } from '@/types';
import { addDaysToDateStr, diffCalendarDays, getDayOfWeekName } from '@/utils/date';

export const settingsService = {
  async getSettings(): Promise<UserSettings> {
    const existing = await db.settings.get('default');
    return existing ?? DEFAULT_SETTINGS;
  },

  /**
   * Updates user settings. If `startDate` changes, shifts all roadmap day dates
   * and roadmap tasks cleanly without losing completed tasks, actual hours, or notes.
   */
  async updateSettings(patch: Partial<UserSettings>): Promise<UserSettings> {
    const current = await this.getSettings();
    const nextStartDate = patch.startDate ?? current.startDate;
    const nextTotalDays = Math.max(1, patch.totalDays ?? current.totalDays);
    const nextEndDate =
      patch.endDate && patch.startDate === current.startDate
        ? patch.endDate
        : addDaysToDateStr(nextStartDate, nextTotalDays - 1);

    const updated: UserSettings = {
      ...current,
      ...patch,
      id: 'default',
      startDate: nextStartDate,
      totalDays: nextTotalDays,
      endDate: nextEndDate,
      updatedAt: new Date().toISOString(),
    };

    const startDelta = diffCalendarDays(current.startDate, nextStartDate);

    await db.transaction('rw', [db.settings, db.roadmapDays, db.tasks], async () => {
      await db.settings.put(updated);

      if (startDelta !== 0) {
        const days = await db.roadmapDays.toArray();
        const shiftedDays = days.map((d) => {
          const newDate = addDaysToDateStr(nextStartDate, d.dayNumber - 1);
          return {
            ...d,
            date: newDate,
            dayOfWeek: getDayOfWeekName(newDate),
          };
        });
        await db.roadmapDays.bulkPut(shiftedDays);

        const tasks = await db.tasks.toArray();
        const shiftedTasks = tasks.map((t) => {
          if (t.dayNumber === null) return t;
          return {
            ...t,
            scheduledDate: addDaysToDateStr(t.scheduledDate, startDelta),
            originalDate: addDaysToDateStr(t.originalDate, startDelta),
            updatedAt: new Date().toISOString(),
          };
        });
        await db.tasks.bulkPut(shiftedTasks);
      }
    });

    // Apply immediate theme & accent side effects
    applyThemeToDocument(updated.theme, updated.accentColor);
    return updated;
  },
};

export function applyThemeToDocument(theme: UserSettings['theme'], accent: UserSettings['accentColor']): void {
  if (typeof document === 'undefined') return;
  try {
    localStorage.setItem('devsprint-theme', theme);
    localStorage.setItem('devsprint-accent', accent);
  } catch {
    // Ignore storage quota errors
  }

  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;

  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(resolved);
  document.documentElement.setAttribute('data-accent', accent);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#09090B' : '#FAFAFA');
  }
}
