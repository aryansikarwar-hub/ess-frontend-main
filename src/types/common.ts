/** Shared vocabulary used across every domain module. */

/** ISO-8601 timestamp. Kept as a branded alias so intent survives refactors. */
export type ISODateString = string;

export const RISK_LEVELS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const HEALTH_STATUSES = ['healthy', 'monitoring', 'at-risk', 'critical'] as const;
export type HealthStatus = (typeof HEALTH_STATUSES)[number];

export const SEVERITIES = ['critical', 'warning', 'info'] as const;
export type Severity = (typeof SEVERITIES)[number];

export type TrendDirection = 'up' | 'down' | 'flat';

/** A metric together with the context needed to judge whether it is moving. */
export interface TrendPoint {
  label: string;
  value: number;
}

export interface Trend {
  direction: TrendDirection;
  /** Signed percentage change against the previous period. */
  changePercent: number;
  previousValue: number;
  periodLabel: string;
  /** Whether an upward movement is good news. Drives colour, not direction. */
  higherIsBetter: boolean;
  sparkline: number[];
}

/* -------------------------------------------------------------------------- */
/* Transport                                                                  */
/* -------------------------------------------------------------------------- */

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  pagination: PaginationMeta;
}

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  field: string;
  direction: SortDirection;
}

/**
 * The query envelope every list endpoint accepts. Services translate this into
 * query-string parameters; the mock layer applies it in memory with the same
 * semantics, so switching to the real API cannot change filtering behaviour.
 */
export interface QueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sort?: SortState;
  from?: ISODateString;
  to?: ISODateString;
  filters?: Record<string, string[] | undefined>;
}

export interface DateRange {
  from: ISODateString;
  to: ISODateString;
}

/** Normalised error shape produced by the Axios interceptor. */
export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
  /** Correlation id echoed by the gateway — quoted verbatim in support tickets. */
  traceId?: string;
}

export interface SelectOption {
  label: string;
  value: string;
  description?: string;
}
