import { get, post } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { resolve } from '@/api/mockTransport';
import type { AppNotification, NotificationCounts } from '@/types/notification';
import { countNotifications, mockNotifications } from '@/data/mockNotifications';

let notifications: AppNotification[] = [...mockNotifications];

export const notificationService = {
  async getNotifications(): Promise<AppNotification[]> {
    return resolve(
      () => notifications,
      () => get<AppNotification[]>(endpoints.notifications.list),
    );
  },

  async getCounts(): Promise<NotificationCounts> {
    return resolve(
      () => countNotifications(notifications),
      () => get<NotificationCounts>(endpoints.notifications.counts),
    );
  },

  async markRead(id: string): Promise<AppNotification[]> {
    return resolve(
      () => {
        notifications = notifications.map((notification) =>
          notification.id === id ? { ...notification, read: true } : notification,
        );
        return notifications;
      },
      async () => {
        await post<void>(endpoints.notifications.markRead(id));
        return get<AppNotification[]>(endpoints.notifications.list);
      },
    );
  },

  async markAllRead(): Promise<AppNotification[]> {
    return resolve(
      () => {
        notifications = notifications.map((notification) => ({ ...notification, read: true }));
        return notifications;
      },
      async () => {
        await post<void>(endpoints.notifications.markAllRead);
        return get<AppNotification[]>(endpoints.notifications.list);
      },
    );
  },
};
