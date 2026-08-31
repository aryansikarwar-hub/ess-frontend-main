import { get } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { resolve } from '@/api/mockTransport';
import type { Measurement, MeasurementSeries, MeasurementType } from '@/types/measurement';
import type { Paginated, QueryParams } from '@/types/common';
import {
  generateAllSeries,
  generateMeasurementRecords,
  generateMeasurementSeries,
} from '@/data/mockMeasurements';
import { queryCollection } from '@/utils/collections';

export const measurementService = {
  async getSeries(componentId: string, type: MeasurementType): Promise<MeasurementSeries> {
    return resolve(
      () => generateMeasurementSeries(componentId, type),
      () => get<MeasurementSeries>(endpoints.components.series(componentId), { params: { type } }),
    );
  },

  async getAllSeries(componentId: string): Promise<MeasurementSeries[]> {
    return resolve(
      () => generateAllSeries(componentId),
      () => get<MeasurementSeries[]>(endpoints.components.series(componentId)),
    );
  },

  async getMeasurements(componentId: string, params?: QueryParams): Promise<Paginated<Measurement>> {
    return resolve(
      () => queryCollection(generateMeasurementRecords(componentId, 320), params, ['type', 'chamberId']),
      () => get<Paginated<Measurement>>(endpoints.components.measurements(componentId), { params }),
    );
  },

  /** Channel series aggregated across a whole lot, for the lot detail charts. */
  async getLotSeries(lotId: string, componentIds: string[], type: MeasurementType): Promise<MeasurementSeries[]> {
    return resolve(
      () => componentIds.slice(0, 6).map((componentId) => generateMeasurementSeries(componentId, type)),
      () => get<MeasurementSeries[]>(endpoints.lots.measurements(lotId), { params: { type } }),
    );
  },
};
