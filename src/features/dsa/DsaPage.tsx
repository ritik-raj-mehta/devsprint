import { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Code2,
  Download,
  Edit3,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDsaProblems, useDsaTopics, useSettings } from '@/hooks/useAppData';
import { dsaRepository } from '@/repositories';
import { revisionService } from '@/services/revisionService';
import { useAppStore } from '@/stores/appStore';
import type { DsaDifficulty, DsaProblem, DsaProblemStatus } from '@/types';
import { createId } from '@/utils/cn';
import { formatDateDisplay, getTodayInTimezone } from '@/utils/date';
import { exportDsaProblemsCsv } from '@/utils/export';
import { isDsaProblemCountedAsSolved } from '@/utils/progress';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Textarea,
} from '@/components/ui';

const DIFFICULTY_COLORS: Record<DsaDifficulty, string> = {
  Easy: '#10B981',
  Medium: '#F59E0B',
  Hard: '#EF4444',
};

const EMPTY_PROBLEM = (topicId: string, today: string): DsaProblem => ({
  id: '',
  topicId,
  title: '',
  url: '',
  difficulty: 'Medium',
  status: 'Solved',
  dateAttempted: today,
  dateSolved: today,
  timeTakenMinutes: 30,
  attempts: 1,
  bruteForceNotes: '',
  optimalNotes: '',
  timeComplexity: 'O(N)',
  spaceComplexity: 'O(1)',
  cppNotes: '',
  confidence: 3,
  bookmarked: false,
  needsRevision: false,
  isSeeded: false,
  createdAt: '',
  updatedAt: '',
});

export function DsaPage() {
  const settings = useSettings();
  const topics = useDsaTopics();
  const problems = useDsaProblems();
  const { addToast } = useAppStore();
  const today = getTodayInTimezone(settings.timezone);

  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DsaDifficulty | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<DsaProblemStatus | 'all'>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'difficulty' | 'confidence' | 'title'>('updated');

  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<DsaProblem>(() =>
    EMPTY_PROBLEM('dsa-topic-arrays', today)
  );

  const topicAllocationTotal = useMemo(
    () => topics.reduce((acc, t) => acc + t.targetCount, 0),
    [topics]
  );

  const solvedProblems = useMemo(
    () => problems.filter(isDsaProblemCountedAsSolved),
    [problems]
  );

  const topicStats = useMemo(() => {
    return topics.map((topic) => {
      const list = problems.filter((p) => p.topicId === topic.id);
      const solved = list.filter(isDsaProblemCountedAsSolved).length;
      const mastered = list.filter((p) => p.status === 'Mastered').length;
      const totalAttempts = list.reduce((acc, p) => acc + Math.max(1, p.attempts), 0);
      const firstTrySolved = list.filter(
        (p) => isDsaProblemCountedAsSolved(p) && p.attempts <= 1
      ).length;
      const accuracy =
        list.length >= 2 && totalAttempts > 0
          ? Math.round((firstTrySolved / list.length) * 100)
          : null;
      return {
        ...topic,
        loggedCount: list.length,
        solvedCount: solved,
        masteredCount: mastered,
        accuracy,
        pct: topic.targetCount > 0 ? Math.min(100, Math.round((solved / topic.targetCount) * 100)) : 0,
      };
    });
  }, [topics, problems]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const diffRank: Record<DsaDifficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };
    return problems
      .filter((p) => {
        if (selectedTopicId !== 'all' && p.topicId !== selectedTopicId) return false;
        if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (onlyBookmarked && !p.bookmarked) return false;
        if (q && !p.title.toLowerCase().includes(q) && !p.cppNotes.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'difficulty') return diffRank[a.difficulty] - diffRank[b.difficulty];
        if (sortBy === 'confidence') return a.confidence - b.confidence;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [problems, selectedTopicId, difficultyFilter, statusFilter, onlyBookmarked, searchQuery, sortBy]);

  const difficultyChart = useMemo(() => {
    const counts: Record<DsaDifficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
    for (const p of solvedProblems) counts[p.difficulty]++;
    return (['Easy', 'Medium', 'Hard'] as DsaDifficulty[])
      .map((d) => ({ name: d, value: counts[d], color: DIFFICULTY_COLORS[d] }))
      .filter((x) => x.value > 0);
  }, [solvedProblems]);

  const dailySolvedChart = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of solvedProblems) {
      if (p.dateSolved) {
        map.set(p.dateSolved, (map.get(p.dateSolved) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([date, count]) => ({
        date: formatDateDisplay(date, settings.dateFormat).slice(0, 5),
        count,
      }));
  }, [solvedProblems, settings.dateFormat]);

  const openNewProblemModal = (topicId?: string) => {
    setDraft(
      EMPTY_PROBLEM(
        topicId && topicId !== 'all' ? topicId : topics[0]?.id ?? 'dsa-topic-arrays',
        today
      )
    );
    setModalOpen(true);
  };

  const handleSaveProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      addToast({ title: 'Problem title is required', variant: 'error' });
      return;
    }

    const now = new Date().toISOString();
    const isSolved = isDsaProblemCountedAsSolved(draft);
    const problem: DsaProblem = {
      ...draft,
      id: draft.id || createId('dsa'),
      title: draft.title.trim(),
      url: draft.url.trim(),
      needsRevision: draft.status === 'Needs Revision' || draft.needsRevision,
      dateSolved: isSolved ? draft.dateSolved || today : null,
      createdAt: draft.createdAt || now,
      updatedAt: now,
    };

    await dsaRepository.saveProblem(problem);

    if (problem.needsRevision) {
      const topicName = topics.find((t) => t.id === problem.topicId)?.name ?? 'DSA';
      await revisionService.scheduleForEntity({
        entityType: 'dsa',
        entityId: problem.id,
        title: problem.title,
        category: `DSA · ${topicName}`,
        notes: problem.optimalNotes || problem.cppNotes,
        confidence: problem.confidence,
      });
    }

    setModalOpen(false);
    addToast({ title: 'DSA problem saved', variant: 'success' });
  };

  const queueRevision = async (p: DsaProblem) => {
    const topicName = topics.find((t) => t.id === p.topicId)?.name ?? 'DSA';
    const res = await revisionService.scheduleForEntity({
      entityType: 'dsa',
      entityId: p.id,
      title: p.title,
      category: `DSA · ${topicName}`,
      notes: p.optimalNotes,
      confidence: p.confidence,
    });
    await dsaRepository.saveProblem({ ...p, needsRevision: true });
    addToast({
      title: res.created ? 'Scheduled for spaced repetition' : 'Already queued in revisions',
      description: `Next review: ${formatDateDisplay(res.entry.dueDate, settings.dateFormat)}`,
      variant: res.created ? 'success' : 'default',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Striver A2Z DSA Tracker"
        subtitle={`Selected problem target: ${settings.dsaGoal} (${settings.dsaTargetMin}–${settings.dsaTargetMax} goal) · ${topicAllocationTotal} topic slots across 17 topics (${settings.dsaLanguage})`}
        actions={
          <>
            <a href={settings.dsaResourceUrl} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Striver A2Z Sheet</span>
              </Button>
            </a>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportDsaProblemsCsv(problems)}
              disabled={problems.length === 0}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </Button>
            <Button size="sm" onClick={() => openNewProblemModal(selectedTopicId)}>
              <Plus className="h-4 w-4" />
              <span>Add Problem</span>
            </Button>
          </>
        }
      />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Unique Solved"
          value={`${solvedProblems.length} / ${settings.dsaGoal}`}
          subtext={`Range: ${settings.dsaTargetMin}–${settings.dsaTargetMax} selected`}
          progress={settings.dsaGoal > 0 ? (solvedProblems.length / settings.dsaGoal) * 100 : 0}
          icon={<Code2 className="h-4 w-4" />}
        />
        <StatCard
          label="Mastered"
          value={problems.filter((p) => p.status === 'Mastered').length}
          subtext="High-confidence problems"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accentClass="text-emerald-500"
        />
        <StatCard
          label="Needs Revision"
          value={problems.filter((p) => p.status === 'Needs Revision' || p.needsRevision).length}
          subtext="Flagged for spaced repetition"
          icon={<RefreshCw className="h-4 w-4" />}
          accentClass="text-amber-500"
        />
        <StatCard
          label="Bookmarked"
          value={problems.filter((p) => p.bookmarked).length}
          subtext={`${problems.length} total logged problems`}
          icon={<Bookmark className="h-4 w-4" />}
        />
      </div>

      {/* Note distinguishing topic allocation vs overall goal */}
      <div className="rounded-xl border border-border bg-bg-surface px-4 py-2.5 text-xs text-text-secondary">
        This tracker covers your curated Striver A2Z topic allocation (17 topics summing to{' '}
        <strong>{topicAllocationTotal}</strong> slots, vs the 247-problem roadmap note and{' '}
        <strong>
          {settings.dsaTargetMin}–{settings.dsaTargetMax}
        </strong>{' '}
        overall preparation target) — not a scraped copy of the full official sheet. Add problem
        links manually or reference{' '}
        <a
          href="https://takeuforward.org/"
          target="_blank"
          rel="noreferrer"
          className="text-accent underline"
        >
          takeuforward.org
        </a>
        .
      </div>

      {/* Topic-wise Progress Grid */}
      <Card>
        <CardHeader>
          <CardTitle>Topic-wise Target Progress (17 Topics)</CardTitle>
          {selectedTopicId !== 'all' && (
            <Button size="sm" variant="ghost" onClick={() => setSelectedTopicId('all')}>
              Show All Topics
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {topicStats.map((t) => {
              const active = selectedTopicId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTopicId(active ? 'all' : t.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-accent bg-accent-soft/50'
                      : 'border-border bg-bg hover:bg-bg-elevated/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-text-primary">
                      {t.order}. {t.name}
                    </span>
                    <span className="shrink-0 text-xs font-medium text-text-secondary tabular-nums">
                      {t.solvedCount}/{t.targetCount}
                    </span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar
                      value={t.solvedCount}
                      max={t.targetCount}
                      colorClass={t.solvedCount >= t.targetCount ? 'bg-emerald-500' : 'bg-accent'}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-text-muted">
                    <span>{t.loggedCount} logged</span>
                    <span>
                      {t.accuracy !== null ? `1st-try accuracy: ${t.accuracy}%` : `${t.pct}%`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Analytics Mini Charts */}
      {problems.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Solved Activity</CardTitle>
            </CardHeader>
            <CardContent className="h-48">
              {dailySolvedChart.length === 0 ? (
                <EmptyState
                  icon={<Code2 className="h-5 w-5" />}
                  title="No solved dates recorded"
                  description="Mark a problem as Solved or Mastered to chart your daily velocity."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailySolvedChart} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-color)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Problems Solved" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Difficulty Distribution (Solved)</CardTitle>
            </CardHeader>
            <CardContent className="h-48">
              {difficultyChart.length === 0 ? (
                <EmptyState
                  icon={<Code2 className="h-5 w-5" />}
                  title="No solved problems yet"
                  description="Difficulty breakdown updates automatically as you solve problems."
                />
              ) : (
                <div className="flex h-full items-center gap-4">
                  <div className="h-full flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={difficultyChart}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={36}
                          outerRadius={60}
                          paddingAngle={3}
                        >
                          {difficultyChart.map((d) => (
                            <Cell key={d.name} fill={d.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2 pr-4 text-xs">
                    {difficultyChart.map((d) => (
                      <div key={d.name} className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: d.color }}
                        />
                        <span className="text-text-secondary">{d.name}:</span>
                        <span className="font-semibold text-text-primary tabular-nums">
                          {d.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search, Filter & Problem List */}
      <Card className="p-3 sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search problem title or C++ notes..."
              className="pl-9"
            />
          </div>
          <Select
            value={selectedTopicId}
            onChange={(e) => setSelectedTopicId(e.target.value)}
            aria-label="Filter by topic"
          >
            <option value="all">All Topics</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as DsaDifficulty | 'all')}
            aria-label="Filter by difficulty"
          >
            <option value="all">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DsaProblemStatus | 'all')}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="Not Started">Not Started</option>
            <option value="Attempted">Attempted</option>
            <option value="Solved">Solved</option>
            <option value="Needs Revision">Needs Revision</option>
            <option value="Mastered">Mastered</option>
          </Select>
          <div className="flex items-center gap-2">
            <Select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'updated' | 'difficulty' | 'confidence' | 'title')
              }
              aria-label="Sort problems"
            >
              <option value="updated">Recent</option>
              <option value="difficulty">Difficulty</option>
              <option value="confidence">Confidence</option>
              <option value="title">Title</option>
            </Select>
            <Button
              variant={onlyBookmarked ? 'primary' : 'outline'}
              size="icon"
              onClick={() => setOnlyBookmarked((v) => !v)}
              title="Toggle bookmarked only"
              aria-label="Filter bookmarked problems"
            >
              <Bookmark className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {filteredProblems.length === 0 ? (
        <EmptyState
          icon={<Code2 className="h-6 w-6" />}
          title="No DSA problems logged matching your filter"
          description="Log your solved or attempted Striver A2Z C++ problems with brute-force, optimal approaches, complexity, and confidence ratings."
          action={
            <Button onClick={() => openNewProblemModal(selectedTopicId)}>
              <Plus className="h-4 w-4" />
              Log First DSA Problem
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredProblems.map((p) => {
            const topicName = topics.find((t) => t.id === p.topicId)?.name ?? 'DSA';
            return (
              <Card key={p.id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{topicName}</Badge>
                      <Badge
                        variant={
                          p.difficulty === 'Easy'
                            ? 'success'
                            : p.difficulty === 'Medium'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {p.difficulty}
                      </Badge>
                      <Badge
                        variant={
                          p.status === 'Mastered' || p.status === 'Solved'
                            ? 'success'
                            : p.status === 'Needs Revision'
                              ? 'warning'
                              : 'default'
                        }
                      >
                        {p.status}
                      </Badge>
                      <span className="inline-flex items-center gap-0.5 text-xs text-amber-500">
                        {Array.from({ length: p.confidence }, (_, i) => (
                          <Star key={i} className="h-3 w-3 fill-current" />
                        ))}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-text-primary">{p.title}</h3>
                      {p.url && (
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-accent hover:underline"
                          aria-label={`Open ${p.title} link`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>

                    <p className="text-xs text-text-muted">
                      {p.timeTakenMinutes}m · Attempts: {p.attempts} · Time: {p.timeComplexity || '—'} ·
                      Space: {p.spaceComplexity || '—'}
                      {p.dateSolved
                        ? ` · Solved ${formatDateDisplay(p.dateSolved, settings.dateFormat)}`
                        : ''}
                    </p>

                    {(p.optimalNotes || p.bruteForceNotes) && (
                      <p className="text-xs text-text-secondary line-clamp-2">
                        {p.optimalNotes || p.bruteForceNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => dsaRepository.saveProblem({ ...p, bookmarked: !p.bookmarked })}
                      aria-label="Toggle bookmark"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${p.bookmarked ? 'fill-amber-500 text-amber-500' : ''}`}
                      />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => queueRevision(p)}
                      title="Schedule spaced repetition revision"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Revise</span>
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setDraft({ ...p });
                        setModalOpen(true);
                      }}
                      aria-label="Edit problem"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => dsaRepository.deleteProblem(p.id)}
                      aria-label="Delete problem"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Problem Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Edit DSA Problem' : 'Log DSA Problem'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveProblem} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Problem Title *
              </label>
              <Input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. Kadane's Algorithm / Max Subarray"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Problem URL (optional)
              </label>
              <Input
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                placeholder="https://takeuforward.org/..."
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="col-span-2 sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-text-secondary">Topic</label>
              <Select
                value={draft.topicId}
                onChange={(e) => setDraft({ ...draft, topicId: e.target.value })}
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Difficulty
              </label>
              <Select
                value={draft.difficulty}
                onChange={(e) =>
                  setDraft({ ...draft, difficulty: e.target.value as DsaDifficulty })
                }
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Status</label>
              <Select
                value={draft.status}
                onChange={(e) =>
                  setDraft({ ...draft, status: e.target.value as DsaProblemStatus })
                }
              >
                <option value="Not Started">Not Started</option>
                <option value="Attempted">Attempted</option>
                <option value="Solved">Solved</option>
                <option value="Needs Revision">Needs Revision</option>
                <option value="Mastered">Mastered</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Date Attempted
              </label>
              <Input
                type="date"
                value={draft.dateAttempted ?? ''}
                onChange={(e) => setDraft({ ...draft, dateAttempted: e.target.value || null })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Date Solved
              </label>
              <Input
                type="date"
                value={draft.dateSolved ?? ''}
                onChange={(e) => setDraft({ ...draft, dateSolved: e.target.value || null })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Time Taken (min)
              </label>
              <Input
                type="number"
                min={0}
                value={draft.timeTakenMinutes}
                onChange={(e) =>
                  setDraft({ ...draft, timeTakenMinutes: Number(e.target.value) || 0 })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Attempts</label>
              <Input
                type="number"
                min={1}
                value={draft.attempts}
                onChange={(e) => setDraft({ ...draft, attempts: Number(e.target.value) || 1 })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Time Complexity
              </label>
              <Input
                value={draft.timeComplexity}
                onChange={(e) => setDraft({ ...draft, timeComplexity: e.target.value })}
                placeholder="e.g. O(N log N)"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Space Complexity
              </label>
              <Input
                value={draft.spaceComplexity}
                onChange={(e) => setDraft({ ...draft, spaceComplexity: e.target.value })}
                placeholder="e.g. O(1)"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Confidence (1–5)
              </label>
              <Select
                value={draft.confidence}
                onChange={(e) => setDraft({ ...draft, confidence: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Brute-Force Approach Notes
            </label>
            <Textarea
              value={draft.bruteForceNotes}
              onChange={(e) => setDraft({ ...draft, bruteForceNotes: e.target.value })}
              placeholder="Initial brute-force intuition and why it bottlenecks..."
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Optimal Approach Notes
            </label>
            <Textarea
              value={draft.optimalNotes}
              onChange={(e) => setDraft({ ...draft, optimalNotes: e.target.value })}
              placeholder="Key insight, invariant, and edge cases..."
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              C++ Solution Notes / Snippet
            </label>
            <Textarea
              value={draft.cppNotes}
              onChange={(e) => setDraft({ ...draft, cppNotes: e.target.value })}
              className="font-mono text-xs"
              placeholder="// Key C++ implementation notes or edge-case guards"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={draft.bookmarked}
                onChange={(e) => setDraft({ ...draft, bookmarked: e.target.checked })}
                className="h-4 w-4 accent-indigo-500"
              />
              <span>Bookmark problem</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={draft.needsRevision}
                onChange={(e) => setDraft({ ...draft, needsRevision: e.target.checked })}
                className="h-4 w-4 accent-amber-500"
              />
              <span>Schedule spaced repetition revision</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Problem</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
