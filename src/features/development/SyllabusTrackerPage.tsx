import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useSettings, useSyllabusTopics } from '@/hooks/useAppData';
import { syllabusRepository } from '@/repositories';
import { revisionService } from '@/services/revisionService';
import { useAppStore } from '@/stores/appStore';
import type { SyllabusDomain, SyllabusTopic } from '@/types';
import { formatDateDisplay } from '@/utils/date';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui';

export function SyllabusTrackerPage({ domain }: { domain: SyllabusDomain }) {
  const settings = useSettings();
  const allTopics = useSyllabusTopics();
  const { addToast } = useAppStore();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'revision'>('all');
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  const [editingTopic, setEditingTopic] = useState<SyllabusTopic | null>(null);
  const [newResourceLabel, setNewResourceLabel] = useState('');
  const [newResourceUrl, setNewResourceUrl] = useState('');

  const domainTopics = useMemo(
    () =>
      allTopics
        .filter((t) => t.domain === domain)
        .sort((a, b) => a.subjectOrder - b.subjectOrder || a.topicOrder - b.topicOrder),
    [allTopics, domain]
  );

  const totalCompleted = domainTopics.filter((t) => t.completed).length;
  const overallPct = domainTopics.length
    ? Math.round((totalCompleted / domainTopics.length) * 100)
    : 0;

  const groupedSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<
      string,
      { subject: string; order: number; targetHours?: number; allCount: number; completedCount: number; items: SyllabusTopic[] }
    >();

    for (const t of domainTopics) {
      let group = map.get(t.subject);
      if (!group) {
        group = {
          subject: t.subject,
          order: t.subjectOrder,
          targetHours: t.targetHours,
          allCount: 0,
          completedCount: 0,
          items: [],
        };
        map.set(t.subject, group);
      }
      group.allCount += 1;
      if (t.completed) group.completedCount += 1;

      const matchesFilter =
        filter === 'all' ||
        (filter === 'completed' && t.completed) ||
        (filter === 'pending' && !t.completed) ||
        (filter === 'revision' && t.needsRevision);

      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q);

      if (matchesFilter && matchesSearch) {
        group.items.push(t);
      }
    }

    return Array.from(map.values())
      .filter((g) => g.items.length > 0 || (!q && filter === 'all'))
      .sort((a, b) => a.order - b.order);
  }, [domainTopics, filter, search]);

  const toggleTopic = async (topic: SyllabusTopic) => {
    await syllabusRepository.updateTopic(topic.id, { completed: !topic.completed });
  };

  const flagForRevision = async (topic: SyllabusTopic) => {
    const res = await revisionService.scheduleForEntity({
      entityType: 'syllabus',
      entityId: topic.id,
      title: `${topic.subject}: ${topic.title}`,
      category: domain === 'dev' ? 'Development' : 'CS Fundamentals',
      notes: topic.notes,
      confidence: topic.confidence,
    });
    await syllabusRepository.updateTopic(topic.id, { needsRevision: true });
    addToast({
      title: res.created ? 'Added to revision schedule' : 'Already scheduled for revision',
      description: `Due ${formatDateDisplay(res.entry.dueDate, settings.dateFormat)}`,
      variant: res.created ? 'success' : 'default',
    });
  };

  const saveTopicDetails = async () => {
    if (!editingTopic) return;
    await syllabusRepository.updateTopic(editingTopic.id, {
      completed: editingTopic.completed,
      confidence: editingTopic.confidence,
      notes: editingTopic.notes,
      needsRevision: editingTopic.needsRevision,
      timeSpentMinutes: editingTopic.timeSpentMinutes,
      resourceUrls: editingTopic.resourceUrls,
    });
    setEditingTopic(null);
    addToast({ title: 'Topic updated', variant: 'success' });
  };

  const addResourceLink = () => {
    if (!editingTopic || !newResourceUrl.trim()) return;
    const label = newResourceLabel.trim() || newResourceUrl.trim();
    setEditingTopic({
      ...editingTopic,
      resourceUrls: [...editingTopic.resourceUrls, { label, url: newResourceUrl.trim() }],
    });
    setNewResourceLabel('');
    setNewResourceUrl('');
  };

  const expandAll = (open: boolean) => {
    const next: Record<string, boolean> = {};
    groupedSubjects.forEach((g) => {
      next[g.subject] = open;
    });
    setExpandedSubjects(next);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          domain === 'dev'
            ? 'Web Development Syllabus'
            : 'CS Fundamentals & System Design'
        }
        subtitle={
          domain === 'dev'
            ? `${totalCompleted}/${domainTopics.length} topics completed (${overallPct}%) across 18 subjects`
            : `${totalCompleted}/${domainTopics.length} core topics completed (${overallPct}%) · 32h total target (OOP 5h, DBMS 7h, OS 5h, CN 5h, LLD 5h, HLD 5h)`
        }
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => expandAll(true)}>
              Expand All
            </Button>
            <Button size="sm" variant="outline" onClick={() => expandAll(false)}>
              Collapse All
            </Button>
          </>
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-text-secondary">Overall Completion</span>
              <span className="font-semibold text-text-primary tabular-nums">
                {totalCompleted} / {domainTopics.length} ({overallPct}%)
              </span>
            </div>
            <ProgressBar value={overallPct} />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search topics..."
                className="pl-9 sm:w-52"
              />
            </div>
            <Select
              value={filter}
              onChange={(e) =>
                setFilter(e.target.value as 'all' | 'pending' | 'completed' | 'revision')
              }
              aria-label="Filter syllabus topics"
              className="sm:w-40"
            >
              <option value="all">All Topics</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="revision">Needs Revision</option>
            </Select>
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        {groupedSubjects.map((group) => {
          const isOpen = expandedSubjects[group.subject] ?? (search.length > 0 || group.order <= 2);
          const pct = group.allCount
            ? Math.round((group.completedCount / group.allCount) * 100)
            : 0;
          return (
            <Card key={group.subject}>
              <button
                type="button"
                onClick={() =>
                  setExpandedSubjects((prev) => ({
                    ...prev,
                    [group.subject]: !isOpen,
                  }))
                }
                className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-bg-elevated/40 rounded-xl"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-text-secondary shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-text-secondary shrink-0" />
                  )}
                  <span className="font-semibold text-sm text-text-primary truncate">
                    {group.subject}
                  </span>
                  {group.targetHours && (
                    <Badge variant="outline">{group.targetHours}h target</Badge>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-text-secondary tabular-nums">
                    {group.completedCount}/{group.allCount} ({pct}%)
                  </span>
                  <div className="hidden sm:block w-24">
                    <ProgressBar
                      value={pct}
                      colorClass={pct === 100 ? 'bg-emerald-500' : 'bg-accent'}
                    />
                  </div>
                </div>
              </button>

              {isOpen && (
                <CardContent className="border-t border-border pt-3 space-y-2">
                  {group.items.map((topic) => (
                    <div
                      key={topic.id}
                      className="flex flex-col gap-2 rounded-lg border border-border bg-bg p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={topic.completed}
                          onChange={() => toggleTopic(topic)}
                          aria-label={`Toggle ${topic.title}`}
                          className="mt-0.5 h-4 w-4 rounded accent-emerald-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-sm font-medium ${
                                topic.completed ? 'line-through text-text-muted' : 'text-text-primary'
                              }`}
                            >
                              {topic.title}
                            </span>
                            {topic.needsRevision && <Badge variant="warning">Revision</Badge>}
                          </div>
                          <p className="text-[11px] text-text-muted">
                            Confidence {topic.confidence}/5 · {topic.timeSpentMinutes}m spent
                            {topic.completedAt
                              ? ` · Completed ${formatDateDisplay(topic.completedAt.slice(0, 10), settings.dateFormat)}`
                              : ''}
                          </p>
                          {topic.notes && (
                            <p className="mt-1 text-xs text-text-secondary line-clamp-1">
                              {topic.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => flagForRevision(topic)}
                          title="Add to spaced repetition queue"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Revise</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingTopic({ ...topic })}
                        >
                          Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Topic Detail Modal */}
      <Modal
        open={Boolean(editingTopic)}
        onClose={() => setEditingTopic(null)}
        title={editingTopic ? `${editingTopic.subject} — ${editingTopic.title}` : 'Topic Details'}
      >
        {editingTopic && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">
                  Confidence (1–5)
                </label>
                <Select
                  value={editingTopic.confidence}
                  onChange={(e) =>
                    setEditingTopic({ ...editingTopic, confidence: Number(e.target.value) })
                  }
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">
                  Time Spent (minutes)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={editingTopic.timeSpentMinutes}
                  onChange={(e) =>
                    setEditingTopic({
                      ...editingTopic,
                      timeSpentMinutes: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingTopic.completed}
                  onChange={(e) =>
                    setEditingTopic({ ...editingTopic, completed: e.target.checked })
                  }
                  className="h-4 w-4 accent-emerald-500"
                />
                <span>Completed</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingTopic.needsRevision}
                  onChange={(e) =>
                    setEditingTopic({ ...editingTopic, needsRevision: e.target.checked })
                  }
                  className="h-4 w-4 accent-amber-500"
                />
                <span>Needs Revision</span>
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Notes</label>
              <Textarea
                value={editingTopic.notes}
                onChange={(e) => setEditingTopic({ ...editingTopic, notes: e.target.value })}
                placeholder="Key takeaways, edge cases, interview talking points..."
              />
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-medium text-text-secondary">Resource Links</p>
              {editingTopic.resourceUrls.map((link, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-accent hover:underline truncate"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span>{link.label}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTopic({
                        ...editingTopic,
                        resourceUrls: editingTopic.resourceUrls.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-red-400 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Input
                  value={newResourceLabel}
                  onChange={(e) => setNewResourceLabel(e.target.value)}
                  placeholder="Label"
                />
                <Input
                  value={newResourceUrl}
                  onChange={(e) => setNewResourceUrl(e.target.value)}
                  placeholder="https://..."
                />
                <Button type="button" variant="outline" onClick={addResourceLink}>
                  Add Link
                </Button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditingTopic(null)}>
                Cancel
              </Button>
              <Button onClick={saveTopicDetails}>Save Topic</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
