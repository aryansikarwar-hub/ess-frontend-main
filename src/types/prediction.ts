import type { ISODateString, RiskLevel } from './common';
import type { FailureMode } from './component';
import type { FeatureContribution } from './component';

export const PREDICTION_HORIZONS = [24, 48, 96, 168] as const;
export type PredictionHorizon = (typeof PREDICTION_HORIZONS)[number];

export interface HorizonPrediction {
  horizonHours: PredictionHorizon;
  /** Forecast health score at the horizon, 0–100. */
  healthScore: number;
  failureProbability: number;
  confidence: number;
  riskLevel: RiskLevel;
}

export interface ModelReference {
  id: string;
  name: string;
  version: string;
  algorithm: string;
  trainedAt: ISODateString;
}

export interface Prediction {
  id: string;
  componentId: string;
  componentType: string;
  lotId: string;
  lotNumber: string;
  currentHealth: number;
  horizons: HorizonPrediction[];
  overallConfidence: number;
  riskLevel: RiskLevel;
  potentialFailureMode: FailureMode | null;
  model: ModelReference;
  generatedAt: ISODateString;
  /** Observed + forecast series used by the confidence-band chart. */
  series: PredictionSeriesPoint[];
  drivers: FeatureContribution[];
  recommendation: AiRecommendation | null;
}

export interface PredictionSeriesPoint {
  timestamp: ISODateString;
  /** Hours relative to "now"; negative is history, positive is forecast. */
  offsetHours: number;
  observed: number | null;
  predicted: number | null;
  confidenceLower: number | null;
  confidenceUpper: number | null;
}

export const RECOMMENDATION_PRIORITIES = ['immediate', 'high', 'medium', 'low'] as const;
export type RecommendationPriority = (typeof RECOMMENDATION_PRIORITIES)[number];

/**
 * Model output that proposes an action. The UI never executes one of these
 * automatically — an engineer acknowledges, dismisses or escalates it.
 */
export interface AiRecommendation {
  id: string;
  finding: string;
  recommendedAction: string;
  priority: RecommendationPriority;
  confidence: number;
  rationale: string;
  supportingEvidence: SupportingEvidence[];
  /** Hours until the recommended action stops being useful. */
  actionWindowHours: number;
  targetType: 'component' | 'lot';
  targetId: string;
  generatedAt: ISODateString;
  acknowledgedBy?: string;
  acknowledgedAt?: ISODateString;
}

export interface SupportingEvidence {
  label: string;
  detail: string;
  value?: string;
  /** Optional deep link to the measurement, anomaly or lot that backs the claim. */
  href?: string;
}

/** Root-cause decomposition rendered by the AI analysis panel. */
export interface RootCause {
  cause: string;
  probability: number;
  description: string;
  supportingMeasurements: { label: string; observed: string; expected: string }[];
}

export interface RootCauseAnalysis {
  targetId: string;
  targetType: 'component' | 'lot' | 'anomaly';
  summary: string;
  causes: RootCause[];
  modelConfidence: number;
  generatedAt: ISODateString;
}

/** Structured explainability payload shared by predictions, risk and anomalies. */
export interface Explainability {
  targetId: string;
  question: string;
  score: number;
  scoreLabel: string;
  modelConfidence: number;
  factors: FeatureContribution[];
  narrative: string;
  model: ModelReference;
}
