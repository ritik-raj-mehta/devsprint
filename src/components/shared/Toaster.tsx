import { X } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui';

export function Toaster() {
  const { toasts, dismissToast } = useAppStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 right-3 z-[60] flex max-w-sm flex-col gap-2 sm:bottom-5 sm:right-5 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const ring =
          toast.variant === 'success'
            ? 'border-emerald-500/40'
            : toast.variant === 'warning'
              ? 'border-amber-500/40'
              : toast.variant === 'error'
                ? 'border-red-500/40'
                : 'border-border';

        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-start justify-between gap-3 rounded-xl border bg-bg-surface p-3.5 shadow-xl animate-fade-in',
              ring
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-text-primary">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-text-secondary">{toast.description}</p>
              )}
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    dismissToast(toast.id);
                  }}
                  className="mt-2 inline-flex text-xs font-semibold text-accent hover:underline"
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 min-h-[28px] min-w-[28px]"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
