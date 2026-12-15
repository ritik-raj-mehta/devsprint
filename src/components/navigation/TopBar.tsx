import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CloudUpload,
  Moon,
  Plus,
  Sun,
  Timer as TimerIcon,
  WifiOff,
} from 'lucide-react';
import { useSettings } from '@/hooks/useAppData';
import { gistSyncService, loadGistConfig } from '@/services/gistSyncService';
import { settingsService } from '@/services/settingsService';
import { useAppStore } from '@/stores/appStore';
import { computeElapsedMs, useTimerStore } from '@/stores/timerStore';
import { formatDateDisplay, formatStopwatch, getTodayInTimezone } from '@/utils/date';
import { getPreparationTimelineState } from '@/utils/progress';
import { Button, Badge } from '@/components/ui';

export function TopBar() {
  const settings = useSettings();
  const { timer } = useTimerStore();
  const { addToast } = useAppStore();
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [, setTick] = useState(0);
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (timer.status !== 'running') return;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [timer.status]);

  const today = getTodayInTimezone(settings.timezone);
  const timeline = getPreparationTimelineState(today, settings);

  const elapsedMs = computeElapsedMs(timer);
  const displaySeconds =
    timer.targetMs !== null && timer.mode !== 'stopwatch'
      ? Math.max(0, Math.ceil((timer.targetMs - elapsedMs) / 1000))
      : Math.floor(elapsedMs / 1000);

  const cycleTheme = async () => {
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    await settingsService.updateSettings({ theme: next });
  };

  const daysSinceBackup = settings.lastBackupAt
    ? Math.floor((Date.now() - new Date(settings.lastBackupAt).getTime()) / 86_400_000)
    : null;
  const showBackupHint =
    daysSinceBackup === null || daysSinceBackup >= settings.backupReminderDays;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-bg-surface/95 px-3 sm:px-5 backdrop-blur-sm pt-safe">
      <div className="flex items-center gap-2.5 min-w-0">
        <Link to="/" className="flex items-center gap-2 lg:hidden shrink-0">
          <img src="./icons/logo.svg" alt="DevSprint" className="h-7 w-7 rounded-md" />
          <span className="font-bold text-sm text-text-primary">DevSprint</span>
        </Link>

        <div className="hidden sm:flex items-center gap-2 text-xs text-text-secondary">
          <span className="font-medium text-text-primary">
            {formatDateDisplay(today, settings.dateFormat)}
          </span>
          <span aria-hidden="true">·</span>
          {timeline.phase === 'upcoming' && (
            <Badge variant="accent">Starts in {timeline.daysUntilStart}d</Badge>
          )}
          {timeline.phase === 'active' && (
            <Badge variant="accent">
              Day {timeline.currentDay}/{settings.totalDays} · W{timeline.currentWeek}
            </Badge>
          )}
          {timeline.phase === 'completed' && (
            <Badge variant="success">Sprint Done (+{timeline.daysPastEnd}d)</Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {!online && (
          <Badge variant="warning" className="hidden xs:inline-flex">
            <WifiOff className="h-3 w-3" />
            Offline
          </Badge>
        )}

        {online && loadGistConfig().token && (
          <Button
            size="sm"
            variant="ghost"
            disabled={syncingCloud}
            onClick={async () => {
              setSyncingCloud(true);
              try {
                const res = await gistSyncService.syncNow();
                if (res.direction === 'pulled') {
                  await useTimerStore.getState().hydrate();
                  addToast({ title: 'Synced latest data from cloud', variant: 'success' });
                } else {
                  addToast({ title: 'Synced to GitHub Gist', variant: 'success' });
                }
              } catch (err) {
                addToast({
                  title: 'Cloud sync failed',
                  description: err instanceof Error ? err.message : 'Check Settings',
                  variant: 'error',
                });
              } finally {
                setSyncingCloud(false);
              }
            }}
            title="Sync progress and active timer with Private GitHub Gist"
            aria-label="Sync to cloud"
          >
            <CloudUpload className="h-4 w-4 text-accent" />
            <span className="hidden md:inline">{syncingCloud ? 'Syncing...' : 'Sync'}</span>
          </Button>
        )}

        {timer.status !== 'idle' && (
          <Link
            to="/timer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-2.5 py-1.5 text-xs font-semibold text-accent tabular-nums"
          >
            <TimerIcon className="h-3.5 w-3.5 animate-pulse" />
            <span>{formatStopwatch(displaySeconds)}</span>
          </Link>
        )}

        {showBackupHint && (
          <Link
            to="/settings"
            title="Backup reminder: export your local IndexedDB progress"
            className="hidden md:inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-500 hover:bg-amber-500/20"
          >
            <AlertCircle className="h-3.5 w-3.5" />
            <span>Backup due</span>
          </Link>
        )}

        <Link to="/today" className="hidden sm:inline-flex">
          <Button size="sm" variant="outline">
            <Plus className="h-3.5 w-3.5" />
            <span>Today</span>
          </Button>
        </Link>

        <Button
          variant="ghost"
          size="icon"
          onClick={cycleTheme}
          aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {settings.theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>
      </div>
    </header>
  );
}
