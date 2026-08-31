import type { ISODateString, RiskLevel, Trend } from './common';
import type { AiRecommendation } from './prediction';

export type KpiId =
  | 'total-lots'
  | 'active-components'
  | 'high-risk-components'
  | 'anomalies-detected'
  | 'prediction-accuracy'
  | 'system-health';

export interface Kpi {
  id: KpiId;
  label: string;
  value: number;
  /** How the raw value should be rendered. */
  format: 'integer' | 'percent' | 'score';
  unit?: string;
  trend: Trend;
  /** Optional qualifier shown beneath the value, e.g. "4 in screening". */
  context?: string;
  intent: 'neutral' | 'healthy' | 'warning' | 'critical';
}

export interface HealthTrendPoint {
  date: ISODateString;
  averageHealth: number;
  p10Health: number;
  p90Health: number;
  componentsMonitored: number;
}

export interface AnomalyTrendPoint {
  date: ISODateString;
  isolationForest: number;
  localOutlierFactor: number;
  autoencoder: number;
  resolved: number;
}

export interface DashboardData {
  kpis: Kpi[];
  healthTrend: HealthTrendPoint[];
  anomalyTrend: AnomalyTrendPoint[];
  riskDistribution: { level: RiskLevel; count: number; percentage: number; delta: number }[];
  insights: AiRecommendation[];
  generatedAt: ISODateString;
}
