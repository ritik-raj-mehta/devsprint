import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import {
  useBacklogCutoffDate,
  useJobApplications,
  useMockInterviews,
  useProjects,
  useRevisions,
  useSettings,
  useStudySessions,
  useTasks,
} from '@/hooks/useAppData';
import {
  addDaysToDateStr,
  formatDateDisplay,
  getMonthCalendarCells,
  getWeekDatesContaining,
} from '@/utils/date';
import { buildIcsContent, downloadFile, tasksToIcsEvents } from '@/utils/export';
import { isTaskBacklogOverdue } from '@/utils/progress';
import { Badge, Button, Card, PageHeader } from '@/components/ui';

const MONTH_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function CalendarPage() {
  const navigate = useNavigate();
  const settings = useSettings();
  const tasks = useTasks();
  const sessions = useStudySessions();
  const revisions = useRevisions();
  const projects = useProjects();
  const mockInterviews = useMockInterviews();
  const jobs = useJobApplications();

  const { today, backlogCutoffDate } = useBacklogCutoffDate(settings.timezone);
  const [view, setView] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState(
    today >= settings.startDate && today <= settings.endDate ? today : settings.startDate
  );

  const [cursorYear, cursorMonth] = cursorDate.split('-').map(Number); // 1-based month

  const cells = useMemo(() => {
    if (view === 'month') {
      return getMonthCalendarCells(cursorYear, cursorMonth - 1);
    }
    return getWeekDatesContaining(cursorDate).map((date) => ({
      date,
      inCurrentMonth: true,
    }));
  }, [view, cursorYear, cursorMonth, cursorDate]);

  const dateIndicators = useMemo(() => {
    const map = new Map<
      string,
      {
        planned: number;
        completed: number;
        overdue: number;
        minutes: number;
        revisions: number;
        mocks: number;
        interviews: number;
        deadlines: string[];
      }
    >();

    const ensure = (d: string) => {
      let item = map.get(d);
      if (!item) {
        item = {
          planned: 0,
          completed: 0,
          overdue: 0,
          minutes: 0,
          revisions: 0,
          mocks: 0,
          interviews: 0,
          deadlines: [],
        };
        map.set(d, item);
      }
      return item;
    };

    for (const t of tasks) {
      const e = ensure(t.scheduledDate);
      e.planned += 1;
      if (t.status === 'completed') e.completed += 1;
      else if (isTaskBacklogOverdue(t, backlogCutoffDate)) e.overdue += 1;
    }

    for (const s of sessions) {
      ensure(s.date).minutes += s.durationMinutes;
    }

    for (const r of revisions) {
      if (r.status === 'pending') ensure(r.dueDate).revisions += 1;
    }

    for (const m of mockInterviews) {
      ensure(m.date).mocks += 1;
    }

    for (const j of jobs) {
      if (j.interviewDate) ensure(j.interviewDate).interviews += 1;
    }

    for (const p of projects) {
      if (p.enabled && p.deadline) ensure(p.deadline).deadlines.push(p.name);
    }

    return map;
  }, [tasks, sessions, revisions, mockInterviews, jobs, projects, backlogCutoffDate]);

  const stepPeriod = (dir: -1 | 1) => {
    if (view === 'week') {
      setCursorDate(addDaysToDateStr(cursorDate, dir * 7));
      return;
    }
    const d = new Date(Date.UTC(cursorYear, cursorMonth - 1 + dir, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    setCursorDate(`${y}-${m}-01`);
  };

  const handleExportIcs = () => {
    const visibleDates = new Set(cells.map((c) => c.date));
    const visibleTasks = tasks.filter((t) => visibleDates.has(t.scheduledDate));
    const events = tasksToIcsEvents(visibleTasks, settings);
    for (const m of mockInterviews) {
      if (visibleDates.has(m.date)) {
        events.push({
          uid: m.id,
          date: m.date,
          startTime: '16:00',
          endTime: '17:00',
          summary: `Mock Interview: ${m.type}`,
        });
      }
    }
    const ics = buildIcsContent(events);
    downloadFile(ics, `devsprint-schedule-${cursorYear}-${String(cursorMonth).padStart(2, '0')}.ics`, 'text/calendar;charset=utf-8;');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Preparation Calendar"
        subtitle="Click any date to jump straight into its Daily Planner"
        actions={
          <>
            <Button
              size="sm"
              variant={view === 'month' ? 'primary' : 'outline'}
              onClick={() => setView('month')}
            >
              Monthly
            </Button>
            <Button
              size="sm"
              variant={view === 'week' ? 'primary' : 'outline'}
              onClick={() => setView('week')}
            >
              Weekly
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportIcs}>
              <Download className="h-3.5 w-3.5" />
              <span>Export ICS</span>
            </Button>
          </>
        }
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Button size="icon" variant="outline" onClick={() => stepPeriod(-1)} aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="text-base font-bold text-text-primary min-w-[160px] text-center">
              {MONTH_LABELS[cursorMonth - 1]} {cursorYear}
            </h2>
            <Button size="icon" variant="outline" onClick={() => stepPeriod(1)} aria-label="Next">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <Button size="sm" variant="ghost" onClick={() => setCursorDate(today)}>
              Jump to Today
            </Button>
            <Badge variant="success">Completed</Badge>
            <Badge variant="accent">Planned</Badge>
            <Badge variant="warning">Revision</Badge>
            <Badge variant="danger">Overdue</Badge>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-text-muted pb-2">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {cells.map((cell) => {
            const info = dateIndicators.get(cell.date);
            const isToday = cell.date === today;
            const dayNum = cell.date.slice(8, 10);
            return (
              <button
                key={cell.date}
                type="button"
                onClick={() => navigate(`/today?date=${cell.date}`)}
                className={`min-h-[76px] sm:min-h-[96px] rounded-lg border p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors ${
                  isToday
                    ? 'border-accent bg-accent-soft/50'
                    : cell.inCurrentMonth
                      ? 'border-border bg-bg hover:bg-bg-elevated/60'
                      : 'border-border-subtle bg-bg/40 opacity-50'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      isToday ? 'text-accent' : 'text-text-primary'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {info && info.minutes > 0 && (
                    <span className="hidden sm:inline text-[10px] text-emerald-500 font-medium">
                      {info.minutes}m
                    </span>
                  )}
                </div>

                {info && (
                  <div className="space-y-0.5 text-[10px]">
                    {info.planned > 0 && (
                      <div className="truncate rounded px-1 py-0.5 bg-bg-surface text-text-secondary">
                        {info.completed}/{info.planned} tasks
                      </div>
                    )}
                    {info.overdue > 0 && (
                      <div className="truncate rounded px-1 py-0.5 bg-red-500/15 text-red-400">
                        {info.overdue} overdue
                      </div>
                    )}
                    {info.revisions > 0 && (
                      <div className="truncate rounded px-1 py-0.5 bg-amber-500/15 text-amber-400">
                        {info.revisions} rev
                      </div>
                    )}
                    {(info.mocks > 0 || info.interviews > 0) && (
                      <div className="truncate rounded px-1 py-0.5 bg-accent-soft text-accent">
                        {info.mocks + info.interviews} interview
                      </div>
                    )}
                    {info.deadlines.map((dl) => (
                      <div
                        key={dl}
                        className="truncate rounded px-1 py-0.5 bg-emerald-500/15 text-emerald-400"
                      >
                        Due: {dl}
                      </div>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs text-text-muted">
          Roadmap range: {formatDateDisplay(settings.startDate, settings.dateFormat)} –{' '}
          {formatDateDisplay(settings.endDate, settings.dateFormat)}
        </p>
      </Card>
    </div>
  );
}
