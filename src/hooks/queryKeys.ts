import type { QueryParams } from '@/types/common';

/**
 * Centralised query keys.
 *
 * Every key starts with a stable namespace so a mutation can invalidate a whole
 * domain (`['lots']`) without needing to know which parameter combinations are
 * currently cached.
 */
export const queryKeys = {
  dashboard: ['dashboard'] as const,
  dashboardAlerts: ['dashboard', 'alerts'] as const,
  dashboardHeatmap: ['dashboard', 'heatmap'] as const,

  lots: (params?: QueryParams) => ['lots', params ?? {}] as const,
  lot: (id: string) => ['lots', 'detail', id] as const,
  lotSummary: (id: string) => ['lots', 'summary', id] as const,
  lotTimeline: (id: string) => ['lots', 'timeline', id] as const,
  lotOptions: ['lots', 'options'] as const,

  components: (params?: QueryParams) => ['components', params ?? {}] as const,
  component: (id: string) => ['components', 'detail', id] as const,
  componentsForLot: (lotId: string, params?: QueryParams) =>
    ['components', 'lot', lotId, params ?? {}] as const,
  explainability: (id: string) => ['components', 'explainability', id] as const,
  rootCause: (id: string) => ['components', 'root-cause', id] as const,

  measurements: (componentId: string, params?: QueryParams) =>
    ['measurements', componentId, params ?? {}] as const,
  series: (componentId: string, type: string) => ['measurements', 'series', componentId, type] as const,
  allSeries: (componentId: string) => ['measurements', 'series', componentId, 'all'] as const,

  predictions: (params?: QueryParams) => ['predictions', params ?? {}] as const,
  prediction: (componentId: string) => ['predictions', 'detail', componentId] as const,
  recommendations: ['predictions', 'recommendations'] as const,

  anomalies: (params?: QueryParams) => ['anomalies', params ?? {}] as const,
  anomaly: (id: string) => ['anomalies', 'detail', id] as const,
  anomalyStats: ['anomalies', 'stats'] as const,

  riskOverview: ['risk', 'overview'] as const,
  alerts: (params?: QueryParams) => ['risk', 'alerts', params ?? {}] as const,

  investigations: (params?: QueryParams) => ['investigations', params ?? {}] as const,
  investigation: (caseId: string) => ['investigations', 'detail', caseId] as const,

  uploads: ['ingestion', 'uploads'] as const,
  validationIssues: (uploadId: string) => ['ingestion', 'validation', uploadId] as const,

  analytics: (filters?: unknown) => ['analytics', filters ?? {}] as const,

  reports: (params?: QueryParams) => ['reports', params ?? {}] as const,

  notifications: ['notifications'] as const,
  notificationCounts: ['notifications', 'counts'] as const,

  models: ['mlops', 'models'] as const,
  drift: ['mlops', 'drift'] as const,
  trainingRuns: ['mlops', 'training-runs'] as const,

  users: (params?: QueryParams) => ['users', params ?? {}] as const,
  assignees: ['users', 'assignees'] as const,

  systemHealth: ['system', 'health'] as const,
  settings: ['system', 'settings'] as const,
  auditTrail: (params?: QueryParams) => ['system', 'audit', params ?? {}] as const,

  search: (query: string) => ['search', query] as const,
};
