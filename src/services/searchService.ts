import { get } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { resolve } from '@/api/mockTransport';
import type { SearchResponse, SearchResult } from '@/types/search';
import { mockLots } from '@/data/mockLots';
import { mockComponents } from '@/data/mockComponents';
import { mockAlerts } from '@/data/mockAlerts';
import { mockAnomalies } from '@/data/mockAnomalies';
import { mockReports } from '@/data/mockReports';
import { formatDate } from '@/utils/dateUtils';

const PER_ENTITY_LIMIT = 5;

/**
 * Command-palette search across every addressable entity.
 *
 * Matching is a case-insensitive substring over the fields an engineer would
 * actually type — identifiers, product names, failure modes. Results are capped
 * per entity rather than globally so a query matching 300 components never
 * buries the one lot the user was looking for.
 */
function searchLocally(query: string): SearchResult[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];

  const results: SearchResult[] = [];

  mockLots
    .filter(
      (lot) =>
        lot.lotNumber.toLowerCase().includes(needle) ||
        lot.product.toLowerCase().includes(needle) ||
        lot.batch.toLowerCase().includes(needle) ||
        lot.customer.toLowerCase().includes(needle),
    )
    .slice(0, PER_ENTITY_LIMIT)
    .forEach((lot) => {
      results.push({
        id: lot.id,
        entity: 'lot',
        title: lot.lotNumber,
        subtitle: `${lot.product} · ${lot.batch}`,
        href: `/lots/${lot.id}`,
        riskLevel: lot.riskLevel,
        meta: `Health ${lot.healthScore.toFixed(0)}%`,
      });
    });

  mockComponents
    .filter(
      (component) =>
        component.componentId.toLowerCase().includes(needle) ||
        component.type.toLowerCase().includes(needle) ||
        component.serialNumber.toLowerCase().includes(needle) ||
        component.manufacturer.toLowerCase().includes(needle),
    )
    .slice(0, PER_ENTITY_LIMIT)
    .forEach((component) => {
      results.push({
        id: component.componentId,
        entity: 'component',
        title: component.componentId,
        subtitle: `${component.type} · ${component.lotNumber}`,
        href: `/components/${component.componentId}`,
        riskLevel: component.riskLevel,
        meta: `Risk ${component.riskScore}`,
      });
    });

  mockLots
    .filter((lot) => lot.essProfile.toLowerCase().includes(needle) || lot.chamberId.toLowerCase().includes(needle))
    .slice(0, PER_ENTITY_LIMIT)
    .forEach((lot) => {
      results.push({
        id: `${lot.id}-test`,
        entity: 'test',
        title: lot.essProfile,
        subtitle: `${lot.lotNumber} · Chamber ${lot.chamberId}`,
        href: `/lots/${lot.id}`,
        meta: formatDate(lot.testDate),
      });
    });

  mockAlerts
    .filter(
      (alert) =>
        alert.alertId.toLowerCase().includes(needle) ||
        alert.title.toLowerCase().includes(needle) ||
        (alert.componentId?.toLowerCase().includes(needle) ?? false),
    )
    .slice(0, PER_ENTITY_LIMIT)
    .forEach((alert) => {
      results.push({
        id: alert.alertId,
        entity: 'alert',
        title: alert.alertId,
        subtitle: alert.title,
        href: `/risk-alerts?alert=${alert.alertId}`,
        riskLevel: alert.riskLevel,
        meta: alert.status,
      });
    });

  mockAnomalies
    .filter(
      (anomaly) =>
        anomaly.anomalyId.toLowerCase().includes(needle) ||
        anomaly.componentId.toLowerCase().includes(needle) ||
        anomaly.model.toLowerCase().includes(needle),
    )
    .slice(0, PER_ENTITY_LIMIT)
    .forEach((anomaly) => {
      results.push({
        id: anomaly.anomalyId,
        entity: 'anomaly',
        title: anomaly.anomalyId,
        subtitle: `${anomaly.componentId} · ${anomaly.model}`,
        href: `/anomalies/${anomaly.anomalyId}`,
        meta: `Score ${anomaly.score.toFixed(2)}`,
      });
    });

  mockReports
    .filter(
      (report) =>
        report.reportId.toLowerCase().includes(needle) || report.name.toLowerCase().includes(needle),
    )
    .slice(0, PER_ENTITY_LIMIT)
    .forEach((report) => {
      results.push({
        id: report.reportId,
        entity: 'report',
        title: report.name,
        subtitle: `${report.reportId} · ${report.createdBy}`,
        href: `/reports?report=${report.reportId}`,
        meta: report.status,
      });
    });

  return results;
}

export const searchService = {
  async search(query: string): Promise<SearchResponse> {
    const started = performance.now();
    return resolve(
      () => ({
        query,
        results: searchLocally(query),
        tookMs: Math.round(performance.now() - started),
      }),
      () => get<SearchResponse>(endpoints.system.search, { params: { q: query } }),
    );
  },
};
