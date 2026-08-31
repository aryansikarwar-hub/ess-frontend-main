import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryParams } from '@/types/common';
import { riskService } from '@/services/riskService';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useRiskOverview() {
  return useQuery({
    queryKey: queryKeys.riskOverview,
    queryFn: () => riskService.getRiskOverview(),
  });
}

export function useAlerts(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.alerts(params),
    queryFn: () => riskService.getAlerts(params),
    placeholderData: (previous) => previous,
  });
}

export function useAcknowledgeAlert() {
  const queryClient = useQueryClient();
  const userName = useAuthStore((state) => state.user?.name ?? 'Unknown user');

  return useMutation({
    mutationFn: (alertId: string) => riskService.acknowledgeAlert(alertId, userName),
    onSuccess: (alert) => {
      queryClient.invalidateQueries({ queryKey: ['risk'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardAlerts });
      toast.success(`${alert.alertId} acknowledged`);
    },
    onError: () => toast.error('Could not acknowledge the alert'),
  });
}

export function useAssignAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ alertId, assignedTo }: { alertId: string; assignedTo: string }) =>
      riskService.assignAlert(alertId, assignedTo),
    onSuccess: (alert) => {
      queryClient.invalidateQueries({ queryKey: ['risk'] });
      toast.success(`${alert.alertId} assigned`, `Now owned by ${alert.assignedTo}.`);
    },
    onError: () => toast.error('Could not assign the alert'),
  });
}
