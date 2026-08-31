import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AnomalyStatus } from '@/types/anomaly';
import type { QueryParams } from '@/types/common';
import { anomalyService } from '@/services/anomalyService';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useAnomalies(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.anomalies(params),
    queryFn: () => anomalyService.getAnomalies(params),
    placeholderData: (previous) => previous,
  });
}

export function useAnomaly(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.anomaly(id ?? ''),
    queryFn: () => anomalyService.getAnomalyById(id as string),
    enabled: Boolean(id),
  });
}

export function useAnomalyStats() {
  return useQuery({
    queryKey: queryKeys.anomalyStats,
    queryFn: () => anomalyService.getStats(),
  });
}

export function useUpdateAnomalyStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status, assignedTo }: { id: string; status: AnomalyStatus; assignedTo?: string }) =>
      anomalyService.updateStatus(id, status, assignedTo),
    onSuccess: (anomaly) => {
      // Invalidate the whole domain — the list, the detail and the stat tiles
      // all derive from the same records.
      queryClient.invalidateQueries({ queryKey: ['anomalies'] });
      toast.success(`${anomaly.anomalyId} updated`, `Status set to ${anomaly.status}.`);
    },
    onError: () => toast.error('Update failed', 'The anomaly status could not be changed.'),
  });
}
