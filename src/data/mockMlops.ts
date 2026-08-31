import type {
  DriftSignal,
  ModelMetrics,
  ModelStage,
  ModelTask,
  ModelVersion,
  RegisteredModel,
  TrainingRun,
  TrainingRunStatus,
} from '@/types/mlops';
import { daysAgo, hoursAgo, iso } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';

const random = rng(884411);

function regressionMetrics(mae: number, rmse: number, latency: number): ModelMetrics {
  return { accuracy: null, precision: null, recall: null, f1: null, mae, rmse, inferenceLatencyMs: latency };
}

function classificationMetrics(
  accuracy: number,
  precision: number,
  recall: number,
  latency: number,
): ModelMetrics {
  return {
    accuracy,
    precision,
    recall,
    f1: roundTo((2 * precision * recall) / (precision + recall), 3),
    mae: null,
    rmse: null,
    inferenceLatencyMs: latency,
  };
}

interface ModelSeed {
  id: string;
  name: string;
  task: ModelTask;
  owner: string;
  description: string;
  versions: {
    version: string;
    stage: ModelStage;
    algorithm: string;
    daysAgo: number;
    rows: number;
    metrics: ModelMetrics;
    notes: string;
  }[];
}

const MODEL_SEEDS: ModelSeed[] = [
  {
    id: 'mdl-degradation',
    name: 'ESS-Degradation-LSTM',
    task: 'degradation-forecast',
    owner: 'Priya Deshmukh',
    description:
      'Sequence model forecasting component health across 24–168 hour horizons with a quantile head that produces the confidence band shown on prediction charts.',
    versions: [
      { version: 'v4.2.1', stage: 'production', algorithm: 'Bidirectional LSTM + quantile regression', daysAgo: 21, rows: 1_842_000, metrics: regressionMetrics(2.87, 4.12, 38), notes: 'Added thermal stress accumulation feature; MAE improved from 3.41 to 2.87.' },
      { version: 'v4.3.0-rc1', stage: 'staging', algorithm: 'Bidirectional LSTM + quantile regression', daysAgo: 4, rows: 2_104_000, metrics: regressionMetrics(2.64, 3.88, 41), notes: 'Candidate release. Holdout improvement confirmed; awaiting shadow traffic sign-off.' },
      { version: 'v4.1.0', stage: 'archived', algorithm: 'Unidirectional LSTM', daysAgo: 64, rows: 1_512_000, metrics: regressionMetrics(3.41, 4.86, 34), notes: 'Superseded by v4.2.1.' },
    ],
  },
  {
    id: 'mdl-anomaly-if',
    name: 'ESS-Anomaly-IsolationForest',
    task: 'anomaly-detection',
    owner: 'Chen Wei',
    description: 'Unsupervised detector over per-channel rolling statistics. Highest recall of the three detectors and the default for new lots.',
    versions: [
      { version: 'v3.1.0', stage: 'production', algorithm: 'Isolation Forest (512 estimators)', daysAgo: 30, rows: 3_204_000, metrics: classificationMetrics(0.941, 0.902, 0.938, 12), notes: 'Contamination re-tuned to 0.04 after the false-positive review.' },
      { version: 'v3.0.2', stage: 'archived', algorithm: 'Isolation Forest (256 estimators)', daysAgo: 88, rows: 2_880_000, metrics: classificationMetrics(0.918, 0.861, 0.924, 11), notes: 'Retired following the contamination re-tune.' },
    ],
  },
  {
    id: 'mdl-anomaly-lof',
    name: 'ESS-Anomaly-LOF',
    task: 'anomaly-detection',
    owner: 'Chen Wei',
    description: 'Density-based detector used as a second opinion where the isolation forest and autoencoder disagree.',
    versions: [
      { version: 'v2.4.2', stage: 'production', algorithm: 'Local Outlier Factor (k=35)', daysAgo: 46, rows: 3_204_000, metrics: classificationMetrics(0.906, 0.874, 0.881, 19), notes: 'Neighbourhood size widened to reduce chatter on sparse channels.' },
    ],
  },
  {
    id: 'mdl-anomaly-ae',
    name: 'ESS-Anomaly-Autoencoder',
    task: 'anomaly-detection',
    owner: 'Rajesh Kulkarni',
    description: 'Reconstruction-error detector that catches multi-channel signatures the univariate detectors miss.',
    versions: [
      { version: 'v1.9.4', stage: 'production', algorithm: 'Dense autoencoder (64-16-64)', daysAgo: 12, rows: 2_640_000, metrics: classificationMetrics(0.927, 0.918, 0.865, 26), notes: 'Latent dimension reduced from 24 to 16; precision up 3.2 points.' },
      { version: 'v2.0.0-shadow', stage: 'shadow', algorithm: 'Variational autoencoder', daysAgo: 2, rows: 2_640_000, metrics: classificationMetrics(0.934, 0.921, 0.889, 31), notes: 'Running on shadow traffic only. No production impact.' },
    ],
  },
  {
    id: 'mdl-risk',
    name: 'ESS-Risk-GBM',
    task: 'risk-scoring',
    owner: 'Priya Deshmukh',
    description: 'Gradient-boosted risk model with SHAP attribution — the source of every explainability panel in the platform.',
    versions: [
      { version: 'v2.8.0', stage: 'production', algorithm: 'Gradient-boosted trees + SHAP', daysAgo: 9, rows: 1_420_000, metrics: classificationMetrics(0.933, 0.907, 0.919, 8), notes: 'Retrained after drift detection on the vibration feature group.' },
      { version: 'v2.7.1', stage: 'archived', algorithm: 'Gradient-boosted trees + SHAP', daysAgo: 52, rows: 1_280_000, metrics: classificationMetrics(0.921, 0.888, 0.904, 8), notes: 'Superseded.' },
    ],
  },
  {
    id: 'mdl-failure-mode',
    name: 'ESS-FailureMode-Classifier',
    task: 'failure-mode-classification',
    owner: 'Rajesh Kulkarni',
    description: 'Multi-class classifier mapping a degradation signature onto one of eight physical failure modes.',
    versions: [
      { version: 'v1.4.0', stage: 'production', algorithm: 'XGBoost multi-class', daysAgo: 38, rows: 486_000, metrics: classificationMetrics(0.874, 0.851, 0.842, 15), notes: 'Corrosion class rebalanced with synthetic minority sampling.' },
    ],
  },
];

export const mockModels: RegisteredModel[] = MODEL_SEEDS.map((seed) => {
  const versions: ModelVersion[] = seed.versions.map((version, index) => ({
    id: `${seed.id}-${version.version}`,
    modelId: seed.id,
    version: version.version,
    stage: version.stage,
    algorithm: version.algorithm,
    trainedAt: iso(daysAgo(version.daysAgo)),
    promotedAt: version.stage === 'production' ? iso(daysAgo(Math.max(0, version.daysAgo - 1))) : null,
    trainingRunId: `RUN-2026-${1200 + index + seed.id.length}`,
    datasetRows: version.rows,
    metrics: version.metrics,
    createdBy: seed.owner,
    notes: version.notes,
  }));

  return {
    id: seed.id,
    name: seed.name,
    task: seed.task,
    owner: seed.owner,
    description: seed.description,
    productionVersion: versions.find((version) => version.stage === 'production')?.version ?? null,
    versionCount: versions.length,
    updatedAt: iso(daysAgo(Math.min(...seed.versions.map((version) => version.daysAgo)))),
    versions,
  } satisfies RegisteredModel;
});

export const allModelVersions: ModelVersion[] = mockModels.flatMap((model) => model.versions);

/* -------------------------------------------------------------------------- */
/* Drift                                                                      */
/* -------------------------------------------------------------------------- */

interface DriftSeed {
  modelId: string;
  modelName: string;
  kind: DriftSignal['kind'];
  feature: string | null;
  metric: string;
  value: number;
  threshold: number;
}

const DRIFT_SEEDS: DriftSeed[] = [
  { modelId: 'mdl-anomaly-if', modelName: 'ESS-Anomaly-IsolationForest', kind: 'data', feature: 'vibration_grms', metric: 'PSI', value: 0.24, threshold: 0.2 },
  { modelId: 'mdl-degradation', modelName: 'ESS-Degradation-LSTM', kind: 'prediction', feature: null, metric: 'KS statistic', value: 0.11, threshold: 0.15 },
  { modelId: 'mdl-risk', modelName: 'ESS-Risk-GBM', kind: 'model', feature: null, metric: 'F1 delta', value: 0.038, threshold: 0.05 },
  { modelId: 'mdl-degradation', modelName: 'ESS-Degradation-LSTM', kind: 'data', feature: 'temperature_c', metric: 'PSI', value: 0.19, threshold: 0.2 },
  { modelId: 'mdl-failure-mode', modelName: 'ESS-FailureMode-Classifier', kind: 'data', feature: 'pressure_kpa', metric: 'PSI', value: 0.27, threshold: 0.2 },
  { modelId: 'mdl-anomaly-ae', modelName: 'ESS-Anomaly-Autoencoder', kind: 'prediction', feature: null, metric: 'KS statistic', value: 0.07, threshold: 0.15 },
];

export const mockDriftSignals: DriftSignal[] = DRIFT_SEEDS.map((seed, index) => {
  const ratio = seed.value / seed.threshold;
  const status: DriftSignal['status'] = ratio >= 1 ? 'drifting' : ratio >= 0.85 ? 'watch' : 'stable';

  return {
    id: `drift-${index + 1}`,
    modelId: seed.modelId,
    modelName: seed.modelName,
    kind: seed.kind,
    feature: seed.feature,
    metric: seed.metric,
    value: seed.value,
    threshold: seed.threshold,
    status,
    detectedAt: iso(hoursAgo(index * 9 + 3)),
    history: Array.from({ length: 21 }, (_, dayIndex) => {
      const progress = dayIndex / 20;
      return {
        date: iso(daysAgo(20 - dayIndex)),
        value: roundTo(clamp(seed.value * (0.42 + progress * 0.68) + random.normal(0, seed.value * 0.06), 0, 1), 3),
      };
    }),
  } satisfies DriftSignal;
});

/* -------------------------------------------------------------------------- */
/* Training runs                                                              */
/* -------------------------------------------------------------------------- */

export const mockTrainingRuns: TrainingRun[] = Array.from({ length: 14 }, (_, index) => {
  const model = mockModels[index % mockModels.length]!;
  const version = model.versions[0]!;
  const status: TrainingRunStatus =
    index === 0 ? 'running' : index === 1 ? 'queued' : index === 5 ? 'failed' : index === 9 ? 'cancelled' : 'succeeded';
  const duration = status === 'succeeded' ? random.int(22, 186) : status === 'failed' ? random.int(4, 30) : null;

  return {
    id: `run-${index + 1}`,
    runId: `RUN-2026-${1300 + index}`,
    modelName: model.name,
    version: version.version,
    status,
    startedAt: iso(hoursAgo(index * 14 + 2)),
    finishedAt: duration ? iso(hoursAgo(index * 14 + 2 - duration / 60)) : null,
    durationMinutes: duration,
    datasetRows: version.datasetRows,
    triggeredBy: random.pick(['Priya Deshmukh', 'Chen Wei', 'Rajesh Kulkarni', 'Scheduler']),
    trigger: index === 3 ? 'drift-detected' : index % 3 === 0 ? 'scheduled' : 'manual',
    metrics: status === 'succeeded' ? version.metrics : null,
  } satisfies TrainingRun;
});
