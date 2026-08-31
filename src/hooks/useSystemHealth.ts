import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PlatformSettings } from '@/types/system';
import type { QueryParams } from '@/types/common';
import { systemService } from '@/services/systemService';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useSystemHealth() {
  return useQuery({
    queryKey: queryKeys.systemHealth,
    queryFn: () => systemService.getSystemHealth(),
    // The navbar indicator should not go stale while an incident is unfolding.
    refetchInterval: 30_000,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: () => systemService.getSettings(),
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ section, values }: { section: keyof PlatformSettings; values: Record<string, unknown> }) =>
      systemService.updateSettings(section, values),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.settings });
      toast.success('Settings saved', `${String(variables.section)} settings were updated.`);
    },
    onError: () => toast.error('Settings not saved', 'The change was rejected. Please try again.'),
  });
}

export function useAuditTrail(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.auditTrail(params),
    queryFn: () => systemService.getAuditTrail(params),
    placeholderData: (previous) => previous,
  });
}
