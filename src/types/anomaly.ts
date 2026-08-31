import type { ISODateString, Severity } from './common';
import type { MeasurementType } from './measurement';

export const ANOMALY_MODELS = ['Isolation Forest', 'Local Outlier Factor', 'Autoencoder'] as const;
export type AnomalyModel = (typeof ANOMALY_MODELS)[number];

export const ANOMALY_STATUSES = ['new', 'investigating', 'resolved', 'false-positive'] as const;
export type AnomalyStatus = (typeof ANOMALY_STATUSES)[number];

export interface Anomaly {
  id: string;
  anomalyId: string;
  componentId: string;
  componentType: string;
  lotId: string;
  lotNumber: string;
  model: AnomalyModel;
  modelVersion: string;
  /** Detector output, 0–1. Higher is more anomalous. */
  score: number;
  threshold: number;
  severity: Severity;
  status: AnomalyStatus;
  channel: MeasurementType;
  detectedAt: ISODateString;
  resolvedAt: ISODateString | null;
  assignedTo: string | null;
  investigationId: string | null;
  summary: string;
}

export interface AnomalyDetail extends Anomaly {
  reading: {
    actual: number;
    expectedMin: number;
    expectedMax: number;
    expectedValue: number;
    unit: string;
    /** Signed difference from the expected value. */
    deviation: number;
    deviationPercent: number;
    deviationSigma: number;
    recordedAt: ISODateString;
    cycle: number;
  };
  confidence: number;
  explanation: string;
  /** Window of readings around the detection, for the drawer's inset chart. */
  context: { timestamp: ISODateString; value: number; expected: number; isAnomaly: boolean }[];
  relatedAnomalyIds: string[];
}

export interface AnomalyStats {
  total: number;
  critical: number;
  new: number;
  resolved: number;
  falsePositiveRate: number;
  meanTimeToResolveHours: number;
  byModel: { model: AnomalyModel; count: number; precision: number }[];
  trend: { date: ISODateString; total: number; critical: number; resolved: number }[];
}
