import { useEffect, useState } from 'react';
import { AppRouter } from '@/app/router/AppRouter';
import { ensureDatabaseSeeded } from '@/database/seed';
import { backupService } from '@/services/backupService';
import { gistSyncService, loadGistConfig, saveGistConfig } from '@/services/gistSyncService';
import { applyThemeToDocument, settingsService } from '@/services/settingsService';
import { useTimerStore } from '@/stores/timerStore';

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await ensureDatabaseSeeded();
        const settings = await settingsService.getSettings();
        applyThemeToDocument(settings.theme, settings.accentColor);
        await useTimerStore.getState().hydrate();

        // Optional non-destructive auto-pull from Private GitHub Gist when enabled
        const gistCfg = loadGistConfig();
        if (gistCfg.autoPullOnLoad && gistCfg.token && navigator.onLine) {
          void (async () => {
            try {
              const pulled = await gistSyncService.pullPreviewFromGist(gistCfg);
              if (
                pulled.preview.valid &&
                pulled.preview.payload &&
                (!gistCfg.lastSyncedAt ||
                  pulled.preview.payload.exportedAt > gistCfg.lastSyncedAt)
              ) {
                await backupService.importBackup(pulled.preview.payload, 'merge');
                saveGistConfig({
                  ...loadGistConfig(),
                  lastSyncedAt: pulled.preview.payload.exportedAt,
                });
              }
            } catch {
              // Silent background fallback if offline or token expired
            }
          })();
        }

        if (active) setReady(true);
      } catch (err) {
        console.error('Failed to initialize DevSprint database:', err);
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to initialize local database');
        }
      }
    })();

    // Background target completion polling when timer is running anywhere in the app
    const interval = setInterval(() => {
      void useTimerStore.getState().checkTargetCompletion();
    }, 1000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-6 text-center text-text-primary">
        <div className="max-w-md rounded-2xl border border-red-500/40 bg-bg-surface p-6 space-y-3">
          <h1 className="text-lg font-bold">Database Initialization Error</h1>
          <p className="text-sm text-text-secondary">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-text-secondary">
        <div className="flex flex-col items-center gap-3">
          <img src="./icons/logo.svg" alt="DevSprint" className="h-12 w-12 rounded-xl" />
          <p className="text-sm font-medium">Loading DevSprint workspace...</p>
        </div>
      </div>
    );
  }

  return <AppRouter />;
}

export default App;
