import { useMemo } from 'react';
import type { StudySession, StudyTask } from '@/types';
import { addDaysToDateStr, formatDateDisplay } from '@/utils/date';
import type { DateFormatOption } from '@/types';
import { cn } from '@/utils/cn';

export function StudyHeatmap({
  startDate,
  totalDays,
  sessions,
  tasks,
  dateFormat,
}: {
  startDate: string;
  totalDays: number;
  sessions: StudySession[];
  tasks: StudyTask[];
  dateFormat: DateFormatOption;
}) {
  const { weeks, maxMinutes } = useMemo(() => {
    const dayMap = new Map<string, { minutes: number; completedTasks: number }>();

    for (const s of sessions) {
      const cur = dayMap.get(s.date) ?? { minutes: 0, completedTasks: 0 };
      cur.minutes += s.durationMinutes;
      dayMap.set(s.date, cur);
    }

    for (const t of tasks) {
      if (t.status === 'completed') {
        const cur = dayMap.get(t.scheduledDate) ?? { minutes: 0, completedTasks: 0 };
        cur.completedTasks += 1;
        dayMap.set(t.scheduledDate, cur);
      }
    }

    let maxMins = 60;
    const cols: { date: string; minutes: number; completedTasks: number; dayNum: number }[][] = [];
    const totalWeeks = Math.max(1, Math.ceil(totalDays / 7));

    for (let w = 0; w < totalWeeks; w++) {
      const col: { date: string; minutes: number; completedTasks: number; dayNum: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const dayIdx = w * 7 + d;
        if (dayIdx >= totalDays) break;
        const date = addDaysToDateStr(startDate, dayIdx);
        const stat = dayMap.get(date) ?? { minutes: 0, completedTasks: 0 };
        const effective = stat.minutes + stat.completedTasks * 30;
        if (effective > maxMins) maxMins = effective;
        col.push({ date, ...stat, dayNum: dayIdx + 1 });
      }
      cols.push(col);
    }
    return { weeks: cols, maxMinutes: maxMins };
  }, [startDate, totalDays, sessions, tasks]);

  const getLevelClass = (minutes: number, completedTasks: number) => {
    const score = minutes + completedTasks * 30;
    if (score === 0) return 'bg-bg-elevated border-border-subtle';
    const ratio = score / maxMinutes;
    if (ratio < 0.25) return 'bg-emerald-900/60 border-emerald-700/50 dark:bg-emerald-950';
    if (ratio < 0.5) return 'bg-emerald-700/75 border-emerald-600/60';
    if (ratio < 0.75) return 'bg-emerald-500/85 border-emerald-400/60';
    return 'bg-emerald-400 border-emerald-300';
  };

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5 min-w-max">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((cell) => (
                <div
                  key={cell.date}
                  title={`Day ${cell.dayNum} (${formatDateDisplay(cell.date, dateFormat)}): ${cell.minutes}m studied, ${cell.completedTasks} tasks completed`}
                  className={cn(
                    'h-4 w-4 sm:h-4.5 sm:w-4.5 rounded-[3px] border transition-transform hover:scale-110',
                    getLevelClass(cell.minutes, cell.completedTasks)
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between text-[11px] text-text-muted">
        <span>16-Week Sprint Activity (Day 1 → Day {totalDays})</span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          <span className="h-3 w-3 rounded-[2px] bg-bg-elevated border border-border-subtle" />
          <span className="h-3 w-3 rounded-[2px] bg-emerald-900/60" />
          <span className="h-3 w-3 rounded-[2px] bg-emerald-700/75" />
          <span className="h-3 w-3 rounded-[2px] bg-emerald-500/85" />
          <span className="h-3 w-3 rounded-[2px] bg-emerald-400" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
