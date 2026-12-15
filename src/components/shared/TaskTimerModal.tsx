import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Play } from 'lucide-react';
import { Badge, Button, Input, Modal } from '@/components/ui';
import { taskRepository } from '@/repositories';
import { useAppStore } from '@/stores/appStore';
import { useTimerStore } from '@/stores/timerStore';
import type { StudyTask } from '@/types';

const PRESET_MINUTES = [15, 25, 45, 60, 90, 120];

export interface TaskTimerModalProps {
  task: StudyTask | null;
  onClose: () => void;
}

export function TaskTimerModal({ task, onClose }: TaskTimerModalProps) {
  const navigate = useNavigate();
  const addToast = useAppStore((s) => s.addToast);
  const { timer, setCustomMinutes, configure, start, stopAndSave } = useTimerStore();

  const [minutes, setMinutes] = useState<number>(45);
  const [autoCompleteTask, setAutoCompleteTask] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!task) return;
    setMinutes(Math.max(1, Math.min(360, task.estimatedMinutes || 45)));
    setAutoCompleteTask(true);
    setSubmitting(false);
  }, [task]);

  if (!task) return null;

  const isAnotherTimerActive = timer.status !== 'idle';
  const safeMinutes = Math.max(1, Math.min(360, Math.round(minutes) || 1));

  const beginTaskTimer = async (stopExistingFirst: boolean) => {
    setSubmitting(true);
    try {
      if (stopExistingFirst) {
        await stopAndSave();
      }
      await taskRepository.setTaskStatus(task.id, 'in_progress');
      setCustomMinutes(safeMinutes);
      await configure({
        mode: 'custom',
        category: task.category,
        taskId: task.id,
        targetMs: safeMinutes * 60_000,
        autoCompleteTask,
      });
      await start();
      addToast({
        title: `Started ${safeMinutes}m timer`,
        description: autoCompleteTask
          ? `${task.title} will auto-complete when the timer finishes.`
          : `${task.title} is now In Progress.`,
        variant: 'success',
      });
      onClose();
      navigate('/timer');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title="Start Task Timer"
      description="Set how long you want to study this task. You can pause, resume, stop early, or complete it manually anytime."
      maxWidth="max-w-md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void beginTaskTimer(isAnotherTimerActive);
        }}
        className="space-y-4"
      >
        <div className="rounded-xl border border-border bg-bg p-3">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <Badge variant="accent">{task.category}</Badge>
            <Badge variant="outline">Est {task.estimatedMinutes}m</Badge>
          </div>
          <p className="text-sm font-semibold text-text-primary">{task.title}</p>
        </div>

        {isAnotherTimerActive && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300 space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
              <p>
                Another study timer is currently <strong>{timer.status}</strong>. Only one timer can
                run at a time. You can open it or stop &amp; save it to start this task.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                onClose();
                navigate('/timer');
              }}
            >
              Open Active Timer
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <label
            htmlFor="task-timer-duration-input"
            className="block text-xs font-medium text-text-secondary"
          >
            Timer Duration (minutes)
          </label>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-text-muted shrink-0" />
            <Input
              id="task-timer-duration-input"
              type="number"
              min={1}
              max={360}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value) || 1)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {PRESET_MINUTES.map((preset) => (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={safeMinutes === preset ? 'primary' : 'outline'}
                onClick={() => setMinutes(preset)}
              >
                {preset}m
              </Button>
            ))}
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-border bg-bg p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={autoCompleteTask}
            onChange={(e) => setAutoCompleteTask(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border accent-accent"
          />
          <div className="space-y-0.5 text-xs">
            <span className="font-medium text-text-primary flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Mark task Done automatically when timer finishes
            </span>
            <p className="text-text-muted">
              Stopping early logs your studied minutes without completing the task. You can also
              mark it Done manually anytime.
            </p>
          </div>
        </label>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            <Play className="h-4 w-4" />
            <span>
              {isAnotherTimerActive
                ? `Stop & Save Active, Start ${safeMinutes}m`
                : `Start ${safeMinutes}m Timer`}
            </span>
          </Button>
        </div>
      </form>
    </Modal>
  );
}
