import type { RiskLevel } from './common';

export const SEARCH_ENTITIES = ['lot', 'component', 'test', 'alert', 'report', 'anomaly'] as const;
export type SearchEntity = (typeof SEARCH_ENTITIES)[number];

export const SEARCH_ENTITY_LABELS: Record<SearchEntity, string> = {
  lot: 'Lots',
  component: 'Components',
  test: 'Tests',
  alert: 'Alerts',
  report: 'Reports',
  anomaly: 'Anomalies',
};

export interface SearchResult {
  id: string;
  entity: SearchEntity;
  title: string;
  subtitle: string;
  href: string;
  /** Optional risk indicator so the palette can colour a hit at a glance. */
  riskLevel?: RiskLevel;
  meta?: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  tookMs: number;
}
