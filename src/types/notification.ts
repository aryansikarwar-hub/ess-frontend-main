import type { ISODateString } from './common';

export const NOTIFICATION_CATEGORIES = ['critical', 'warning', 'information', 'system'] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: ISODateString;
  read: boolean;
  /** In-app destination, e.g. `/components/COMP-TEMP-1024`. */
  href: string | null;
  source: string;
  actor: string | null;
  metadata?: Record<string, string>;
}

export interface NotificationCounts {
  total: number;
  unread: number;
  critical: number;
  warning: number;
  information: number;
  system: number;
}
