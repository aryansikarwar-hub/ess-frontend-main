import { get, post } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { Paginated, QueryParams } from '@/types/common';
import type { Alert } from '@/types/alert';
import type { RiskOverview } from '@/types/risk';
import { mockAlerts } from '@/data/mockAlerts';
import { mockRiskOverview } from '@/data/mockRisks';
import { queryCollection } from '@/utils/collections';

let alerts: Alert[] = [...mockAlerts];

export const riskService = {
  async getRiskOverview(): Promise<RiskOverview> {
    return resolve(
      () => mockRiskOverview,
      () => get<RiskOverview>(endpoints.risk.overview),
    );
  },

  async getAlerts(params?: QueryParams): Promise<Paginated<Alert>> {
    return resolve(
      () => queryCollection(alerts, params, ['alertId', 'title', 'componentId', 'lotNumber', 'description']),
      () => get<Paginated<Alert>>(endpoints.risk.alerts, { params }),
    );
  },

  async acknowledgeAlert(alertId: string, acknowledgedBy: string): Promise<Alert> {
    return resolve(
      () => {
        alerts = alerts.map((alert) =>
          alert.alertId === alertId
            ? { ...alert, status: 'acknowledged', acknowledgedBy, acknowledgedAt: new Date().toISOString() }
            : alert,
        );
        return alerts.find((alert) => alert.alertId === alertId) ?? notFound('Alert', alertId);
      },
      () =>
        post<Alert, { acknowledgedBy: string }>(endpoints.risk.acknowledgeAlert(alertId), { acknowledgedBy }),
    );
  },

  async assignAlert(alertId: string, assignedTo: string): Promise<Alert> {
    return resolve(
      () => {
        alerts = alerts.map((alert) =>
          alert.alertId === alertId ? { ...alert, status: 'assigned', assignedTo } : alert,
        );
        return alerts.find((alert) => alert.alertId === alertId) ?? notFound('Alert', alertId);
      },
      () => post<Alert, { assignedTo: string }>(endpoints.risk.assignAlert(alertId), { assignedTo }),
    );
  },
};
