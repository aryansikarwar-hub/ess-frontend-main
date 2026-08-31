import type { Paginated, QueryParams, SortDirection } from '@/types/common';

/**
 * In-memory query engine used by the mock services.
 *
 * It deliberately mirrors the semantics the backend will implement — case
 * insensitive substring search, multi-value OR within a filter and AND across
 * filters, stable sort, 1-indexed pages — so behaviour does not shift when
 * `VITE_USE_MOCKS` is switched off.
 */

export function searchRows<T>(rows: T[], search: string | undefined, fields: (keyof T)[]): T[] {
  if (!search || !search.trim()) return rows;
  const needle = search.trim().toLowerCase();
  return rows.filter((row) =>
    fields.some((field) => {
      const value = row[field] as unknown;
      return value !== null && value !== undefined && String(value).toLowerCase().includes(needle);
    }),
  );
}

export function filterRows<T>(rows: T[], filters: QueryParams['filters']): T[] {
  if (!filters) return rows;
  const active = Object.entries(filters).filter(
    (entry): entry is [string, string[]] => Array.isArray(entry[1]) && entry[1].length > 0,
  );
  if (active.length === 0) return rows;

  return rows.filter((row) =>
    active.every(([key, values]) => {
      // `key` is a runtime string, so the row is widened before indexing.
      const value = (row as unknown as Record<string, unknown>)[key];
      if (Array.isArray(value)) {
        return value.some((entry) => values.includes(String(entry)));
      }
      return values.includes(String(value));
    }),
  );
}

export function sortRows<T>(rows: T[], field: string | undefined, direction: SortDirection = 'asc'): T[] {
  if (!field) return rows;
  const factor = direction === 'asc' ? 1 : -1;
  // `toSorted` is not available in the supported browser matrix; copy first so
  // the caller's array is never mutated.
  return [...rows].sort((a, b) => {
    const left = (a as unknown as Record<string, unknown>)[field];
    const right = (b as unknown as Record<string, unknown>)[field];
    if (left === right) return 0;
    if (left === null || left === undefined) return 1;
    if (right === null || right === undefined) return -1;
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * factor;
    return String(left).localeCompare(String(right), 'en', { numeric: true }) * factor;
  });
}

export function paginate<T>(rows: T[], page = 1, pageSize = 25): Paginated<T> {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    pagination: { page: safePage, pageSize, total, totalPages },
  };
}

/** Search → filter → sort → paginate, in the order the backend applies them. */
export function queryCollection<T>(
  rows: T[],
  params: QueryParams | undefined,
  searchFields: (keyof T)[],
): Paginated<T> {
  const searched = searchRows(rows, params?.search, searchFields);
  const filtered = filterRows(searched, params?.filters);
  const sorted = sortRows(filtered, params?.sort?.field, params?.sort?.direction ?? 'asc');
  return paginate(sorted, params?.page ?? 1, params?.pageSize ?? 25);
}

export function groupBy<T, K extends string>(rows: T[], keyOf: (row: T) => K): Record<K, T[]> {
  return rows.reduce((accumulator, row) => {
    const key = keyOf(row);
    (accumulator[key] ??= []).push(row);
    return accumulator;
  }, {} as Record<K, T[]>);
}

export function countBy<T, K extends string>(rows: T[], keyOf: (row: T) => K): Record<K, number> {
  return rows.reduce((accumulator, row) => {
    const key = keyOf(row);
    accumulator[key] = (accumulator[key] ?? 0) + 1;
    return accumulator;
  }, {} as Record<K, number>);
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower] as number;
  const weight = index - lower;
  return (sorted[lower] as number) * (1 - weight) + (sorted[upper] as number) * weight;
}

export function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = average(values);
  const variance = average(values.map((value) => (value - mean) ** 2));
  return Math.sqrt(variance);
}

export function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}
