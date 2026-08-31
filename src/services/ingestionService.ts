import { get, post } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { PipelineStage, UploadFormat, UploadJob, ValidationIssue } from '@/types/ingestion';
import { PIPELINE_STAGES } from '@/types/ingestion';
import { buildPipeline, buildValidationIssues, mockUploads } from '@/data/mockIngestion';
import { env } from '@/config/environment';
import { exportCsv, timestampedFileName } from '@/utils/exportUtils';

let uploads: UploadJob[] = [...mockUploads];

function formatFromFileName(fileName: string): UploadFormat {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (extension === 'xlsx' || extension === 'xls') return 'xlsx';
  if (extension === 'json') return 'json';
  return 'csv';
}

export const ingestionService = {
  async getUploads(): Promise<UploadJob[]> {
    return resolve(
      () => uploads,
      () => get<UploadJob[]>(endpoints.ingestion.uploads),
    );
  },

  async getUpload(id: string): Promise<UploadJob> {
    return resolve(
      () => uploads.find((job) => job.id === id) ?? notFound('Upload', id),
      () => get<UploadJob>(endpoints.ingestion.uploadDetail(id)),
    );
  },

  async getValidationIssues(uploadId: string): Promise<ValidationIssue[]> {
    return resolve(
      () => buildValidationIssues(uploadId, 32),
      () => get<ValidationIssue[]>(endpoints.ingestion.validation(uploadId)),
    );
  },

  /**
   * Registers a file and returns the job in its initial state. The real
   * implementation posts multipart form data and reports transfer progress
   * through `onProgress`; the mock branch skips straight to "queued" and lets
   * `advance()` drive the visible pipeline.
   */
  async createUpload(file: File, onProgress?: (percent: number) => void): Promise<UploadJob> {
    const job: UploadJob = {
      id: `upl-${crypto.randomUUID().slice(0, 8)}`,
      fileName: file.name,
      fileSizeBytes: file.size,
      format: formatFromFileName(file.name),
      status: 'uploading',
      uploadProgress: 0,
      pipeline: buildPipeline('upload', false, 0),
      currentStage: 'upload',
      recordCount: 0,
      validRecords: 0,
      invalidRecords: 0,
      dataQualityScore: 0,
      lotId: null,
      lotNumber: null,
      uploadedBy: 'You',
      startedAt: new Date().toISOString(),
      completedAt: null,
      errorMessage: null,
    };

    uploads = [job, ...uploads];

    if (env.useMocks) {
      onProgress?.(0);
      return job;
    }

    const form = new FormData();
    form.append('file', file);

    return post<UploadJob, FormData>(endpoints.ingestion.upload, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
    });
  },

  /**
   * Moves a mock job one step along the pipeline. The Data Ingestion page
   * drives this on an interval, which is what makes the stepper animate
   * without a backend. With the real API this is replaced by the WebSocket
   * `ingestion.progress` event — see `useRealtime`.
   */
  advance(jobId: string): UploadJob | undefined {
    const job = uploads.find((entry) => entry.id === jobId);
    if (!job || job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') {
      return job;
    }

    const index = PIPELINE_STAGES.indexOf(job.currentStage);
    const nextStage = (PIPELINE_STAGES[Math.min(index + 1, PIPELINE_STAGES.length - 1)] ?? 'completed') as PipelineStage;
    const finished = nextStage === 'completed';

    const records = job.recordCount || Math.round(job.fileSizeBytes / 560);
    const invalid = job.invalidRecords || Math.round(records * 0.004);

    const updated: UploadJob = {
      ...job,
      status: finished ? 'completed' : 'processing',
      uploadProgress: 100,
      currentStage: nextStage,
      pipeline: buildPipeline(nextStage, false, 0),
      recordCount: records,
      validRecords: records - invalid,
      invalidRecords: invalid,
      dataQualityScore: finished ? Math.round((1 - invalid / Math.max(records, 1)) * 1000) / 10 : job.dataQualityScore,
      completedAt: finished ? new Date().toISOString() : null,
    };

    uploads = uploads.map((entry) => (entry.id === jobId ? updated : entry));
    return updated;
  },

  async cancel(jobId: string): Promise<UploadJob> {
    return resolve(
      () => {
        uploads = uploads.map((job) =>
          job.id === jobId ? { ...job, status: 'cancelled' as const } : job,
        );
        return uploads.find((job) => job.id === jobId) ?? notFound('Upload', jobId);
      },
      () => post<UploadJob>(endpoints.ingestion.cancel(jobId)),
    );
  },

  async retry(jobId: string): Promise<UploadJob> {
    return resolve(
      () => {
        uploads = uploads.map((job) =>
          job.id === jobId
            ? {
                ...job,
                status: 'processing' as const,
                currentStage: 'validation' as PipelineStage,
                pipeline: buildPipeline('validation', false, 0),
                errorMessage: null,
              }
            : job,
        );
        return uploads.find((job) => job.id === jobId) ?? notFound('Upload', jobId);
      },
      () => post<UploadJob>(endpoints.ingestion.retry(jobId)),
    );
  },

  /** Writes the rejected rows to CSV so they can be corrected at source. */
  async downloadErrorReport(uploadId: string, fileName: string): Promise<void> {
    const issues = await this.getValidationIssues(uploadId);
    exportCsv(
      issues as unknown as Record<string, unknown>[],
      [
        { key: 'row', header: 'Row' },
        { key: 'column', header: 'Column' },
        { key: 'value', header: 'Value' },
        { key: 'rule', header: 'Rule' },
        { key: 'severity', header: 'Severity' },
        { key: 'message', header: 'Error' },
        { key: 'suggestedFix', header: 'Suggested Fix' },
      ],
      timestampedFileName(`validation-errors-${fileName.replace(/\.[^.]+$/, '')}`),
    );
  },
};
