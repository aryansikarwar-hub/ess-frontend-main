import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '@/services/notificationService';
import { useNotificationStore } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useNotifications() {
  const setNotifications = useNotificationStore((state) => state.setNotifications);

  const query = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: () => notificationService.getNotifications(),
    refetchInterval: 60_000,
  });

  // Mirror into the store so the navbar badge does not need its own request.
  useEffect(() => {
    if (query.data) setNotifications(query.data);
  }, [query.data, setNotifications]);

  return query;
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const markRead = useNotificationStore((state) => state.markRead);

  return useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onMutate: (id) => {
      // Optimistic: the badge should drop the instant the row is opened.
      markRead(id);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const markAllRead = useNotificationStore((state) => state.markAllRead);

  return useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onMutate: () => markAllRead(),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
