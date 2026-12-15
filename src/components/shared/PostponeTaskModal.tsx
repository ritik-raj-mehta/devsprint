import { useEffect, useState } from 'react';
import { Calendar, ArrowRight } from 'lucide-react';
import { Badge, Button, Input, Modal } from '@/components/ui';
import { taskRepository } from '@/repositories';
import { useAppStore } from '@/stores/appStore';
import type { DateFormatOption, StudyTask } from '@/types';
import { addDaysToDateStr, formatDateDisplay, isValidISODate } from '@/utils/date';

export interface PostponeTaskModalProps {
  task: StudyTask | null;
  today: string;
  dateFormat: DateFormatOption;
  onClose: () => void;
}

export function PostponeTaskModal({ task, today, dateFormat, onClose }: PostponeTaskModalProps) {
  const addToast = useAppStore((s) => s.addToast);
  const [targetDate, setTargetDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const baseDate = task ? (task.scheduledDate < today ? today : task.scheduledDate) : today;

  useEffect(() => {
    if (!task) return;
    const base = task.scheduledDate < today ? today : task.scheduledDate;
    setTargetDate(addDaysToDateStr(base, 1));
    setSubmitting(false);
  }, [task, today]);

  if (!task) return null;

  const validTarget = isValidISODate(targetDate);

  const handleMoveToDate = async () => {
    if (!validTarget) return;
    setSubmitting(true);
    const prevDate = task.scheduledDate;
    const prevStatus = task.status;
    try {
      await taskRepository.updateTask(task.id, {
        scheduledDate: targetDate,
        status: 'pending',
      });
      addToast({
        title: `Moved to ${formatDateDisplay(targetDate, dateFormat)}`,
        description: `${task.title} set to Pending on the new date.`,
        variant: 'success',
        actionLabel: 'Undo',
        onAction: () => {
          void taskRepository.updateTask(task.id, {
            scheduledDate: prevDate,
            status: prevStatus,
          });
        },
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeepPostponedHere = async () => {
    setSubmitting(true);
    const prevStatus = task.status;
    try {
      await taskRepository.setTaskStatus(task.id, 'postponed');
      addToast({
        title: 'Marked postponed',
        description: `Kept on ${formatDateDisplay(task.scheduledDate, dateFormat)}.`,
        variant: 'warning',
        actionLabel: 'Undo',
        onAction: () => {
          void taskRepository.setTaskStatus(task.id, prevStatus);
        },
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const presets = [
    { label: 'Tomorrow', date: addDaysToDateStr(baseDate, 1) },
    { label: '+2 Days', date: addDaysToDateStr(baseDate, 2) },
    { label: '+3 Days', date: addDaysToDateStr(baseDate, 3) },
    { label: '+1 Week', date: addDaysToDateStr(baseDate, 7) },
  ];

  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title="Postpone & Reschedule Task"
      description="Pick a new date to move this task, or keep it marked Postponed on its current date."
      maxWidth="max-w-md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleMoveToDate();
        }}
        className="space-y-4"
      >
        <div className="rounded-xl border border-border bg-bg p-3">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <Badge variant="accent">{task.category}</Badge>
            <Badge variant="outline">
              Current: {formatDateDisplay(task.scheduledDate, dateFormat)}
            </Badge>
          </div>
          <p className="text-sm font-semibold text-text-primary">{task.title}</p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="postpone-target-date"
            className="block text-xs font-medium text-text-secondary"
          >
            Move to Date
          </label>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-text-muted shrink-0" />
            <Input
              id="postpone-target-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              required
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {presets.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                size="sm"
                variant={targetDate === preset.date ? 'primary' : 'outline'}
                onClick={() => setTargetDate(preset.date)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
          <p className="text-[11px] text-text-muted">
            Moving sets the task back to Pending on the chosen date so it shows up on that day&apos;s
            planner and clears from Overdue.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleKeepPostponedHere()}
            disabled={submitting}
          >
            Keep Here as Postponed
          </Button>
          <Button type="submit" disabled={submitting || !validTarget}>
            <span>Move to {validTarget ? formatDateDisplay(targetDate, dateFormat) : 'Date'}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </Modal>
  );
}
