import type { ISODateString } from './common';

export const REPORT_TYPES = [
  'lot-health',
  'component-risk',
  'anomaly',
  'prediction',
  'executive-summary',
  'audit',
  'model-performance',
] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  'lot-health': 'Lot Health Report',
  'component-risk': 'Component Risk Report',
  anomaly: 'Anomaly Report',
  prediction: 'Prediction Report',
  'executive-summary': 'Executive Summary',
  audit: 'Audit Report',
  'model-performance': 'Model Performance Report',
};

export const REPORT_TYPE_DESCRIPTIONS: Record<ReportType, string> = {
  'lot-health': 'Per-lot health scores, yield, spec excursions and screening outcome.',
  'component-risk': 'Risk ranking with contributing factors and recommended actions.',
  anomaly: 'Detections by model and severity with resolution status and MTTR.',
  prediction: 'Degradation forecasts, confidence bands and failure-window estimates.',
  'executive-summary': 'One-page programme roll-up for management review.',
  audit: 'Immutable record of configuration, approval and access events.',
  'model-performance': 'Accuracy, drift and inference latency for deployed models.',
};

export const REPORT_STATUSES = ['queued', 'generating', 'ready', 'failed', 'expired'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export type ReportFormat = 'pdf' | 'xlsx' | 'csv';

export interface Report {
  id: string;
  reportId: string;
  name: string;
  type: ReportType;
  createdBy: string;
  createdAt: ISODateString;
  completedAt: ISODateString | null;
  status: ReportStatus;
  /** 0–100 while `status` is `generating`. */
  progress: number;
  formats: ReportFormat[];
  sizeBytes: number | null;
  scope: string;
  periodFrom: ISODateString;
  periodTo: ISODateString;
  errorMessage?: string;
}

export interface ReportRequest {
  type: ReportType;
  name: string;
  periodFrom: ISODateString;
  periodTo: ISODateString;
  lotIds: string[];
  includeCharts: boolean;
  includeRawData: boolean;
  includeAiNarrative: boolean;
  formats: ReportFormat[];
}
