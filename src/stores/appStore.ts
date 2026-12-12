import { create } from 'zustand';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'warning' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppUIState {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => string;
  dismissToast: (id: string) => void;
  installPromptEvent: BeforeInstallPromptEvent | null;
  setInstallPromptEvent: (e: BeforeInstallPromptEvent | null) => void;
  swNeedsRefresh: boolean;
  setSwNeedsRefresh: (needs: boolean) => void;
  swUpdateFn: (() => Promise<void>) | null;
  setSwUpdateFn: (fn: (() => Promise<void>) | null) => void;
}

export const useAppStore = create<AppUIState>((set) => ({
  sidebarCollapsed: false,
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  toasts: [],
  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, toast.actionLabel ? 6500 : 4000);
    return id;
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  installPromptEvent: null,
  setInstallPromptEvent: (e) => set({ installPromptEvent: e }),
  swNeedsRefresh: false,
  setSwNeedsRefresh: (needs) => set({ swNeedsRefresh: needs }),
  swUpdateFn: null,
  setSwUpdateFn: (fn) => set({ swUpdateFn: fn }),
}));
