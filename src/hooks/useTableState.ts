import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { QueryParams, SortDirection, SortState } from '@/types/common';
import { useDebounce } from './useDebounce';

export interface TableStateOptions {
  defaultSort?: SortState;
  defaultPageSize?: number;
  /** Filter keys this table understands. Anything else in the URL is ignored. */
  filterKeys?: string[];
  /** Persist state in the URL so a filtered table can be shared as a link. */
  syncToUrl?: boolean;
}

export interface TableState {
  page: number;
  pageSize: number;
  search: string;
  /** Debounced copy — this is what feeds the query. */
  debouncedSearch: string;
  sort: SortState | undefined;
  filters: Record<string, string[]>;

  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setSearch: (search: string) => void;
  toggleSort: (field: string) => void;
  setFilter: (key: string, values: string[]) => void;
  clearFilters: () => void;
  activeFilterCount: number;
  /** Ready to hand straight to a service. */
  queryParams: QueryParams;
}

/**
 * Table state that survives a page refresh and can be shared as a URL.
 *
 * Every list screen uses this, which is why filtering, sorting and paging
 * behave identically on Lots, Components, Anomalies, Alerts and Reports —
 * none of them re-implements the logic.
 */
export function useTableState(options: TableStateOptions = {}): TableState {
  const { defaultSort, defaultPageSize = 25, filterKeys = [], syncToUrl = true } = options;

  const [searchParams, setSearchParams] = useSearchParams();
  const [localState, setLocalState] = useState({
    page: 1,
    pageSize: defaultPageSize,
    search: '',
    sort: defaultSort,
    filters: {} as Record<string, string[]>,
  });

  const readFilters = useCallback((): Record<string, string[]> => {
    if (!syncToUrl) return localState.filters;
    const output: Record<string, string[]> = {};
    filterKeys.forEach((key) => {
      const raw = searchParams.get(key);
      if (raw) output[key] = raw.split(',').filter(Boolean);
    });
    return output;
    // `filterKeys` is a literal array at every call site; stringify to keep the
    // identity stable without forcing every caller to memoise it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, syncToUrl, localState.filters, filterKeys.join(',')]);

  const page = syncToUrl ? Number(searchParams.get('page') ?? 1) : localState.page;
  const pageSize = syncToUrl ? Number(searchParams.get('size') ?? defaultPageSize) : localState.pageSize;
  const search = syncToUrl ? (searchParams.get('q') ?? '') : localState.search;
  const debouncedSearch = useDebounce(search, 320);

  const sortField = syncToUrl ? searchParams.get('sort') : localState.sort?.field;
  const sortDirection = (syncToUrl ? searchParams.get('dir') : localState.sort?.direction) as
    | SortDirection
    | null
    | undefined;

  const sort: SortState | undefined = sortField
    ? { field: sortField, direction: sortDirection === 'desc' ? 'desc' : 'asc' }
    : defaultSort;

  // Annotated explicitly: without it, inference through the `useCallback`
  // boundary can widen the values to `unknown` and break the reduce below.
  const filters: Record<string, string[]> = readFilters();

  const update = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      if (syncToUrl) {
        setSearchParams(
          (current) => {
            const next = new URLSearchParams(current);
            mutate(next);
            return next;
          },
          { replace: true },
        );
      } else {
        const next = new URLSearchParams();
        mutate(next);
        setLocalState((current) => ({
          page: Number(next.get('page') ?? current.page),
          pageSize: Number(next.get('size') ?? current.pageSize),
          search: next.get('q') ?? current.search,
          sort: next.get('sort')
            ? { field: next.get('sort') as string, direction: (next.get('dir') as SortDirection) ?? 'asc' }
            : current.sort,
          filters: current.filters,
        }));
      }
    },
    [setSearchParams, syncToUrl],
  );

  const setPage = useCallback(
    (nextPage: number) => update((params) => params.set('page', String(nextPage))),
    [update],
  );

  const setPageSize = useCallback(
    (size: number) =>
      update((params) => {
        params.set('size', String(size));
        params.set('page', '1');
      }),
    [update],
  );

  const setSearch = useCallback(
    (value: string) =>
      update((params) => {
        if (value) params.set('q', value);
        else params.delete('q');
        // A new search must reset paging, or the user lands on an empty page 4.
        params.set('page', '1');
      }),
    [update],
  );

  const toggleSort = useCallback(
    (field: string) =>
      update((params) => {
        const currentField = params.get('sort');
        const currentDirection = params.get('dir');
        if (currentField === field && currentDirection === 'asc') {
          params.set('dir', 'desc');
        } else {
          params.set('sort', field);
          params.set('dir', 'asc');
        }
      }),
    [update],
  );

  const setFilter = useCallback(
    (key: string, values: string[]) => {
      if (syncToUrl) {
        update((params) => {
          if (values.length) params.set(key, values.join(','));
          else params.delete(key);
          params.set('page', '1');
        });
      } else {
        setLocalState((current) => ({
          ...current,
          page: 1,
          filters: values.length
            ? { ...current.filters, [key]: values }
            : Object.fromEntries(Object.entries(current.filters).filter(([entry]) => entry !== key)),
        }));
      }
    },
    [syncToUrl, update],
  );

  const clearFilters = useCallback(() => {
    if (syncToUrl) {
      update((params) => {
        filterKeys.forEach((key) => params.delete(key));
        params.delete('q');
        params.set('page', '1');
      });
    } else {
      setLocalState((current) => ({ ...current, filters: {}, search: '', page: 1 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncToUrl, update, filterKeys.join(',')]);

  const activeFilterCount = Object.values(filters).reduce<number>(
    (total, values) => total + values.length,
    0,
  );

  const queryParams: QueryParams = useMemo(
    () => ({ page, pageSize, search: debouncedSearch, sort, filters }),
    [page, pageSize, debouncedSearch, sort, filters],
  );

  return {
    page,
    pageSize,
    search,
    debouncedSearch,
    sort,
    filters,
    setPage,
    setPageSize,
    setSearch,
    toggleSort,
    setFilter,
    clearFilters,
    activeFilterCount,
    queryParams,
  };
}
