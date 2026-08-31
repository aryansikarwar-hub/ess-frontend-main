import type { ISODateString, RiskLevel } from './common';

export interface RiskDistributionBucket {
  level: RiskLevel;
  count: number;
  percentage: number;
  /** Change in count against the previous period. */
  delta: number;
}

export interface RiskTrendPoint {
  date: ISODateString;
  low: number;
  medium: number;
  high: number;
  critical: number;
  averageRiskScore: number;
}

/**
 * One occupied cell of the probability × impact matrix. `count` drives the
 * cell's density; `level` is computed from the axes, never stored per item.
 */
export interface RiskMatrixCell {
  /** 1 (rare) … 5 (almost certain). */
  probability: number;
  /** 1 (negligible) … 5 (catastrophic). */
  impact: number;
  count: number;
  level: RiskLevel;
  componentIds: string[];
}

export interface RiskHeatmapCell {
  lotId: string;
  lotNumber: string;
  /** Column key — a measurement channel or a component type. */
  category: string;
  value: number;
  level: RiskLevel;
  componentCount: number;
}

export interface RiskOverview {
  averageRiskScore: number;
  averageRiskDelta: number;
  criticalCount: number;
  highCount: number;
  componentsAssessed: number;
  /** Share of risk items that have been acknowledged by an engineer. */
  acknowledgedRate: number;
  distribution: RiskDistributionBucket[];
  trend: RiskTrendPoint[];
  matrix: RiskMatrixCell[];
  heatmap: RiskHeatmapCell[];
}

export const PROBABILITY_LABELS = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost Certain'] as const;
export const IMPACT_LABELS = ['Negligible', 'Minor', 'Moderate', 'Major', 'Catastrophic'] as const;
