import { create } from 'zustand';
import type { AppNotification } from '@/types/notification';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  /** Milliseconds before auto-dismissal. `null` keeps it until dismissed. */
  duration: number | null;
  action?: { label: string; onClick: () => void };
}

interface NotificationState {
  /** Server-side notifications mirrored here for the bell badge. */
  items: AppNotification[];
  toasts: Toast[];

  setNotifications: (items: AppNotification[]) => void;
  /** Applied by the realtime channel when a new event arrives. */
  pushNotification: (notification: AppNotification) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;

  toast: (toast: Omit<Toast, 'id' | 'duration'> & { duration?: number | null }) => string;
  dismissToast: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  items: [],
  toasts: [],

  setNotifications(items) {
    set({ items });
  },

  pushNotification(notification) {
    set({ items: [notification, ...get().items] });
  },

  markRead(id) {
    set({
      items: get().items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    });
  },

  markAllRead() {
    set({ items: get().items.map((item) => ({ ...item, read: true })) });
  },

  toast(input) {
    const id = crypto.randomUUID();
    const duration = input.duration === undefined ? 5000 : input.duration;
    set({ toasts: [...get().toasts, { ...input, id, duration }] });

    if (duration !== null) {
      window.setTimeout(() => get().dismissToast(id), duration);
    }
    return id;
  },

  dismissToast(id) {
    set({ toasts: get().toasts.filter((toast) => toast.id !== id) });
  },
}));

/** Convenience wrapper so components can fire a toast without a hook. */
export const toast = {
  success: (title: string, description?: string) =>
    useNotificationStore.getState().toast({ variant: 'success', title, description }),
  error: (title: string, description?: string) =>
    useNotificationStore.getState().toast({ variant: 'error', title, description }),
  warning: (title: string, description?: string) =>
    useNotificationStore.getState().toast({ variant: 'warning', title, description }),
  info: (title: string, description?: string) =>
    useNotificationStore.getState().toast({ variant: 'info', title, description }),
};
