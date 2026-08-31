import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '@/services/dashboardService';
import { queryKeys } from './queryKeys';

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => dashboardService.getDashboard(),
    // The overview is the first screen of the day and should not sit stale.
    staleTime: 60_000,
  });
}

export function useRecentAlerts() {
  return useQuery({
    queryKey: queryKeys.dashboardAlerts,
    queryFn: () => dashboardService.getRecentAlerts(),
  });
}

export function useLotHeatmap() {
  return useQuery({
    queryKey: queryKeys.dashboardHeatmap,
    queryFn: () => dashboardService.getLotHeatmap(),
  });
}
