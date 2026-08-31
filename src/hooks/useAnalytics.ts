import { useQuery } from '@tanstack/react-query';
import type { AnalyticsFilters } from '@/types/analytics';
import { analyticsService } from '@/services/analyticsService';
import { queryKeys } from './queryKeys';

export function useAnalytics(filters?: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: queryKeys.analytics(filters),
    queryFn: () => analyticsService.getAnalytics(filters),
    placeholderData: (previous) => previous,
    // Analytics aggregates are expensive server-side and change slowly.
    staleTime: 2 * 60_000,
  });
}
