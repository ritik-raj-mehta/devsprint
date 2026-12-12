import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useRevisions, useSettings } from '@/hooks/useAppData';
import { revisionRepository } from '@/repositories';
import { revisionService } from '@/services/revisionService';
import { useAppStore } from '@/stores/appStore';
import type { RevisionEntry } from '@/types';
import { formatDateDisplay, getTodayInTimezone } from '@/utils/date';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from '@/components/ui';

export function RevisionPage() {
  const settings = useSettings();
  const revisions = useRevisions();
  const { addToast } = useAppStore();
  const today = getTodayInTimezone(settings.timezone);

  const [tab, setTab] = useState<'today' | 'overdue' | 'upcoming' | 'history'>('today');
  const [addOpen, setAddOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState('DSA');
  const [customNotes, setCustomNotes] = useState('');

  const [reviewing, setReviewing] = useState<RevisionEntry | null>(null);
  const [reviewConfidence, setReviewConfidence] = useState(4);
  const [reviewNotes, setReviewNotes] = useState('');

  const [rescheduleItem, setRescheduleItem] = useState<RevisionEntry | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(today);

  const overdueList = useMemo(
    () =>
      revisions
        .filter((r) => r.status === 'pending' && r.dueDate < today)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [revisions, today]
  );

  const todayList = useMemo(
    () =>
      revisions
        .filter((r) => r.status === 'pending' && r.dueDate === today)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [revisions, today]
  );

  const upcomingList = useMemo(
    () =>
      revisions
        .filter((r) => r.status === 'pending' && r.dueDate > today)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [revisions, today]
  );

  const historyList = useMemo(
    () =>
      revisions
        .filter((r) => r.history.length > 0 || r.status === 'completed')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [revisions]
  );

  const activeList =
    tab === 'today'
      ? todayList
      : tab === 'overdue'
        ? overdueList
        : tab === 'upcoming'
          ? upcomingList
          : historyList;

  const handleAddCustomRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const res = await revisionService.scheduleForEntity({
      entityType: 'custom',
      entityId: `custom-${customTitle.trim().toLowerCase()}`,
      title: customTitle.trim(),
      category: customCategory,
      notes: customNotes,
    });
    setCustomTitle('');
    setCustomNotes('');
    setAddOpen(false);
    addToast({
      title: res.created ? 'Revision item scheduled' : 'Revision item already exists',
      variant: res.created ? 'success' : 'default',
    });
  };

  const handleConfirmRevision = async () => {
    if (!reviewing) return;
    const updated = await revisionService.markAsRevised(
      reviewing.id,
      reviewConfidence,
      reviewNotes
    );
    setReviewing(null);
    if (updated) {
      addToast({
        title:
          updated.status === 'completed'
            ? 'Revision cycle completed'
            : `Next revision on ${formatDateDisplay(updated.dueDate, settings.dateFormat)}`,
        description: 'Revision logged (unique DSA solved count unchanged).',
        variant: 'success',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Spaced Repetition Revision Queue"
        subtitle={`Configured intervals: Day ${settings.revisionIntervals.join(' → Day ')} (editable in Settings)`}
        actions={
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Add Revision Item</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Due Today"
          value={todayList.length}
          icon={<RefreshCw className="h-4 w-4" />}
        />
        <StatCard
          label="Overdue"
          value={overdueList.length}
          icon={<AlertTriangle className="h-4 w-4" />}
          accentClass="text-red-500"
        />
        <StatCard
          label="Upcoming"
          value={upcomingList.length}
          icon={<Calendar className="h-4 w-4" />}
          accentClass="text-amber-500"
        />
        <StatCard
          label="Completed Cycles"
          value={revisions.filter((r) => r.status === 'completed').length}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accentClass="text-emerald-500"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'today', label: `Today (${todayList.length})` },
            { id: 'overdue', label: `Overdue (${overdueList.length})` },
            { id: 'upcoming', label: `Upcoming (${upcomingList.length})` },
            { id: 'history', label: `History (${historyList.length})` },
          ] as { id: typeof tab; label: string }[]
        ).map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tab === t.id ? 'primary' : 'outline'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {activeList.length === 0 ? (
        <EmptyState
          icon={<RefreshCw className="h-6 w-6" />}
          title="No revision items in this view"
          description="Flag any DSA problem or syllabus topic for revision, or add a custom topic here."
        />
      ) : (
        <div className="space-y-3">
          {activeList.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="accent">{item.category}</Badge>
                    <Badge
                      variant={
                        item.status === 'completed'
                          ? 'success'
                          : item.dueDate < today
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {item.status === 'completed'
                        ? 'Completed'
                        : `Step ${item.stepIndex + 1}/${settings.revisionIntervals.length} · Day ${item.intervalDays}`}
                    </Badge>
                    <span className="text-xs text-text-muted">
                      Due: {formatDateDisplay(item.dueDate, settings.dateFormat)} · Confidence:{' '}
                      {item.confidence}/5
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-text-primary">{item.title}</h3>
                  {item.notes && <p className="text-xs text-text-secondary">{item.notes}</p>}
                  {item.history.length > 0 && (
                    <p className="text-[11px] text-text-muted">
                      Revised {item.history.length} time{item.history.length === 1 ? '' : 's'} (last:{' '}
                      {formatDateDisplay(
                        item.history[item.history.length - 1].revisedAt,
                        settings.dateFormat
                      )}
                      )
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {item.status === 'pending' && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setReviewing(item);
                        setReviewConfidence(item.confidence);
                        setReviewNotes(item.notes);
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Mark Revised</span>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRescheduleItem(item);
                      setRescheduleDate(item.dueDate);
                    }}
                  >
                    Reschedule
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    title="Reset revision cycle"
                    aria-label="Reset revision cycle"
                    onClick={() => revisionService.resetCycle(item.id)}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    title="Delete revision entry"
                    aria-label="Delete revision entry"
                    onClick={() => revisionRepository.remove(item.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add Custom Revision */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Schedule Revision Topic">
        <form onSubmit={handleAddCustomRevision} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Title *</label>
            <Input
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Dijkstra's Algorithm with Min-Heap"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Category</label>
            <Input
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="DSA / React / DBMS..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Notes</label>
            <Textarea
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Key recall points..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Schedule</Button>
          </div>
        </form>
      </Modal>

      {/* Mark Revised Modal */}
      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title="Complete Revision"
        description={reviewing?.title}
      >
        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Updated Confidence (1–5)
            </label>
            <Select
              value={reviewConfidence}
              onChange={(e) => setReviewConfidence(Number(e.target.value))}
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
              Revision Notes
            </label>
            <Textarea
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="What still felt tricky? What clicked immediately?"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewing(null)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmRevision}>Confirm Revised</Button>
          </div>
        </div>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleItem)}
        onClose={() => setRescheduleItem(null)}
        title="Reschedule Revision"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <Input
            type="date"
            value={rescheduleDate}
            onChange={(e) => setRescheduleDate(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRescheduleItem(null)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (rescheduleItem) {
                  await revisionService.reschedule(rescheduleItem.id, rescheduleDate);
                  setRescheduleItem(null);
                  addToast({ title: 'Revision rescheduled', variant: 'success' });
                }
              }}
            >
              Save Date
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
