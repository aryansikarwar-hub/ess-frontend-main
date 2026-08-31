import { get, patch } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { Paginated, QueryParams } from '@/types/common';
import type { Anomaly, AnomalyDetail, AnomalyStats, AnomalyStatus } from '@/types/anomaly';
import { buildAnomalyDetail, mockAnomalies, mockAnomalyStats } from '@/data/mockAnomalies';
import { queryCollection } from '@/utils/collections';

let anomalies: Anomaly[] = [...mockAnomalies];

export const anomalyService = {
  async getAnomalies(params?: QueryParams): Promise<Paginated<Anomaly>> {
    return resolve(
      () => queryCollection(anomalies, params, ['anomalyId', 'componentId', 'lotNumber', 'model', 'summary']),
      () => get<Paginated<Anomaly>>(endpoints.anomalies.list, { params }),
    );
  },

  async getAnomalyById(id: string): Promise<AnomalyDetail> {
    return resolve(
      () => buildAnomalyDetail(id) ?? notFound('Anomaly', id),
      () => get<AnomalyDetail>(endpoints.anomalies.detail(id)),
    );
  },

  async getStats(): Promise<AnomalyStats> {
    return resolve(
      () => mockAnomalyStats,
      () => get<AnomalyStats>(endpoints.anomalies.stats),
    );
  },

  async updateStatus(id: string, status: AnomalyStatus, assignedTo?: string): Promise<Anomaly> {
    return resolve(
      () => {
        anomalies = anomalies.map((anomaly) =>
          anomaly.anomalyId === id
            ? {
                ...anomaly,
                status,
                assignedTo: assignedTo ?? anomaly.assignedTo,
                resolvedAt:
                  status === 'resolved' || status === 'false-positive'
                    ? new Date().toISOString()
                    : anomaly.resolvedAt,
              }
            : anomaly,
        );
        return anomalies.find((anomaly) => anomaly.anomalyId === id) ?? notFound('Anomaly', id);
      },
      () =>
        patch<Anomaly, { status: AnomalyStatus; assignedTo?: string }>(endpoints.anomalies.status(id), {
          status,
          assignedTo,
        }),
    );
  },
};
