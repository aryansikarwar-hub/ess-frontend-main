import { useQuery } from '@tanstack/react-query';
import type { QueryParams } from '@/types/common';
import { lotService } from '@/services/lotService';
import { queryKeys } from './queryKeys';

export function useLots(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.lots(params),
    queryFn: () => lotService.getLots(params),
    // Keeps the previous page visible while the next one loads, so the table
    // does not collapse to a skeleton on every pagination click.
    placeholderData: (previous) => previous,
  });
}

export function useLot(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.lot(id ?? ''),
    queryFn: () => lotService.getLotById(id as string),
    enabled: Boolean(id),
  });
}

export function useLotSummary(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.lotSummary(id ?? ''),
    queryFn: () => lotService.getLotSummary(id as string),
    enabled: Boolean(id),
  });
}

export function useLotTimeline(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.lotTimeline(id ?? ''),
    queryFn: () => lotService.getLotTimeline(id as string),
    enabled: Boolean(id),
  });
}

export function useLotOptions() {
  return useQuery({
    queryKey: queryKeys.lotOptions,
    queryFn: () => lotService.getLotOptions(),
    // Filter dropdowns do not need to refetch on every mount.
    staleTime: 10 * 60_000,
  });
}
