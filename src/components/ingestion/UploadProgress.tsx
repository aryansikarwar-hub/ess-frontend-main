import { FileJson, FileSpreadsheet, FileText, RotateCcw, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tooltip } from '@/components/ui/tooltip';
import type { UploadFormat, UploadJob } from '@/types/ingestion';
import { PIPELINE_STAGE_LABELS } from '@/types/ingestion';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatBytes, formatInteger } from '@/utils/formatting';
import { formatRelative } from '@/utils/dateUtils';
import { ProcessingPipeline } from './ProcessingPipeline';

const FORMAT_ICONS: Record<UploadFormat, LucideIcon> = {
  csv: FileText,
  xlsx: FileSpreadsheet,
  json: FileJson,
};

export interface UploadProgressProps {
  job: UploadJob;
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
  onInspect?: (job: UploadJob) => void;
  className?: string;
}

/**
 * One upload, with its transfer progress, pipeline position and data quality.
 *
 * Quality score is shown as prominently as the record count on purpose: 42,000
 * rows ingested at a quality of 61 is worse news than 8,000 rows at 99, and the
 * two numbers are easy to conflate when only one of them is visible.
 */
export function UploadProgress({ job, onCancel, onRetry, onInspect, className }: UploadProgressProps) {
  const Icon = FORMAT_ICONS[job.format];
  const transferring = job.status === 'uploading';
  const active = job.status === 'processing' || transferring;
  const failed = job.status === 'failed';

  const qualityIntent =
    job.dataQualityScore >= 95 ? 'healthy' : job.dataQualityScore >= 80 ? 'warning' : 'critical';

  return (
    <div className={cn('rounded-md border border-border bg-card p-3', className)}>
      <div className="flex items-start gap-2.5">
        <span
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded border border-border bg-surface-sunken text-muted-foreground"
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <button
                type="button"
                onClick={onInspect ? () => onInspect(job) : undefined}
                disabled={!onInspect}
                className={cn(
                  'block max-w-full truncate text-left text-sm font-medium',
                  onInspect && 'hover:text-primary hover:underline',
                )}
              >
                {job.fileName}
              </button>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-2xs text-muted-foreground">
                <span>{formatBytes(job.fileSizeBytes)}</span>
                <span className="uppercase">{job.format}</span>
                {job.lotNumber ? <span>{job.lotNumber}</span> : null}
                <span>{job.uploadedBy}</span>
                <span>{formatRelative(job.startedAt)}</span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <StatusBadge
                kind="report"
                value={
                  job.status === 'completed'
                    ? 'ready'
                    : job.status === 'failed'
                      ? 'failed'
                      : job.status === 'cancelled'
                        ? 'expired'
                        : job.status === 'queued'
                          ? 'queued'
                          : 'generating'
                }
                size="sm"
              />

              {active && onCancel ? (
                <Tooltip content="Cancel this upload">
                  <Button variant="ghost" size="icon-xs" onClick={() => onCancel(job.id)}>
                    <X aria-hidden="true" />
                    <span className="sr-only">Cancel upload</span>
                  </Button>
                </Tooltip>
              ) : null}

              {failed && onRetry ? (
                <Tooltip content="Retry from validation">
                  <Button variant="ghost" size="icon-xs" onClick={() => onRetry(job.id)}>
                    <RotateCcw aria-hidden="true" />
                    <span className="sr-only">Retry upload</span>
                  </Button>
                </Tooltip>
              ) : null}
            </div>
          </div>

          {/* Transfer bar, then pipeline once the bytes have landed. */}
          {transferring ? (
            <div className="mt-2 space-y-1">
              <div className="flex items-baseline justify-between text-2xs">
                <span className="text-muted-foreground">Transferring</span>
                <span className="font-semibold tabular-nums">{job.uploadProgress}%</span>
              </div>
              <Progress value={job.uploadProgress} size="sm" label="Upload progress" />
            </div>
          ) : (
            <div className="mt-2.5 space-y-1.5">
              <ProcessingPipeline stages={job.pipeline} />
              <p className="text-2xs text-muted-foreground">
                {failed
                  ? (job.errorMessage ?? 'Processing failed.')
                  : `Stage: ${PIPELINE_STAGE_LABELS[job.currentStage]}`}
              </p>
            </div>
          )}

          {job.recordCount > 0 ? (
            <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
              <Stat label="Records" value={formatInteger(job.recordCount)} />
              <Stat label="Valid" value={formatInteger(job.validRecords)} />
              <Stat
                label="Rejected"
                value={formatInteger(job.invalidRecords)}
                intent={job.invalidRecords > 0 ? 'critical' : undefined}
              />
              <Stat
                label="Quality"
                value={`${job.dataQualityScore.toFixed(1)}`}
                intent={qualityIntent}
              />
            </dl>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  intent,
}: {
  label: string;
  value: string;
  intent?: 'healthy' | 'warning' | 'critical';
}) {
  return (
    <div className="min-w-0">
      <dt className="label-meta">{label}</dt>
      <dd
        className={cn(
          'truncate text-xs font-semibold tabular-nums',
          intent === 'healthy' && 'text-healthy',
          intent === 'warning' && 'text-warning',
          intent === 'critical' && 'text-critical',
        )}
      >
        {value}
      </dd>
    </div>
  );
}
