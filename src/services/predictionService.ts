import { get, post } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { Paginated, QueryParams } from '@/types/common';
import type { AiRecommendation, Prediction } from '@/types/prediction';
import { findPrediction, mockPredictions, mockRecommendations } from '@/data/mockPredictions';
import { queryCollection } from '@/utils/collections';

let recommendations: AiRecommendation[] = [...mockRecommendations];

export const predictionService = {
  async getPredictions(params?: QueryParams): Promise<Paginated<Prediction>> {
    return resolve(
      () => queryCollection(mockPredictions, params, ['componentId', 'componentType', 'lotNumber']),
      () => get<Paginated<Prediction>>(endpoints.predictions.list, { params }),
    );
  },

  async getPredictionForComponent(componentId: string): Promise<Prediction> {
    return resolve(
      () => findPrediction(componentId) ?? notFound('Prediction for component', componentId),
      () => get<Prediction>(endpoints.predictions.detail(componentId)),
    );
  },

  async getRecommendations(): Promise<AiRecommendation[]> {
    return resolve(
      () => recommendations,
      () => get<AiRecommendation[]>(endpoints.predictions.recommendations),
    );
  },

  /**
   * Acknowledging records that a human saw the recommendation. It never
   * executes the recommended action — that stays a deliberate, separate step
   * taken by an engineer outside this platform.
   */
  async acknowledgeRecommendation(id: string, acknowledgedBy: string): Promise<AiRecommendation> {
    return resolve(
      () => {
        recommendations = recommendations.map((recommendation) =>
          recommendation.id === id
            ? { ...recommendation, acknowledgedBy, acknowledgedAt: new Date().toISOString() }
            : recommendation,
        );
        return recommendations.find((recommendation) => recommendation.id === id) ?? notFound('Recommendation', id);
      },
      () =>
        post<AiRecommendation, { acknowledgedBy: string }>(
          endpoints.predictions.acknowledgeRecommendation(id),
          { acknowledgedBy },
        ),
    );
  },
};
