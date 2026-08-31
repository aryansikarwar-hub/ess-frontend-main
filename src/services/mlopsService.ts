import { get, post } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { DriftSignal, RegisteredModel, TrainingRun } from '@/types/mlops';
import { mockDriftSignals, mockModels, mockTrainingRuns } from '@/data/mockMlops';

let models: RegisteredModel[] = structuredClone(mockModels);

export const mlopsService = {
  async getModels(): Promise<RegisteredModel[]> {
    return resolve(
      () => models,
      () => get<RegisteredModel[]>(endpoints.mlops.models),
    );
  },

  async getModel(id: string): Promise<RegisteredModel> {
    return resolve(
      () => models.find((model) => model.id === id) ?? notFound('Model', id),
      () => get<RegisteredModel>(endpoints.mlops.modelDetail(id)),
    );
  },

  async getDrift(): Promise<DriftSignal[]> {
    return resolve(
      () => mockDriftSignals,
      () => get<DriftSignal[]>(endpoints.mlops.drift),
    );
  },

  async getTrainingRuns(): Promise<TrainingRun[]> {
    return resolve(
      () => mockTrainingRuns,
      () => get<TrainingRun[]>(endpoints.mlops.trainingRuns),
    );
  },

  /**
   * Promotion is gated on `mlops:promote`, which only administrators hold —
   * the UI hides the control for everyone else, and the API enforces it again.
   */
  async promote(modelId: string, version: string): Promise<RegisteredModel> {
    return resolve(
      () => {
        models = models.map((model) => {
          if (model.id !== modelId) return model;
          return {
            ...model,
            productionVersion: version,
            versions: model.versions.map((entry) => ({
              ...entry,
              stage:
                entry.version === version
                  ? ('production' as const)
                  : entry.stage === 'production'
                    ? ('archived' as const)
                    : entry.stage,
              promotedAt: entry.version === version ? new Date().toISOString() : entry.promotedAt,
            })),
          };
        });
        return models.find((model) => model.id === modelId) ?? notFound('Model', modelId);
      },
      () => post<RegisteredModel>(endpoints.mlops.promote(modelId, version)),
    );
  },
};
