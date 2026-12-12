import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Filter,
  Search,
} from 'lucide-react';
import { MONTH_DEFINITIONS, STUDY_CATEGORIES } from '@/constants';
import { useRoadmapDays, useSettings, useStudySessions, useTasks } from '@/hooks/useAppData';
import { taskRepository } from '@/repositories';
import type { StudyCategory, TaskPriority, TaskStatus } from '@/types';
import { formatDateDisplay, getTodayInTimezone } from '@/utils/date';
import { getPlannedMinutesForDate } from '@/utils/progress';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  ProgressBar,
  Select,
} from '@/components/ui';

type RoadmapViewMode = 'overview' | 'week' | 'daily' | 'timeline' | 'gantt';
type StatusTab = 'all' | 'completed' | 'pending' | 'overdue';

export function RoadmapPage() {
  const navigate = useNavigate();
  const settings = useSettings();
  const roadmapDays = useRoadmapDays();
  const tasks = useTasks();
  const sessions = useStudySessions();

  const today = getTodayInTimezone(settings.timezone);

  const [viewMode, setViewMode] = useState<RoadmapViewMode>('overview');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<StudyCategory | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [expandedMonths, setExpandedMonths] = useState<Record<number, boolean>>({
    1: true,
    2: false,
    3: false,
    4: false,
  });
  const [selectedWeek, setSelectedWeek] = useState<number>(1);

  const tasksByDayNumber = useMemo(() => {
    const map = new Map<number, typeof tasks>();
    for (const t of tasks) {
      if (t.dayNumber !== null) {
        const list = map.get(t.dayNumber) ?? [];
        list.push(t);
        map.set(t.dayNumber, list);
      }
    }
    return map;
  }, [tasks]);

  const sessionMinutesByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      map.set(s.date, (map.get(s.date) ?? 0) + s.durationMinutes);
    }
    return map;
  }, [sessions]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks
      .filter((t) => t.dayNumber !== null)
      .filter((t) => {
        if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (statusTab === 'completed' && t.status !== 'completed') return false;
        if (
          statusTab === 'pending' &&
          t.status !== 'pending' &&
          t.status !== 'in_progress'
        )
          return false;
        if (
          statusTab === 'overdue' &&
          !(
            t.scheduledDate < today &&
            (t.status === 'pending' || t.status === 'in_progress' || t.status === 'postponed')
          )
        )
          return false;
        if (
          q &&
          !t.title.toLowerCase().includes(q) &&
          !t.description.toLowerCase().includes(q) &&
          !t.subtopics.some((s) => s.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.dayNumber ?? 0) - (b.dayNumber ?? 0));
  }, [tasks, categoryFilter, priorityFilter, statusTab, searchQuery, today]);

  const weekSummaries = useMemo(() => {
    return Array.from({ length: 16 }, (_, idx) => {
      const weekNum = idx + 1;
      const days = roadmapDays.filter((d) => d.weekNumber === weekNum);
      const dayNums = new Set(days.map((d) => d.dayNumber));
      const weekTasks = tasks.filter((t) => t.dayNumber !== null && dayNums.has(t.dayNumber));
      const completed = weekTasks.filter((t) => t.status === 'completed').length;
      const plannedHours = Math.round(
        days.reduce((acc, d) => acc + getPlannedMinutesForDate(d.date, settings), 0) / 60
      );
      const actualMinutes = days.reduce(
        (acc, d) => acc + (sessionMinutesByDate.get(d.date) ?? 0),
        0
      );
      const actualHours = Math.round((actualMinutes / 60) * 10) / 10;
      const startDate = days[0]?.date ?? '';
      const endDate = days[days.length - 1]?.date ?? '';
      const status =
        weekTasks.length > 0 && completed === weekTasks.length
          ? 'Completed'
          : endDate && endDate < today && completed < weekTasks.length
            ? 'Needs Catch-up'
            : startDate <= today && today <= endDate
              ? 'Active Week'
              : 'Upcoming';
      const monthNumber = Math.min(4, Math.ceil(weekNum / 4));
      return {
        weekNum,
        monthNumber,
        days,
        startDate,
        endDate,
        totalTasks: weekTasks.length,
        completedTasks: completed,
        percentage: weekTasks.length ? Math.round((completed / weekTasks.length) * 100) : 0,
        plannedHours,
        actualHours,
        status,
        milestone: days.find((d) => d.milestoneNote)?.milestoneNote ?? days.find((d) => d.practicalProject)?.practicalProject ?? '',
      };
    });
  }, [roadmapDays, tasks, settings, sessionMinutesByDate, today]);

  const monthSummaries = useMemo(() => {
    return MONTH_DEFINITIONS.map((m) => {
      const weeks = weekSummaries.filter((w) => w.monthNumber === m.monthNumber);
      const totalTasks = weeks.reduce((acc, w) => acc + w.totalTasks, 0);
      const completedTasks = weeks.reduce((acc, w) => acc + w.completedTasks, 0);
      const plannedHours = weeks.reduce((acc, w) => acc + w.plannedHours, 0);
      const actualHours = Math.round(weeks.reduce((acc, w) => acc + w.actualHours, 0) * 10) / 10;
      const startDate = weeks[0]?.startDate ?? '';
      const endDate = weeks[weeks.length - 1]?.endDate ?? '';
      const percentage = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
      const status =
        totalTasks > 0 && completedTasks === totalTasks
          ? 'Completed'
          : startDate <= today && today <= endDate
            ? 'In Progress'
            : endDate < today
              ? 'Behind'
              : 'Upcoming';
      return {
        ...m,
        weeks,
        startDate,
        endDate,
        totalTasks,
        completedTasks,
        percentage,
        plannedHours,
        actualHours,
        status,
      };
    });
  }, [weekSummaries, today]);

  const toggleTaskQuick = async (id: string, current: TaskStatus) => {
    await taskRepository.setTaskStatus(id, current === 'completed' ? 'pending' : 'completed');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="16-Week Preparation Roadmap"
        subtitle={`All ${roadmapDays.length} days (${formatDateDisplay(settings.startDate, settings.dateFormat)} – ${formatDateDisplay(settings.endDate, settings.dateFormat)})`}
      />

      {/* View Switcher & Status Tabs */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'overview', label: '4-Month Overview' },
              { id: 'week', label: 'Week-wise (7 Days)' },
              { id: 'daily', label: 'Daily Tasks' },
              { id: 'timeline', label: 'Timeline' },
              { id: 'gantt', label: 'Gantt View' },
            ] as { id: RoadmapViewMode; label: string }[]
          ).map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={viewMode === tab.id ? 'primary' : 'outline'}
              onClick={() => setViewMode(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All Tasks' },
              { id: 'completed', label: 'Completed' },
              { id: 'pending', label: 'Pending' },
              { id: 'overdue', label: 'Overdue' },
            ] as { id: StatusTab; label: string }[]
          ).map((st) => (
            <Button
              key={st.id}
              size="sm"
              variant={statusTab === st.id ? 'secondary' : 'ghost'}
              onClick={() => {
                setStatusTab(st.id);
                if (st.id !== 'all' && viewMode === 'overview') {
                  setViewMode('daily');
                }
              }}
            >
              {st.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Search & Filters */}
      <Card className="p-3 sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value && viewMode === 'overview') setViewMode('daily');
              }}
              placeholder="Search any day, topic, or subtopic..."
              className="pl-9"
            />
          </div>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as StudyCategory | 'all')}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {STUDY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
        </div>
      </Card>

      {/* OVERVIEW: 4 Expandable Months & Weeks */}
      {viewMode === 'overview' && (
        <div className="space-y-4">
          {monthSummaries.map((m) => {
            const expanded = expandedMonths[m.monthNumber] ?? false;
            return (
              <Card key={m.monthNumber}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedMonths((prev) => ({
                      ...prev,
                      [m.monthNumber]: !expanded,
                    }))
                  }
                  className="flex w-full flex-col gap-3 p-4 sm:p-5 text-left hover:bg-bg-elevated/40 transition-colors rounded-xl"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      {expanded ? (
                        <ChevronDown className="mt-0.5 h-5 w-5 text-text-secondary shrink-0" />
                      ) : (
                        <ChevronRight className="mt-0.5 h-5 w-5 text-text-secondary shrink-0" />
                      )}
                      <div>
                        <h2 className="text-base font-semibold text-text-primary">{m.title}</h2>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {formatDateDisplay(m.startDate, settings.dateFormat)} –{' '}
                          {formatDateDisplay(m.endDate, settings.dateFormat)} · {m.dsaTargetRange}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={m.status === 'Completed' ? 'success' : 'accent'}>
                        {m.status}
                      </Badge>
                      <Badge variant="outline">
                        {m.completedTasks}/{m.totalTasks} tasks ({m.percentage}%)
                      </Badge>
                      <Badge variant="outline">
                        {m.actualHours}h / {m.plannedHours}h
                      </Badge>
                    </div>
                  </div>

                  <div className="pl-7 space-y-1.5">
                    <ProgressBar value={m.percentage} />
                    <p className="text-xs text-text-muted">Milestone: {m.milestone}</p>
                  </div>
                </button>

                {expanded && (
                  <CardContent className="border-t border-border pt-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {m.weeks.map((w) => (
                        <div
                          key={w.weekNum}
                          className="rounded-xl border border-border bg-bg p-4 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-text-primary">
                                Week {w.weekNum}
                              </span>
                              <Badge
                                variant={
                                  w.status === 'Completed'
                                    ? 'success'
                                    : w.status === 'Active Week'
                                      ? 'accent'
                                      : w.status === 'Needs Catch-up'
                                        ? 'danger'
                                        : 'outline'
                                }
                              >
                                {w.status}
                              </Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-text-muted">
                              {formatDateDisplay(w.startDate, settings.dateFormat)} –{' '}
                              {formatDateDisplay(w.endDate, settings.dateFormat)}
                            </p>
                            {w.milestone && (
                              <p className="mt-2 text-xs text-text-secondary">
                                Focus/Project: {w.milestone}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-text-secondary">
                              <span>
                                {w.completedTasks}/{w.totalTasks} tasks ({w.percentage}%)
                              </span>
                              <span>
                                {w.actualHours}h / {w.plannedHours}h
                              </span>
                            </div>
                            <ProgressBar value={w.percentage} />
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full mt-1"
                              onClick={() => {
                                setSelectedWeek(w.weekNum);
                                setViewMode('week');
                              }}
                            >
                              Open 7-Day Week {w.weekNum}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* WEEK VIEW: 7-Day Detail */}
      {viewMode === 'week' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: 16 }, (_, idx) => idx + 1).map((w) => (
              <Button
                key={w}
                size="sm"
                variant={selectedWeek === w ? 'primary' : 'outline'}
                onClick={() => setSelectedWeek(w)}
              >
                W{w}
              </Button>
            ))}
          </div>

          {(() => {
            const summary = weekSummaries.find((w) => w.weekNum === selectedWeek);
            if (!summary) return null;
            return (
              <div className="space-y-3">
                <Card className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-text-primary">
                        Week {summary.weekNum} ({formatDateDisplay(summary.startDate, settings.dateFormat)} –{' '}
                        {formatDateDisplay(summary.endDate, settings.dateFormat)})
                      </h2>
                      <p className="text-xs text-text-secondary">
                        {summary.completedTasks}/{summary.totalTasks} tasks completed ·{' '}
                        {summary.actualHours}h / {summary.plannedHours}h study hours
                      </p>
                    </div>
                    <Badge variant="accent">{summary.percentage}%</Badge>
                  </div>
                </Card>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {summary.days.map((day) => {
                    const dayTasks = tasksByDayNumber.get(day.dayNumber) ?? [];
                    const done = dayTasks.filter((t) => t.status === 'completed').length;
                    return (
                      <Card key={day.id} className="p-4 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => navigate(`/today?date=${day.date}`)}
                              className="text-left text-sm font-semibold text-accent hover:underline"
                            >
                              Day {day.dayNumber} · {day.dayOfWeek} (
                              {formatDateDisplay(day.date, settings.dateFormat)})
                            </button>
                            <Badge variant={done === dayTasks.length ? 'success' : 'outline'}>
                              {done}/{dayTasks.length}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-text-secondary">{day.focusSummary}</p>
                          <div className="mt-3 space-y-2">
                            {dayTasks.map((t) => (
                              <div
                                key={t.id}
                                className="flex items-start justify-between gap-2 rounded-lg border border-border bg-bg p-2.5 text-xs"
                              >
                                <label className="flex items-start gap-2 cursor-pointer min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={t.status === 'completed'}
                                    onChange={() => toggleTaskQuick(t.id, t.status)}
                                    className="mt-0.5 h-4 w-4 rounded accent-emerald-500 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <span
                                      className={`font-medium block ${
                                        t.status === 'completed'
                                          ? 'line-through text-text-muted'
                                          : 'text-text-primary'
                                      }`}
                                    >
                                      {t.title}
                                    </span>
                                    <span className="text-[11px] text-text-muted">
                                      {t.category} · {t.estimatedMinutes}m
                                    </span>
                                  </div>
                                </label>
                              </div>
                            ))}
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/today?date=${day.date}`)}
                        >
                          Open Day {day.dayNumber} in Daily Planner
                        </Button>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* DAILY TASK VIEW (Filtered Search Results) */}
      {viewMode === 'daily' && (
        <div className="space-y-3">
          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={<Filter className="h-6 w-6" />}
              title="No matching roadmap tasks"
              description="Try clearing your search or status/category filters."
            />
          ) : (
            filteredTasks.map((t) => (
              <Card key={t.id} className="p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={t.status === 'completed'}
                      onChange={() => toggleTaskQuick(t.id, t.status)}
                      aria-label={`Complete ${t.title}`}
                      className="mt-1 h-4 w-4 rounded accent-emerald-500 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">Day {t.dayNumber}</Badge>
                        <Badge variant="accent">{t.category}</Badge>
                        <Badge variant={t.status === 'completed' ? 'success' : 'warning'}>
                          {t.status}
                        </Badge>
                        <span className="text-xs text-text-muted">
                          {formatDateDisplay(t.scheduledDate, settings.dateFormat)}
                        </span>
                      </div>
                      <h3
                        className={`mt-1 text-sm font-semibold ${
                          t.status === 'completed' ? 'line-through text-text-muted' : 'text-text-primary'
                        }`}
                      >
                        {t.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-text-secondary">{t.subtopics.join(' · ')}</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/today?date=${t.scheduledDate}`)}
                  >
                    Open Day
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TIMELINE VIEW */}
      {viewMode === 'timeline' && (
        <Card className="p-4 sm:p-6">
          <div className="relative space-y-5 border-l-2 border-border pl-5">
            {weekSummaries.map((w) => (
              <div key={w.weekNum} className="relative">
                <span
                  className={`absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full border-2 border-bg-surface ${
                    w.status === 'Completed'
                      ? 'bg-emerald-500'
                      : w.status === 'Active Week'
                        ? 'bg-accent'
                        : 'bg-bg-elevated'
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary">
                      Week {w.weekNum} · Month {w.monthNumber}
                    </h3>
                    <p className="text-xs text-text-muted">
                      {formatDateDisplay(w.startDate, settings.dateFormat)} –{' '}
                      {formatDateDisplay(w.endDate, settings.dateFormat)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-text-secondary tabular-nums">
                      {w.completedTasks}/{w.totalTasks} tasks ({w.percentage}%)
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSelectedWeek(w.weekNum);
                        setViewMode('week');
                      }}
                    >
                      Inspect
                    </Button>
                  </div>
                </div>
                {w.milestone && (
                  <p className="mt-1 text-xs text-text-secondary">{w.milestone}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* GANTT-STYLE ROADMAP */}
      {viewMode === 'gantt' && (
        <Card>
          <CardHeader>
            <CardTitle>16-Week Gantt Roadmap</CardTitle>
            <span className="text-xs text-text-muted">Click any week bar to open its 7 days</span>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="min-w-[680px] space-y-2.5">
              <div className="grid grid-cols-[140px_1fr] gap-2 text-[11px] font-semibold text-text-muted pb-1 border-b border-border">
                <div>Track / Week</div>
                <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 text-center">
                  {Array.from({ length: 16 }, (_, i) => (
                    <span key={i}>W{i + 1}</span>
                  ))}
                </div>
              </div>

              {weekSummaries.map((w) => (
                <div key={w.weekNum} className="grid grid-cols-[140px_1fr] items-center gap-2 text-xs">
                  <div className="truncate pr-2 font-medium text-text-primary">
                    M{w.monthNumber} · Week {w.weekNum}
                  </div>
                  <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1">
                    {Array.from({ length: 16 }, (_, colIdx) => {
                      const active = colIdx + 1 === w.weekNum;
                      if (!active) {
                        return <div key={colIdx} className="h-6 rounded bg-bg/40" />;
                      }
                      return (
                        <button
                          key={colIdx}
                          type="button"
                          onClick={() => {
                            setSelectedWeek(w.weekNum);
                            setViewMode('week');
                          }}
                          title={`Week ${w.weekNum}: ${w.percentage}% (${w.completedTasks}/${w.totalTasks})`}
                          className="relative h-6 overflow-hidden rounded bg-accent/25 border border-accent/40 hover:border-accent"
                        >
                          <div
                            className="h-full bg-emerald-500/80"
                            style={{ width: `${w.percentage}%` }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Project tracks across weeks */}
              <div className="pt-3 border-t border-border space-y-2">
                <div className="grid grid-cols-[140px_1fr] items-center gap-2 text-xs">
                  <div className="font-medium text-emerald-400">Cook Track</div>
                  <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1">
                    <div
                      style={{ gridColumn: '5 / span 4' }}
                      className="h-6 rounded bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-[10px] text-emerald-400"
                    >
                      Weeks 5–8
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-[140px_1fr] items-center gap-2 text-xs">
                  <div className="font-medium text-indigo-400">TaskForge SaaS</div>
                  <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1">
                    <div
                      style={{ gridColumn: '9 / span 7' }}
                      className="h-6 rounded bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-[10px] text-indigo-400"
                    >
                      Weeks 9–15 (Flagship)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
