import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import type { HorizonPrediction } from '@/types/prediction';
import { healthColor } from '@/utils/riskUtils';

export interface PredictionTimelineProps {
  currentHealth: number;
  horizons: HorizonPrediction[];
  size?: 'sm' | 'default';
  className?: string;
}

/**
 * Health across the forecast horizons: now → 24h → 48h → 96h → 168h.
 *
 * Rendered as a stepped strip rather than a chart. At this size a chart would
 * need axes to be readable and would still convey less than five labelled
 * numbers with a colour ramp; the shape of the decline is the message.
 */
export function PredictionTimeline({
  currentHealth,
  horizons,
  size = 'default',
  className,
}: PredictionTimelineProps) {
  const steps = [
    { label: 'Now', hours: 0, health: currentHealth, confidence: 1 },
    ...horizons.map((horizon) => ({
      label: `${horizon.horizonHours}h`,
      hours: horizon.horizonHours,
      health: horizon.healthScore,
      confidence: horizon.confidence,
    })),
  ];

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-end gap-1">
        {steps.map((step, index) => {
          const colour = healthColor(step.health);
          const isNow = index === 0;

          return (
            <Tooltip
              key={step.label}
              content={
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    {isNow ? 'Current health' : `Forecast at ${step.label}`}
                  </p>
                  <p className="tabular-nums">{step.health.toFixed(0)}% health</p>
                  {!isNow ? (
                    <p className="text-muted-foreground tabular-nums">
                      {(step.confidence * 100).toFixed(0)}% confidence
                    </p>
                  ) : null}
                </div>
              }
            >
              <div
                className={cn(
                  'group flex flex-1 cursor-default flex-col items-center gap-1 rounded px-0.5 py-1',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                )}
                tabIndex={0}
              >
                <span
                  className={cn(
                    'font-semibold leading-none tabular-nums',
                    size === 'sm' ? 'text-xs' : 'text-sm',
                    isNow && 'text-foreground',
                  )}
                  style={{ color: isNow ? undefined : colour }}
                >
                  {step.health.toFixed(0)}
                  <span className="text-[0.7em] font-medium opacity-70">%</span>
                </span>

                <span
                  className={cn(
                    'w-full rounded-full transition-all',
                    size === 'sm' ? 'h-1' : 'h-1.5',
                    // Forecast steps are drawn at reduced opacity — they are the
                    // model's opinion, not a measurement.
                    isNow ? 'opacity-100' : 'opacity-70',
                  )}
                  style={{ backgroundColor: colour }}
                />

                <span
                  className={cn(
                    'leading-none text-muted-foreground',
                    size === 'sm' ? 'text-[0.625rem]' : 'text-2xs',
                    isNow && 'font-semibold text-foreground',
                  )}
                >
                  {step.label}
                </span>
              </div>
            </Tooltip>
          );
        })}
      </div>

      <p className="sr-only">
        Forecast health:{' '}
        {steps.map((step) => `${step.label} ${step.health.toFixed(0)} percent`).join(', ')}.
      </p>
    </div>
  );
}
