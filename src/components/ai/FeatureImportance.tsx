import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import type { FeatureContribution } from '@/types/component';
import { MEASUREMENT_CATALOG } from '@/types/measurement';

export interface FeatureImportanceProps {
  factors: FeatureContribution[];
  /** Show the signed SHAP impact alongside the magnitude. */
  showDirection?: boolean;
  /** Cap the list; the remainder is summarised as "other". */
  limit?: number;
  className?: string;
}

/**
 * SHAP-style contribution bars.
 *
 * Two pieces of information per row, kept visually separate because they answer
 * different questions:
 *
 *   bar length  — how much this feature moved the score (magnitude)
 *   arrow       — which way it moved it (direction)
 *
 * Sorting by magnitude, not direction, is deliberate: the engineer's first
 * question is always "what is driving this", not "what is helping".
 */
export function FeatureImportance({
  factors,
  showDirection = true,
  limit,
  className,
}: FeatureImportanceProps) {
  const shown = limit ? factors.slice(0, limit) : factors;
  const remainder = limit && factors.length > limit ? factors.slice(limit) : [];
  const remainderShare = remainder.reduce((sum, factor) => sum + factor.contribution, 0);

  // Scale bars against the largest contributor rather than 100%, otherwise a
  // well-distributed model produces six barely-visible stubs.
  const maxContribution = Math.max(...shown.map((factor) => factor.contribution), 0.01);

  return (
    <ul className={cn('space-y-2.5', className)}>
      {shown.map((factor) => {
        const share = factor.contribution * 100;
        const width = (factor.contribution / maxContribution) * 100;
        const increasesRisk = factor.impact >= 0;
        const DirectionIcon = factor.impact === 0 ? Minus : increasesRisk ? TrendingUp : TrendingDown;
        const unit = factor.channel ? MEASUREMENT_CATALOG[factor.channel].label : null;

        return (
          <li key={factor.feature}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-xs font-medium">{factor.feature}</span>
                {showDirection ? (
                  <Tooltip
                    content={
                      increasesRisk
                        ? 'This feature is pushing the score upward.'
                        : 'This feature is currently reducing the score.'
                    }
                  >
                    <span
                      className={cn(
                        'shrink-0',
                        increasesRisk ? 'text-critical' : 'text-healthy',
                      )}
                    >
                      <DirectionIcon className="size-3" />
                      <span className="sr-only">
                        {increasesRisk ? 'increases risk' : 'decreases risk'}
                      </span>
                    </span>
                  </Tooltip>
                ) : null}
              </span>
              <span className="shrink-0 text-xs font-semibold tabular-nums">{share.toFixed(0)}%</span>
            </div>

            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    'h-full rounded-full transition-[width] duration-700 ease-out',
                    increasesRisk ? 'bg-ai' : 'bg-healthy',
                  )}
                  style={{ width: `${width}%` }}
                />
              </div>
              <span className="w-24 shrink-0 truncate text-right text-2xs tabular-nums text-muted-foreground">
                {factor.value}
              </span>
            </div>

            {unit ? <span className="sr-only">{unit} channel</span> : null}
          </li>
        );
      })}

      {remainder.length > 0 ? (
        <li className="flex items-baseline justify-between gap-3 pt-0.5 text-xs text-muted-foreground">
          <span>
            {remainder.length} further {remainder.length === 1 ? 'feature' : 'features'}
          </span>
          <span className="font-semibold tabular-nums">{(remainderShare * 100).toFixed(0)}%</span>
        </li>
      ) : null}
    </ul>
  );
}
