import { get } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { resolve } from '@/api/mockTransport';
import type { AnalyticsBundle, AnalyticsFilters, ParametricPoint } from '@/types/analytics';
import type { MeasurementType } from '@/types/measurement';
import {
  buildAnalyticsBundle,
  buildBoxPlots,
  buildHistogram,
  buildParametric,
} from '@/data/mockAnalytics';

export const analyticsService = {
  async getAnalytics(filters?: Partial<AnalyticsFilters>): Promise<AnalyticsBundle> {
    return resolve(
      () => {
        const bundle = buildAnalyticsBundle();
        // The mock layer honours the channel selectors so the parametric,
        // histogram and box-plot views actually respond to the filter bar.
        if (filters?.measurement) {
          bundle.histogram = buildHistogram(filters.measurement);
          bundle.boxPlots = buildBoxPlots(filters.measurement);
        }
        if (filters?.measurement && filters?.compareMeasurement) {
          bundle.parametric = buildParametric(filters.measurement, filters.compareMeasurement);
        }
        if (filters?.lotIds?.length) {
          bundle.lotComparison = bundle.lotComparison.filter((row) => filters.lotIds?.includes(row.lotId));
        }
        return bundle;
      },
      () => get<AnalyticsBundle>(endpoints.analytics.bundle, { params: filters }),
    );
  },

  async getParametric(x: MeasurementType, y: MeasurementType): Promise<ParametricPoint[]> {
    return resolve(
      () => buildParametric(x, y),
      () => get<ParametricPoint[]>(endpoints.analytics.parametric, { params: { x, y } }),
    );
  },
};
