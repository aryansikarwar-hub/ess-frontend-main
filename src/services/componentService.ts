import { get } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { Paginated, QueryParams } from '@/types/common';
import type { ComponentDetail, EssComponent } from '@/types/component';
import type { Explainability, RootCauseAnalysis } from '@/types/prediction';
import { findComponent, mockComponents } from '@/data/mockComponents';
import {
  buildAnomalyScoreSeries,
  buildDegradation,
  buildExplainability,
  buildFeatureImportance,
  buildRootCause,
} from '@/data/mockPredictions';
import { queryCollection } from '@/utils/collections';

export const componentService = {
  async getComponents(params?: QueryParams): Promise<Paginated<EssComponent>> {
    return resolve(
      () =>
        queryCollection(mockComponents, params, [
          'componentId',
          'type',
          'manufacturer',
          'partNumber',
          'serialNumber',
          'lotNumber',
        ]),
      () => get<Paginated<EssComponent>>(endpoints.components.list, { params }),
    );
  },

  async getComponentById(id: string): Promise<ComponentDetail> {
    return resolve(
      () => {
        const component = findComponent(id);
        if (!component) return notFound('Component', id);
        return {
          ...component,
          degradation: buildDegradation(component),
          anomalyScoreSeries: buildAnomalyScoreSeries(component),
          featureImportance: buildFeatureImportance(component),
        } satisfies ComponentDetail;
      },
      () => get<ComponentDetail>(endpoints.components.detail(id)),
    );
  },

  async getExplainability(id: string): Promise<Explainability> {
    return resolve(
      () => {
        const component = findComponent(id);
        return component ? buildExplainability(component) : notFound('Component', id);
      },
      () => get<Explainability>(endpoints.components.explainability(id)),
    );
  },

  async getRootCause(id: string): Promise<RootCauseAnalysis> {
    return resolve(
      () => {
        const component = findComponent(id);
        return component ? buildRootCause(component) : notFound('Component', id);
      },
      () => get<RootCauseAnalysis>(endpoints.components.rootCause(id)),
    );
  },

  async getComponentsForLot(lotId: string, params?: QueryParams): Promise<Paginated<EssComponent>> {
    return resolve(
      () =>
        queryCollection(
          mockComponents.filter((component) => component.lotId === lotId),
          params,
          ['componentId', 'type', 'manufacturer', 'serialNumber'],
        ),
      () => get<Paginated<EssComponent>>(endpoints.lots.components(lotId), { params }),
    );
  },
};
