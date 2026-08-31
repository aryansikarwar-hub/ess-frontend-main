import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import { confidenceLabel } from '@/utils/riskUtils';

export interface ConfidenceIndicatorProps {
  /** 0–1. */
  value: number;
  variant?: 'bar' | 'segments' | 'inline';
  size?: 'sm' | 'default';
  showLabel?: boolean;
  className?: string;
}

const TONE: Record<'High' | 'Moderate' | 'Low', { bar: string; text: string }> = {
  High: { bar: 'bg-healthy', text: 'text-healthy' },
  Moderate: { bar: 'bg-warning', text: 'text-warning' },
  Low: { bar: 'bg-critical', text: 'text-critical' },
};

/**
 * Model confidence.
 *
 * Always paired with the word High / Moderate / Low, not just a percentage.
 * "0.71" means nothing to a QA manager deciding whether to hold a lot; "71% —
 * Moderate" does. The five-segment variant reads at a glance in dense lists.
 */
export function ConfidenceIndicator({
  value,
  variant = 'bar',
  size = 'default',
  showLabel = true,
  className,
}: ConfidenceIndicatorProps) {
  const clamped = Math.min(1, Math.max(0, value));
  const percent = Math.round(clamped * 100);
  const band = confidenceLabel(clamped);
  const tone = TONE[band];

  const description = `Model confidence ${percent} percent, ${band.toLowerCase()}`;

  if (variant === 'inline') {
    return (
      <span className={cn('inline-flex items-center gap-1.5 text-xs', className)} title={description}>
        <span className={cn('size-1.5 shrink-0 rounded-full', tone.bar)} aria-hidden="true" />
        <span className="font-semibold tabular-nums">{percent}%</span>
        {showLabel ? <span className="text-muted-foreground">{band}</span> : null}
      </span>
    );
  }

  if (variant === 'segments') {
    const filled = Math.round(clamped * 5);
    return (
      <Tooltip content={description}>
        <span className={cn('inline-flex items-center gap-1.5', className)}>
          <span className="flex items-center gap-[3px]" role="img" aria-label={description}>
            {Array.from({ length: 5 }).map((_, index) => (
              <span
                key={index}
                className={cn(
                  'w-1.5 rounded-[1px]',
                  size === 'sm' ? 'h-2.5' : 'h-3',
                  index < filled ? tone.bar : 'bg-muted',
                )}
              />
            ))}
          </span>
          <span className="text-xs font-semibold tabular-nums">{percent}%</span>
        </span>
      </Tooltip>
    );
  }

  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="label-meta">Model confidence</span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-sm font-semibold tabular-nums">{percent}%</span>
          {showLabel ? <span className={cn('text-2xs font-semibold', tone.text)}>{band}</span> : null}
        </span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Model confidence"
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-500', tone.bar)}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
