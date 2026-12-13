import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookMarked,
  Check,
  CheckCircle2,
  ExternalLink,
  Filter,
  Layers,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { STUDY_CATEGORIES } from '@/constants';
import {
  useDsaProblems,
  useDsaTopics,
  useProjects,
  useProjectTasks,
  useSettings,
  useSyllabusTopics,
  useTasks,
} from '@/hooks/useAppData';
import { projectRepository, syllabusRepository, taskRepository } from '@/repositories';
import { useAppStore } from '@/stores/appStore';
import type { StudyCategory, TaskPriority } from '@/types';
import { createId } from '@/utils/cn';
import { formatDateDisplay, getTodayInTimezone } from '@/utils/date';
import { isDsaProblemCountedAsSolved } from '@/utils/progress';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Textarea,
} from '@/components/ui';

type SourceFilter = 'all' | 'roadmap' | 'custom' | 'dev' | 'cs' | 'dsa' | 'project';
type StatusFilter = 'all' | 'pending' | 'completed' | 'overdue';

interface UnifiedStudyItem {
  key: string;
  source: Exclude<SourceFilter, 'all'>;
  sourceLabel: string;
  category: string;
  title: string;
  subtitle: string;
  completed: boolean;
  overdue: boolean;
  dateLabel: string;
  priority?: TaskPriority;
  isCustom: boolean;
  rawId: string;
  jumpTo: string;
  groupName: string;
}

export function AllTopicsPage() {
  const navigate = useNavigate();
  const settings = useSettings();
  const tasks = useTasks();
  const syllabusTopics = useSyllabusTopics();
  const dsaTopics = useDsaTopics();
  const dsaProblems = useDsaProblems();
  const projects = useProjects();
  const projectTasks = useProjectTasks();
  const { addToast } = useAppStore();

  const today = getTodayInTimezone(settings.timezone);

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [groupBySource, setGroupBySource] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<StudyCategory>('Development');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newMinutes, setNewMinutes] = useState(60);
  const [newDate, setNewDate] = useState(today);
  const [newDesc, setNewDesc] = useState('');
  const [newSubtasks, setNewSubtasks] = useState('');

  const projectNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of projects) m.set(p.id, p.name);
    return m;
  }, [projects]);

  const dsaTopicMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of dsaTopics) m.set(t.id, t.name);
    return m;
  }, [dsaTopics]);

  const allItems = useMemo<UnifiedStudyItem[]>(() => {
    const list: UnifiedStudyItem[] = [];

    // 1. Roadmap + Custom Study Tasks
    for (const t of tasks) {
      const isOverdue =
        t.scheduledDate < today &&
        (t.status === 'pending' || t.status === 'in_progress' || t.status === 'postponed');
      list.push({
        key: `task-${t.id}`,
        source: t.isCustom ? 'custom' : 'roadmap',
        sourceLabel: t.isCustom ? 'My Custom Task' : `Roadmap Day ${t.dayNumber ?? '?'}`,
        category: t.category,
        title: t.title,
        subtitle: t.subtopics.length > 0 ? t.subtopics.join(' · ') : t.description,
        completed: t.status === 'completed',
        overdue: isOverdue,
        dateLabel: formatDateDisplay(t.scheduledDate, settings.dateFormat),
        priority: t.priority,
        isCustom: t.isCustom,
        rawId: t.id,
        jumpTo: `/today?date=${t.scheduledDate}`,
        groupName: t.isCustom ? 'My Custom Added Tasks' : '16-Week Roadmap Tasks',
      });
    }

    // 2. Web Dev & CS Syllabus Topics
    for (const s of syllabusTopics) {
      list.push({
        key: `syl-${s.id}`,
        source: s.domain === 'dev' ? 'dev' : 'cs',
        sourceLabel: s.domain === 'dev' ? `Web Dev · ${s.subject}` : `CS · ${s.subject}`,
        category: s.domain === 'dev' ? 'Development' : 'CS',
        title: s.title,
        subtitle: s.notes || `${s.subject} syllabus topic`,
        completed: s.completed,
        overdue: false,
        dateLabel: s.completedAt
          ? `Done ${formatDateDisplay(s.completedAt.slice(0, 10), settings.dateFormat)}`
          : `${s.timeSpentMinutes}m spent`,
        isCustom: false,
        rawId: s.id,
        jumpTo: s.domain === 'dev' ? '/development' : '/cs',
        groupName: s.domain === 'dev' ? `Web Dev — ${s.subject}` : `CS Core — ${s.subject}`,
      });
    }

    // 3. DSA Topics + Logged DSA Problems
    for (const dt of dsaTopics) {
      const solvedInTopic = dsaProblems.filter(
        (p) => p.topicId === dt.id && isDsaProblemCountedAsSolved(p)
      ).length;
      list.push({
        key: `dsatopic-${dt.id}`,
        source: 'dsa',
        sourceLabel: 'DSA Topic Target',
        category: 'DSA',
        title: `${dt.order}. ${dt.name} (${solvedInTopic}/${dt.targetCount} solved)`,
        subtitle: dt.description,
        completed: solvedInTopic >= dt.targetCount,
        overdue: false,
        dateLabel: `${dt.targetCount} target`,
        isCustom: false,
        rawId: dt.id,
        jumpTo: '/dsa',
        groupName: 'DSA Striver A2Z Topics & Problems',
      });
    }

    for (const p of dsaProblems) {
      const topicName = dsaTopicMap.get(p.topicId) ?? 'DSA';
      list.push({
        key: `dsaprob-${p.id}`,
        source: 'dsa',
        sourceLabel: `DSA Problem · ${topicName}`,
        category: 'DSA',
        title: p.title,
        subtitle: p.optimalNotes || p.bruteForceNotes || `${p.difficulty} · ${p.status}`,
        completed: isDsaProblemCountedAsSolved(p),
        overdue: false,
        dateLabel: p.dateSolved
          ? formatDateDisplay(p.dateSolved, settings.dateFormat)
          : p.status,
        isCustom: !p.isSeeded,
        rawId: p.id,
        jumpTo: '/dsa',
        groupName: 'DSA Striver A2Z Topics & Problems',
      });
    }

    // 4. Portfolio Project Tasks & Milestones
    for (const pt of projectTasks) {
      const pName = projectNameMap.get(pt.projectId) ?? 'Project';
      list.push({
        key: `pt-${pt.id}`,
        source: 'project',
        sourceLabel: `${pName} · ${pt.kind}`,
        category: 'Project',
        title: pt.title,
        subtitle: pt.description || `Stage: ${pt.stage.replace('_', ' ')} · Est ${pt.estimatedHours}h`,
        completed: pt.completed || pt.stage === 'done',
        overdue: Boolean(pt.dueDate && pt.dueDate < today && !pt.completed),
        dateLabel: pt.weekNumber ? `Week ${pt.weekNumber}` : pt.stage,
        priority: pt.priority,
        isCustom: false,
        rawId: pt.id,
        jumpTo: '/projects',
        groupName: `Project — ${pName}`,
      });
    }

    return list;
  }, [tasks, syllabusTopics, dsaTopics, dsaProblems, projectTasks, projectNameMap, dsaTopicMap, today, settings.dateFormat]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter === 'completed' && !item.completed) return false;
      if (statusFilter === 'pending' && item.completed) return false;
      if (statusFilter === 'overdue' && !item.overdue) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.subtitle.toLowerCase().includes(q) &&
        !item.sourceLabel.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allItems, search, sourceFilter, categoryFilter, statusFilter]);

  const groupedEntries = useMemo(() => {
    const map = new Map<string, UnifiedStudyItem[]>();
    for (const item of filteredItems) {
      const arr = map.get(item.groupName) ?? [];
      arr.push(item);
      map.set(item.groupName, arr);
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  const stats = useMemo(() => {
    const total = allItems.length;
    const completed = allItems.filter((i) => i.completed).length;
    const overdue = allItems.filter((i) => i.overdue).length;
    const customCount = allItems.filter((i) => i.isCustom).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending: total - completed, overdue, customCount, pct };
  }, [allItems]);

  const toggleItemCompletion = async (item: UnifiedStudyItem) => {
    if (item.source === 'roadmap' || item.source === 'custom') {
      await taskRepository.setTaskStatus(item.rawId, item.completed ? 'pending' : 'completed');
      return;
    }
    if (item.source === 'dev' || item.source === 'cs') {
      await syllabusRepository.updateTopic(item.rawId, { completed: !item.completed });
      return;
    }
    if (item.source === 'project') {
      const existing = projectTasks.find((pt) => pt.id === item.rawId);
      if (existing) {
        await projectRepository.saveTask({
          ...existing,
          completed: !item.completed,
          stage: !item.completed ? 'done' : 'todo',
        });
      }
      return;
    }
    navigate(item.jumpTo);
  };

  const handleAddStudyTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const subtasks = newSubtasks
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title) => ({ id: createId('sub'), title, completed: false }));

    await taskRepository.createCustomTask({
      dayNumber: null,
      scheduledDate: newDate,
      originalDate: newDate,
      title: newTitle.trim(),
      description: newDesc.trim(),
      subtopics: subtasks.map((s) => s.title),
      category: newCategory,
      priority: newPriority,
      status: 'pending',
      estimatedMinutes: newMinutes,
      actualMinutes: 0,
      notes: '',
      resourceUrls: [],
      subtasks,
      linkedSyllabusIds: [],
    });

    setNewTitle('');
    setNewDesc('');
    setNewSubtasks('');
    setAddOpen(false);
    addToast({ title: 'Study topic/task added to roadmap', variant: 'success' });
  };

  const renderItemRow = (item: UnifiedStudyItem) => {
    const canToggleDirectly = item.source !== 'dsa';
    return (
      <div
        key={item.key}
        className="flex flex-col gap-2 rounded-lg border border-border bg-bg p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {canToggleDirectly ? (
            <button
              type="button"
              onClick={() => toggleItemCompletion(item)}
              aria-label={`Toggle ${item.title}`}
              className={`mt-0.5 flex h-5 w-5 min-h-[20px] min-w-[20px] shrink-0 items-center justify-center rounded border transition-colors ${
                item.completed
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-border bg-bg-surface hover:border-accent'
              }`}
            >
              {item.completed && <Check className="h-3 w-3" />}
            </button>
          ) : (
            <Layers className="mt-1 h-4 w-4 shrink-0 text-accent" />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">{item.sourceLabel}</Badge>
              <Badge variant="accent">{item.category}</Badge>
              {item.isCustom && <Badge variant="warning">Added by You</Badge>}
              {item.overdue && <Badge variant="danger">Overdue</Badge>}
              <span className="text-[11px] text-text-muted">{item.dateLabel}</span>
            </div>
            <p
              className={`mt-1 text-sm font-semibold ${
                item.completed ? 'line-through text-text-muted' : 'text-text-primary'
              }`}
            >
              {item.title}
            </p>
            {item.subtitle && (
              <p className="mt-0.5 text-xs text-text-secondary line-clamp-2">{item.subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button size="sm" variant="outline" onClick={() => navigate(item.jumpTo)}>
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open</span>
          </Button>
          {item.source === 'custom' && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => taskRepository.deleteTask(item.rawId)}
              aria-label={`Delete ${item.title}`}
            >
              <Trash2 className="h-4 w-4 text-red-500" />
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Study Topics & Tasks"
        subtitle="One unified view of every roadmap task, custom study item you added, Web Dev syllabus, CS core topic, DSA target, and project milestone."
        actions={
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Add Study Topic / Task</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="All Study Items"
          value={stats.total}
          subtext={`${stats.pct}% completed overall`}
          progress={stats.pct}
          icon={<BookMarked className="h-4 w-4" />}
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          subtext={`${stats.pending} remaining`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accentClass="text-emerald-500"
        />
        <StatCard
          label="My Custom Added"
          value={stats.customCount}
          subtext="Custom tasks & logged problems"
          icon={<Plus className="h-4 w-4" />}
          accentClass="text-accent"
        />
        <StatCard
          label="Overdue"
          value={stats.overdue}
          subtext="Past scheduled date"
          icon={<Filter className="h-4 w-4" />}
          accentClass="text-red-500"
        />
      </div>

      {/* Filters */}
      <Card className="p-3 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any topic, subtopic, task, or custom item..."
              className="pl-9"
            />
          </div>
          <Select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as SourceFilter)}
            aria-label="Filter by source"
          >
            <option value="all">All Sources ({allItems.length})</option>
            <option value="roadmap">16-Week Roadmap Tasks</option>
            <option value="custom">My Custom Added Tasks</option>
            <option value="dev">Web Dev Syllabus</option>
            <option value="cs">CS Fundamentals</option>
            <option value="dsa">DSA Topics & Problems</option>
            <option value="project">Project Checklists</option>
          </Select>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>
            Showing <strong>{filteredItems.length}</strong> of {allItems.length} items
          </span>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant={groupBySource ? 'primary' : 'outline'}
              onClick={() => setGroupBySource(true)}
            >
              Grouped
            </Button>
            <Button
              size="sm"
              variant={!groupBySource ? 'primary' : 'outline'}
              onClick={() => setGroupBySource(false)}
            >
              Flat List
            </Button>
          </div>
        </div>
      </Card>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<BookMarked className="h-6 w-6" />}
          title="No study topics match your filters"
          description="Try clearing search/filters or add a new custom study topic."
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Study Topic / Task
            </Button>
          }
        />
      ) : groupBySource ? (
        <div className="space-y-4">
          {groupedEntries.map(([groupName, items]) => {
            const done = items.filter((i) => i.completed).length;
            const pct = items.length ? Math.round((done / items.length) * 100) : 0;
            return (
              <Card key={groupName} className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-text-primary">{groupName}</h2>
                    <p className="text-xs text-text-muted">
                      {done} / {items.length} completed ({pct}%)
                    </p>
                  </div>
                  <div className="w-32">
                    <ProgressBar
                      value={pct}
                      colorClass={pct === 100 ? 'bg-emerald-500' : 'bg-accent'}
                    />
                  </div>
                </div>
                <div className="space-y-2">{items.map(renderItemRow)}</div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">{filteredItems.map(renderItemRow)}</div>
      )}

      {/* Add Custom Study Topic / Task Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Study Topic / Custom Task"
        description="Adds directly to your roadmap & daily planner for the chosen date."
      >
        <form onSubmit={handleAddStudyTask} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Topic / Task Title *
            </label>
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Revise Redis Pub/Sub & Rate Limiting"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Category</label>
              <Select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as StudyCategory)}
              >
                {STUDY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Priority</label>
              <Select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Minutes</label>
              <Input
                type="number"
                min={5}
                value={newMinutes}
                onChange={(e) => setNewMinutes(Number(e.target.value) || 30)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Date</label>
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Description / Notes
            </label>
            <Textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Subtopics (one per line)
            </label>
            <Textarea
              rows={2}
              value={newSubtasks}
              onChange={(e) => setNewSubtasks(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add to Roadmap</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
