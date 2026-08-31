import * as React from 'react';
import { Database, FileWarning, Gauge, Layers, UploadCloud } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger, TabCount } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FileUploader } from '@/components/ingestion/FileUploader';
import { UploadProgress } from '@/components/ingestion/UploadProgress';
import { ProcessingPipeline } from '@/components/ingestion/ProcessingPipeline';
import { ValidationTable } from '@/components/ingestion/ValidationTable';
import { useCancelUpload, useCreateUpload, useRetryUpload, useUploads, useValidationIssues } from '@/hooks/useIngestion';
import { ingestionService } from '@/services/ingestionService';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/hooks/queryKeys';
import type { UploadJob } from '@/types/ingestion';
import { formatBytes, formatInteger } from '@/utils/formatting';
import { toast } from '@/stores/notificationStore';

export default function DataIngestion() {
  const queryClient = useQueryClient();
  const uploads = useUploads();
  const createUpload = useCreateUpload();
  const cancelUpload = useCancelUpload();
  const retryUpload = useRetryUpload();

  const [inspecting, setInspecting] = React.useState<UploadJob | null>(null);
  const validation = useValidationIssues(inspecting?.id);

  const rows = uploads.data ?? [];
  const active = rows.filter((job) => job.status === 'processing' || job.status === 'uploading');
  const failed = rows.filter((job) => job.status === 'failed');
  const completed = rows.filter((job) => job.status === 'completed');

  /**
   * Drives the mock pipeline forward. With a real backend this whole effect is
   * deleted — the `ingestion.progress` WebSocket event replaces it, and nothing
   * else on the page changes.
   *
   * The dependency is the joined id string, not the `active` array: that array
   * is rebuilt by `.filter()` on every render, so depending on it would tear
   * down and re-create the interval continuously.
   */
  const activeIds = active.map((job) => job.id).join(',');

  React.useEffect(() => {
    if (!activeIds) return undefined;
    const timer = window.setInterval(() => {
      activeIds.split(',').forEach((id) => ingestionService.advance(id));
      void queryClient.invalidateQueries({ queryKey: queryKeys.uploads });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [activeIds, queryClient]);

  const totalRecords = rows.reduce((sum, job) => sum + job.recordCount, 0);
  const averageQuality = completed.length
    ? completed.reduce((sum, job) => sum + job.dataQualityScore, 0) / completed.length
    : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Data Ingestion"
        subtitle="Upload ESS measurement files, watch them through validation and feature extraction, and correct rejected rows before they reach the models."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Uploads"
          value={rows.length}
          icon={UploadCloud}
          context={`${active.length} in flight · ${failed.length} failed`}
        />
        <MetricCard
          label="Records processed"
          value={formatInteger(totalRecords)}
          icon={Layers}
          context="Across every upload in the retention window"
        />
        <MetricCard
          label="Mean data quality"
          value={averageQuality.toFixed(1)}
          icon={Gauge}
          intent={averageQuality >= 95 ? 'healthy' : averageQuality >= 80 ? 'warning' : 'critical'}
          context="Completeness, spec conformance and duplicate rate"
          help="Composite score. Uploads below 80 are held for review before their results are published."
        />
        <MetricCard
          label="Failed uploads"
          value={failed.length}
          icon={FileWarning}
          intent={failed.length > 0 ? 'critical' : 'healthy'}
          context={failed.length > 0 ? 'Awaiting correction and retry' : 'No failures in this period'}
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Upload measurement data</CardTitle>
            <p className="text-xs text-muted-foreground">
              Files are checked for schema, units and specification windows before any row reaches the models.
            </p>
          </CardHeader>
          <CardContent>
            <FileUploader
              disabled={createUpload.isPending}
              onFiles={(files) => {
                files.forEach((file) => createUpload.mutate({ file }));
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Processing pipeline</CardTitle>
            <p className="text-xs text-muted-foreground">
              Every upload passes through the same six stages. A failure halts the job at its stage rather
              than partially publishing results.
            </p>
          </CardHeader>
          <CardContent>
            <ProcessingPipeline
              orientation="vertical"
              stages={
                active[0]?.pipeline ??
                rows[0]?.pipeline ?? [
                  { stage: 'upload', state: 'pending', progress: 0, startedAt: null, completedAt: null, detail: 'Transfer the file from the browser to the ingestion service.', durationMs: null },
                  { stage: 'validation', state: 'pending', progress: 0, startedAt: null, completedAt: null, detail: 'Schema, unit and specification-window checks on every row.', durationMs: null },
                  { stage: 'parsing', state: 'pending', progress: 0, startedAt: null, completedAt: null, detail: 'Normalise records into the platform measurement schema.', durationMs: null },
                  { stage: 'feature-extraction', state: 'pending', progress: 0, startedAt: null, completedAt: null, detail: 'Derive rolling statistics, drift rates and spectral features.', durationMs: null },
                  { stage: 'ai-processing', state: 'pending', progress: 0, startedAt: null, completedAt: null, detail: 'Run degradation forecasting, anomaly detection and risk scoring.', durationMs: null },
                  { stage: 'completed', state: 'pending', progress: 0, startedAt: null, completedAt: null, detail: 'Publish results to lots, components and predictions.', durationMs: null },
                ]
              }
            />
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">
            Processing
            <TabCount>{active.length}</TabCount>
          </TabsTrigger>
          <TabsTrigger value="history">
            Upload history
            <TabCount>{rows.length}</TabCount>
          </TabsTrigger>
          <TabsTrigger value="failed">
            Failed
            <TabCount>{failed.length}</TabCount>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4 space-y-2.5">
          {uploads.isLoading ? (
            <ListSkeleton rows={3} />
          ) : active.length === 0 ? (
            <Card>
              <CardContent className="pt-4">
                <EmptyState
                  icon={UploadCloud}
                  title="Nothing processing"
                  description="Drop a CSV, Excel or JSON export above to start an ingestion run. Progress appears here in real time."
                  size="sm"
                />
              </CardContent>
            </Card>
          ) : (
            active.map((job) => (
              <UploadProgress
                key={job.id}
                job={job}
                onCancel={(id) => cancelUpload.mutate(id)}
                onInspect={setInspecting}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-4 space-y-2.5">
          {uploads.isLoading ? (
            <ListSkeleton rows={5} />
          ) : uploads.isError ? (
            <ErrorState error={uploads.error} onRetry={() => void uploads.refetch()} />
          ) : rows.length === 0 ? (
            <Card>
              <CardContent className="pt-4">
                <EmptyState
                  icon={Database}
                  title="No uploads yet"
                  description="Once ESS measurement data is ingested, every run and its data quality score is recorded here."
                  size="sm"
                />
              </CardContent>
            </Card>
          ) : (
            rows.map((job) => (
              <UploadProgress
                key={job.id}
                job={job}
                onCancel={(id) => cancelUpload.mutate(id)}
                onRetry={(id) => retryUpload.mutate(id)}
                onInspect={setInspecting}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="failed" className="mt-4 space-y-2.5">
          {failed.length === 0 ? (
            <Card>
              <CardContent className="pt-4">
                <EmptyState
                  title="No failed uploads"
                  description="Every ingestion run in this period completed successfully."
                  size="sm"
                />
              </CardContent>
            </Card>
          ) : (
            failed.map((job) => (
              <UploadProgress
                key={job.id}
                job={job}
                onRetry={(id) => retryUpload.mutate(id)}
                onInspect={setInspecting}
              />
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Validation detail */}
      <Dialog open={Boolean(inspecting)} onOpenChange={(open) => !open && setInspecting(null)}>
        <DialogContent size="xl" className="max-h-[86vh]">
          <DialogHeader>
            <DialogTitle>{inspecting?.fileName}</DialogTitle>
            <DialogDescription>
              {inspecting
                ? `${formatInteger(inspecting.recordCount)} records · ${formatInteger(inspecting.invalidRecords)} rejected · ${formatBytes(inspecting.fileSizeBytes)} · quality ${inspecting.dataQualityScore.toFixed(1)}`
                : ''}
            </DialogDescription>
          </DialogHeader>

          <DialogBody>
            {inspecting ? (
              <div className="space-y-4">
                <ProcessingPipeline stages={inspecting.pipeline} orientation="vertical" />

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold">Validation issues</h3>
                  <ValidationTable
                    issues={validation.data}
                    isLoading={validation.isLoading}
                    error={validation.error}
                    onDownloadReport={() =>
                      void ingestionService.downloadErrorReport(inspecting.id, inspecting.fileName)
                    }
                    onApplyAutoFixes={() =>
                      toast.info(
                        'Auto-fixes require approval',
                        'Corrections are applied server-side once a QA engineer approves the change set.',
                      )
                    }
                  />
                </div>
              </div>
            ) : null}
          </DialogBody>
        </DialogContent>
      </Dialog>

      {/* Standalone validation table for the most recent failure. */}
      {failed.length > 0 && !inspecting ? (
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle>Validation report — {failed[0]?.fileName}</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatInteger(failed[0]?.invalidRecords ?? 0)} rows were rejected. Correct them at source and
                retry, or download the report for the test lab.
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setInspecting(failed[0] ?? null)}>
              Open detail
            </Button>
          </CardHeader>
          <CardContent>
            <LatestValidation uploadId={failed[0]?.id} fileName={failed[0]?.fileName} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function LatestValidation({ uploadId, fileName }: { uploadId?: string; fileName?: string }) {
  const validation = useValidationIssues(uploadId);

  return (
    <ValidationTable
      issues={validation.data?.slice(0, 12)}
      isLoading={validation.isLoading}
      error={validation.error}
      onDownloadReport={
        uploadId && fileName
          ? () => void ingestionService.downloadErrorReport(uploadId, fileName)
          : undefined
      }
    />
  );
}
