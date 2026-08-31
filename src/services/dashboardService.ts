import { get } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { resolve } from '@/api/mockTransport';
import type { DashboardData } from '@/types/dashboard';
import type { Alert } from '@/types/alert';
import type { RiskHeatmapCell } from '@/types/risk';
import { buildDashboard } from '@/data/mockDashboard';
import { recentAlerts } from '@/data/mockAlerts';
import { mockRiskOverview } from '@/data/mockRisks';

export const dashboardService = {
  async getDashboard(): Promise<DashboardData> {
    return resolve(
      () => buildDashboard(),
      () => get<DashboardData>('/dashboard'),
    );
  },

  async getRecentAlerts(): Promise<Alert[]> {
    return resolve(
      () => recentAlerts,
      () => get<Alert[]>(endpoints.risk.alerts, { params: { pageSize: 8, sort: 'createdAt:desc' } }),
    );
  },

  async getLotHeatmap(): Promise<RiskHeatmapCell[]> {
    return resolve(
      () => mockRiskOverview.heatmap,
      () => get<RiskHeatmapCell[]>(endpoints.risk.heatmap),
    );
  },
};
