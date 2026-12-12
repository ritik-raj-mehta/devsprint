import { useEffect } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaPrompts() {
  const {
    installPromptEvent,
    setInstallPromptEvent,
    swNeedsRefresh,
    setSwNeedsRefresh,
    swUpdateFn,
    setSwUpdateFn,
  } = useAppStore();

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('SW registration error', error);
    },
  });

  useEffect(() => {
    setSwNeedsRefresh(needRefresh);
    setSwUpdateFn(() => updateServiceWorker(true));
  }, [needRefresh, setSwNeedsRefresh, setSwUpdateFn, updateServiceWorker]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [setInstallPromptEvent]);

  if (!swNeedsRefresh && !installPromptEvent) return null;

  return (
    <div className="flex flex-col gap-2 px-4 pt-3 sm:px-6">
      {swNeedsRefresh && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/40 bg-accent-soft px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-text-primary">
            <RefreshCw className="h-4 w-4 text-accent" />
            <span>A new version of DevSprint is ready offline.</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                swUpdateFn?.();
                setNeedRefresh(false);
              }}
            >
              Update now
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setNeedRefresh(false);
                setSwNeedsRefresh(false);
              }}
              aria-label="Dismiss update banner"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {installPromptEvent && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-bg-surface px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-text-primary">
            <Download className="h-4 w-4 text-accent" />
            <span>Install DevSprint as an offline desktop or mobile app.</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={async () => {
                await installPromptEvent.prompt();
                await installPromptEvent.userChoice;
                setInstallPromptEvent(null);
              }}
            >
              Install App
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setInstallPromptEvent(null)}
              aria-label="Dismiss install prompt"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
