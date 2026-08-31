import type { ISODateString } from './common';
import type { MeasurementType } from './measurement';

export interface TrendSeriesPoint {
  date: ISODateString;
  averageHealth: number;
  averageRisk: number;
  anomalies: number;
  predictionAccuracy: number;
}

export interface ComponentPerformanceRow {
  componentType: string;
  count: number;
  averageHealth: number;
  averageRisk: number;
  anomalyRate: number;
  failureRate: number;
  meanOperatingHours: number;
}

export interface LotComparisonRow {
  lotId: string;
  lotNumber: string;
  product: string;
  healthScore: number;
  riskScore: number;
  yieldPercent: number;
  anomalyCount: number;
  componentCount: number;
  predictionConfidence: number;
}

export interface FailurePattern {
  mode: string;
  occurrences: number;
  share: number;
  averageTimeToFailureHours: number;
  primaryChannel: MeasurementType;
  affectedLots: string[];
}

/** One point of a parametric scatter — a component plotted on two channels. */
export interface ParametricPoint {
  componentId: string;
  lotNumber: string;
  x: number;
  y: number;
  healthScore: number;
  riskLevel: string;
}

export interface HistogramBin {
  binStart: number;
  binEnd: number;
  label: string;
  count: number;
}

export interface BoxPlotSeries {
  label: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  outliers: number[];
}

export interface CorrelationCell {
  x: MeasurementType;
  y: MeasurementType;
  /** Pearson coefficient, -1 … 1. */
  coefficient: number;
  sampleSize: number;
}

export interface AnalyticsBundle {
  trend: TrendSeriesPoint[];
  componentPerformance: ComponentPerformanceRow[];
  lotComparison: LotComparisonRow[];
  failurePatterns: FailurePattern[];
  parametric: ParametricPoint[];
  histogram: HistogramBin[];
  boxPlots: BoxPlotSeries[];
  correlation: CorrelationCell[];
}

export interface AnalyticsFilters {
  from: ISODateString;
  to: ISODateString;
  lotIds: string[];
  componentTypes: string[];
  measurement: MeasurementType;
  compareMeasurement: MeasurementType;
  model: string;
}
