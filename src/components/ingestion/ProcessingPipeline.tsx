import { AlertCircle, Check, CircleDashed, Loader2, MinusCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PipelineStageState, StageState } from '@/types/ingestion';
import { PIPELINE_STAGE_LABELS } from '@/types/ingestion';
import { formatDuration } from '@/utils/dateUtils';
import { Tooltip } from '@/components/ui/tooltip';

const STATE_ICONS: Record<StageState, LucideIcon> = {
  completed: Check,
  active: Loader2,
  failed: AlertCircle,
  pending: CircleDashed,
  skipped: MinusCircle,
};

const STATE_STYLES: Record<StageState, { node: string; connector: string; label: string }> = {
  completed: {
    node: 'border-healthy bg-healthy text-healthy-foreground',
    connector: 'bg-healthy',
    label: 'text-foreground',
  },
  active: {
    node: 'border-primary bg-primary text-primary-foreground',
    connector: 'bg-border',
    label: 'text-foreground font-semibold',
  },
  failed: {
    node: 'border-critical bg-critical text-critical-foreground',
    connector: 'bg-border',
    label: 'text-critical font-semibold',
  },
  pending: {
    node: 'border-border bg-card text-muted-foreground',
    connector: 'bg-border',
    label: 'text-muted-foreground',
  },
  skipped: {
    node: 'border-border bg-muted text-muted-foreground',
    connector: 'bg-border',
    label: 'text-muted-foreground',
  },
};

export interface ProcessingPipelineProps {
  stages: PipelineStageState[];
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

/**
 * The six-stage ingestion pipeline: upload → validation → parsing → feature
 * extraction → AI processing → completed.
 *
 * The horizontal form is the summary shown against an upload row; the vertical
 * form carries per-stage detail and timing and is used in the drawer. Both read
 * from the same state, so they can never disagree about where a job is.
 */
export function ProcessingPipeline({
  stages,
  orientation = 'horizontal',
  className,
}: ProcessingPipelineProps) {
  if (orientation === 'vertical') {
    return (
      <ol className={cn('space-y-0', className)}>
        {stages.map((stage, index) => {
          const styles = STATE_STYLES[stage.state];
          const Icon = STATE_ICONS[stage.state];
          const last = index === stages.length - 1;

          return (
            <li key={stage.stage} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-full border-2',
                    styles.node,
                  )}
                >
                  <Icon className={cn('size-3', stage.state === 'active' && 'animate-spin')} aria-hidden="true" />
                </span>
                {!last ? <span className={cn('w-0.5 flex-1', styles.connector)} aria-hidden="true" /> : null}
              </div>

              <div className={cn('min-w-0 flex-1', last ? 'pb-0' : 'pb-4')}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className={cn('text-sm', styles.label)}>{PIPELINE_STAGE_LABELS[stage.stage]}</span>
                  {stage.durationMs !== null ? (
                    <span className="shrink-0 text-2xs tabular-nums text-muted-foreground">
                      {formatDuration(stage.durationMs)}
                    </span>
                  ) : null}
                </div>

                {stage.detail ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{stage.detail}</p>
                ) : null}

                {stage.state === 'active' ? (
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-500"
                      style={{ width: `${stage.progress}%` }}
                    />
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol
      className={cn('flex items-center', className)}
      aria-label="Ingestion pipeline progress"
    >
      {stages.map((stage, index) => {
        const styles = STATE_STYLES[stage.state];
        const Icon = STATE_ICONS[stage.state];
        const last = index === stages.length - 1;

        return (
          <li key={stage.stage} className={cn('flex items-center', !last && 'flex-1')}>
            <Tooltip
              content={
                <div className="space-y-0.5">
                  <p className="font-semibold">{PIPELINE_STAGE_LABELS[stage.stage]}</p>
                  <p className="capitalize text-muted-foreground">{stage.state}</p>
                  {stage.detail ? <p className="text-muted-foreground">{stage.detail}</p> : null}
                </div>
              }
            >
              <span
                tabIndex={0}
                className={cn(
                  'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  styles.node,
                )}
              >
                <Icon
                  className={cn('size-2.5', stage.state === 'active' && 'animate-spin')}
                  aria-hidden="true"
                />
                <span className="sr-only">
                  {PIPELINE_STAGE_LABELS[stage.stage]}: {stage.state}
                </span>
              </span>
            </Tooltip>

            {!last ? <span className={cn('mx-1 h-0.5 flex-1 rounded-full', styles.connector)} aria-hidden="true" /> : null}
          </li>
        );
      })}
    </ol>
  );
}
