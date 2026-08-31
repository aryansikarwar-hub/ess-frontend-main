import { useQuery } from '@tanstack/react-query';
import { searchService } from '@/services/searchService';
import { queryKeys } from './queryKeys';
import { useDebounce } from './useDebounce';

/** Global search. Below two characters no request is made at all. */
export function useSearch(query: string) {
  const debounced = useDebounce(query, 220);

  return useQuery({
    queryKey: queryKeys.search(debounced),
    queryFn: () => searchService.search(debounced),
    enabled: debounced.trim().length >= 2,
    staleTime: 30_000,
  });
}
