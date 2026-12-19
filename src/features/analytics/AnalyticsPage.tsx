import { useMemo } from 'react';
import { BarChart3, Clock, Flame, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CATEGORY_COLORS,
  MONTH_DEFINITIONS,
  STUDY_CATEGORIES,
  TOTAL_ALLOCATION_HOURS,
} from '@/constants';
import {
  useDsaProblems,
  useJobApplications,
  useProjects,
  useProjectTasks,
  useRevisions,
  useRoadmapDays,
  useSettings,
  useStudySessions,
  useTasks,
} from '@/hooks/useAppData';
import { formatDateDisplay, getTodayInTimezone } from '@/utils/date';
import {
  calculateProjectsProgress,
  calculateStudyStreaks,
  calculateTotalCompletedStudyHours,
  calculateTotalPlannedHours,
  getPlannedMinutesForDate,
  getStudyDistributionByCategory,
  isDsaProblemCountedAsSolved,
} from '@/utils/progress';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatCard,
} from '@/components/ui';
import { StudyHeatmap } from '@/components/charts/StudyHeatmap';

export function AnalyticsPage() {
  const settings = useSettings();
  const sessions = useStudySessions();
  const tasks = useTasks();
  const roadmapDays = useRoadmapDays();
  const dsaProblems = useDsaProblems();
  const projects = useProjects();
  const projectTasks = useProjectTasks();
  const revisions = useRevisions();
  const jobs = useJobApplications();

  const today = getTodayInTimezone(settings.timezone);
  const streaks = useMemo(
    () => calculateStudyStreaks(sessions, tasks, today, settings.timezone),
    [sessions, tasks, today, settings.timezone]
  );
  const totalCompletedHours = useMemo(() => calculateTotalCompletedStudyHours(sessions), [sessions]);
  const totalPlannedHours = useMemo(() => calculateTotalPlannedHours(settings), [settings]);
  const projectProgress = useMemo(
    () => calculateProjectsProgress(projects, projectTasks),
    [projects, projectTasks]
  );

  // Daily study hours (from recorded sessions)
  const dailyStudyData = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      map.set(s.date, (map.get(s.date) ?? 0) + s.durationMinutes);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-21)
      .map(([date, mins]) => ({
        date: formatDateDisplay(date, settings.dateFormat).slice(0, 5),
        actualHours: Math.round((mins / 60) * 10) / 10,
        plannedHours: Math.round((getPlannedMinutesForDate(date, settings) / 60) * 10) / 10,
      }));
  }, [sessions, settings]);

  // Weekly metrics: hours, completed tasks, DSA problems solved
  const weeklyMetrics = useMemo(() => {
    return Array.from({ length: Math.ceil(settings.totalDays / 7) }, (_, idx) => {
      const week = idx + 1;
      const days = roadmapDays.filter((d) => d.weekNumber === week);
      const dateSet = new Set(days.map((d) => d.date));
      const dayNumSet = new Set(days.map((d) => d.dayNumber));

      const mins = sessions
        .filter((s) => dateSet.has(s.date))
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      const completedTasks = tasks.filter(
        (t) => t.dayNumber !== null && dayNumSet.has(t.dayNumber) && t.status === 'completed'
      ).length;

      const dsaSolved = dsaProblems.filter(
        (p) => isDsaProblemCountedAsSolved(p) && p.dateSolved && dateSet.has(p.dateSolved)
      ).length;

      return {
        name: `W${week}`,
        actualHours: Math.round((mins / 60) * 10) / 10,
        plannedHours: 7,
        completedTasks,
        dsaSolved,
      };
    });
  }, [roadmapDays, sessions, tasks, dsaProblems, settings.totalDays]);

  // Monthly comparison vs 100h target
  const monthlyMetrics = useMemo(() => {
    return MONTH_DEFINITIONS.map((m) => {
      const days = roadmapDays.filter((d) => d.monthNumber === m.monthNumber);
      const dateSet = new Set(days.map((d) => d.date));
      const mins = sessions
        .filter((s) => dateSet.has(s.date))
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      return {
        name: `Month ${m.monthNumber}`,
        actual: Math.round((mins / 60) * 10) / 10,
        planned: 100,
      };
    });
  }, [roadmapDays, sessions]);

  const subjectDistribution = useMemo(() => {
    const dist = getStudyDistributionByCategory(sessions);
    return STUDY_CATEGORIES.map((cat) => ({
      name: cat,
      actualHours: Math.round((dist[cat] / 60) * 10) / 10,
      targetHours:
        cat === 'DSA'
          ? TOTAL_ALLOCATION_HOURS.DSA
          : cat === 'Development'
            ? TOTAL_ALLOCATION_HOURS.Development
            : cat === 'Project'
              ? TOTAL_ALLOCATION_HOURS.Project
              : cat === 'CS'
                ? TOTAL_ALLOCATION_HOURS.CS
                : cat === 'Interview'
                  ? TOTAL_ALLOCATION_HOURS.Interview
                  : 0,
      color: CATEGORY_COLORS[cat],
    }));
  }, [sessions]);

  const revisionCompletedCount = revisions.reduce((acc, r) => acc + r.history.length, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study & Preparation Analytics"
        subtitle="Real metrics derived exclusively from your logged study sessions, solved problems, tasks, revisions, and applications."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Total Logged Study"
          value={`${totalCompletedHours}h`}
          subtext={`vs ${totalPlannedHours}h planned`}
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Current / Best Streak"
          value={`${streaks.currentStreak}d / ${streaks.longestStreak}d`}
          subtext="Consecutive active study days"
          icon={<Flame className="h-4 w-4" />}
          accentClass="text-amber-500"
        />
        <StatCard
          label="Revisions Logged"
          value={revisionCompletedCount}
          subtext={`${revisions.filter((r) => r.status === 'pending').length} pending in queue`}
          icon={<TrendingUp className="h-4 w-4" />}
          accentClass="text-emerald-500"
        />
        <StatCard
          label="Job Pipeline"
          value={jobs.filter((j) => j.status !== 'Saved').length}
          subtext={`${jobs.filter((j) => j.status === 'Technical Interview' || j.status === 'HR Interview').length} active interviews · ${jobs.filter((j) => j.status === 'Offer').length} offers`}
          icon={<BarChart3 className="h-4 w-4" />}
        />
      </div>

      {/* Activity Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle>Sample Study Activity Heatmap</CardTitle>
        </CardHeader>
        <CardContent>
          <StudyHeatmap
            startDate={settings.startDate}
            totalDays={settings.totalDays}
            sessions={sessions}
            tasks={tasks}
            dateFormat={settings.dateFormat}
          />
        </CardContent>
      </Card>

      {/* Daily Study & Monthly Actual vs Planned */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Daily Study Hours (Actual vs Planned)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {dailyStudyData.length === 0 ? (
              <EmptyState
                icon={<Clock className="h-5 w-5" />}
                title="No daily study sessions recorded yet"
                description="Log sessions in the Study Timer to compare your daily actual hours against 3h/5h targets."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyStudyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-color)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="plannedHours"
                    name="Planned (h)"
                    stroke="#71717A"
                    fill="#27272A"
                  />
                  <Area
                    type="monotone"
                    dataKey="actualHours"
                    name="Actual (h)"
                    stroke="#6366F1"
                    fill="rgba(99, 102, 241, 0.25)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly Study Hours (Actual vs 100h Plan)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyMetrics} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-color)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend />
                <Bar dataKey="planned" name="Planned (h)" fill="var(--bg-elevated)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual (h)" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Weekly Tasks & DSA Solved */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Completed Roadmap Tasks & DSA Solved per Week</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyMetrics} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-color)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend />
                <Bar dataKey="completedTasks" name="Completed Tasks" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="dsaSolved" name="DSA Solved" fill="#6366F1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Subject Allocation vs Actual */}
        <Card>
          <CardHeader>
            <CardTitle>Example Subject Allocation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {subjectDistribution.map((s) => (
              <div key={s.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-text-primary">{s.name}</span>
                  <span className="text-text-secondary tabular-nums">
                    {s.actualHours}h {s.targetHours > 0 ? `/ ${s.targetHours}h target` : 'logged'}
                  </span>
                </div>
                <ProgressBar
                  value={s.actualHours}
                  max={s.targetHours > 0 ? s.targetHours : Math.max(10, s.actualHours)}
                />
              </div>
            ))}
            <div className="pt-2 border-t border-border text-xs text-text-muted">
              Project Completion Overall: {projectProgress.completedTasks}/
              {projectProgress.totalTasks} items ({projectProgress.percentage}%)
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subject Pie */}
      <Card>
        <CardHeader>
          <CardTitle>Time Distribution Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          {sessions.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No logged study time yet"
              description="Once you complete study timer sessions, this chart displays the exact hour breakdown across DSA, Development, Projects, CS, and Interviews."
            />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subjectDistribution.filter((d) => d.actualHours > 0)}
                    dataKey="actualHours"
                    nameKey="name"
                    outerRadius={80}
                    label
                  >
                    {subjectDistribution
                      .filter((d) => d.actualHours > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
