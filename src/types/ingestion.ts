import type { ISODateString } from './common';

export const PIPELINE_STAGES = [
  'upload',
  'validation',
  'parsing',
  'feature-extraction',
  'ai-processing',
  'completed',
] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const PIPELINE_STAGE_LABELS: Record<PipelineStage, string> = {
  upload: 'Upload',
  validation: 'Validation',
  parsing: 'Parsing',
  'feature-extraction': 'Feature Extraction',
  'ai-processing': 'AI Processing',
  completed: 'Completed',
};

export type StageState = 'pending' | 'active' | 'completed' | 'failed' | 'skipped';

export interface PipelineStageState {
  stage: PipelineStage;
  state: StageState;
  progress: number;
  startedAt: ISODateString | null;
  completedAt: ISODateString | null;
  detail: string | null;
  durationMs: number | null;
}

export const UPLOAD_STATUSES = ['queued', 'uploading', 'processing', 'completed', 'failed', 'cancelled'] as const;
export type UploadStatus = (typeof UPLOAD_STATUSES)[number];

export type UploadFormat = 'csv' | 'xlsx' | 'json';

export interface UploadJob {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  format: UploadFormat;
  status: UploadStatus;
  /** 0–100 for the transfer itself. */
  uploadProgress: number;
  pipeline: PipelineStageState[];
  currentStage: PipelineStage;
  recordCount: number;
  validRecords: number;
  invalidRecords: number;
  /** 0–100 composite of completeness, spec conformance and duplicate rate. */
  dataQualityScore: number;
  lotId: string | null;
  lotNumber: string | null;
  uploadedBy: string;
  startedAt: ISODateString;
  completedAt: ISODateString | null;
  errorMessage: string | null;
}

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationIssue {
  id: string;
  uploadId: string;
  row: number;
  column: string;
  value: string;
  rule: string;
  message: string;
  severity: ValidationSeverity;
  suggestedFix: string;
  /** Whether the platform can apply the suggested fix without a human. */
  autoFixable: boolean;
}
