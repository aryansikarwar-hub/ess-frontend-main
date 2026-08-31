import type { ISODateString } from './common';

export const MODEL_STAGES = ['production', 'staging', 'shadow', 'archived'] as const;
export type ModelStage = (typeof MODEL_STAGES)[number];

export type ModelTask = 'degradation-forecast' | 'anomaly-detection' | 'risk-scoring' | 'failure-mode-classification';

export const MODEL_TASK_LABELS: Record<ModelTask, string> = {
  'degradation-forecast': 'Degradation Forecast',
  'anomaly-detection': 'Anomaly Detection',
  'risk-scoring': 'Risk Scoring',
  'failure-mode-classification': 'Failure Mode Classification',
};

/**
 * Regression metrics are null for classifiers and vice versa — the registry
 * table renders an em dash rather than a misleading zero.
 */
export interface ModelMetrics {
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1: number | null;
  mae: number | null;
  rmse: number | null;
  inferenceLatencyMs: number;
}

export interface ModelVersion {
  id: string;
  modelId: string;
  version: string;
  stage: ModelStage;
  algorithm: string;
  trainedAt: ISODateString;
  promotedAt: ISODateString | null;
  trainingRunId: string;
  datasetRows: number;
  metrics: ModelMetrics;
  createdBy: string;
  notes: string;
}

export interface RegisteredModel {
  id: string;
  name: string;
  task: ModelTask;
  owner: string;
  description: string;
  productionVersion: string | null;
  versionCount: number;
  updatedAt: ISODateString;
  versions: ModelVersion[];
}

export type DriftKind = 'model' | 'data' | 'prediction';
export type DriftStatus = 'stable' | 'watch' | 'drifting';

export interface DriftSignal {
  id: string;
  modelId: string;
  modelName: string;
  kind: DriftKind;
  feature: string | null;
  /** Population Stability Index, or KS statistic for prediction drift. */
  metric: string;
  value: number;
  threshold: number;
  status: DriftStatus;
  detectedAt: ISODateString;
  history: { date: ISODateString; value: number }[];
}

export type TrainingRunStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';

export interface TrainingRun {
  id: string;
  runId: string;
  modelName: string;
  version: string;
  status: TrainingRunStatus;
  startedAt: ISODateString;
  finishedAt: ISODateString | null;
  durationMinutes: number | null;
  datasetRows: number;
  triggeredBy: string;
  trigger: 'manual' | 'scheduled' | 'drift-detected';
  metrics: ModelMetrics | null;
}
