import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { RootCauseAnalysis } from '@/types/prediction';
import { CATEGORICAL } from '@/components/charts/chartTheme';
import { CardSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { AiPanelMarker } from './ModelBadge';

export interface RootCausePanelProps {
  data: RootCauseAnalysis | undefined;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  className?: string;
}

/**
 * Probabilistic root-cause decomposition.
 *
 * Presented as competing hypotheses with a residual "Other" bucket, never as a
 * single verdict. A model that says "temperature drift, 62%" is being useful;
 * one that says "the cause is temperature drift" is overstating what it knows,
 * and an engineer who is burned by that once stops trusting the panel entirely.
 */
export function RootCausePanel({ data, isLoading, error, onRetry, className }: RootCausePanelProps) {
  if (isLoading) return <CardSkeleton lines={5} className={className} />;
  if (error) {
    return (
      <Card className={className}>
        <ErrorState error={error} onRetry={onRetry} size="sm" />
      </Card>
    );
  }
  if (!data) return null;

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0">
          <CardTitle>Potential root causes</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Competing hypotheses ranked by posterior probability.
          </p>
        </div>
        <AiPanelMarker />
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-xs leading-relaxed text-muted-foreground">{data.summary}</p>

        {/* Stacked probability bar — the whole must visibly sum to 100%. */}
        <div className="space-y-1.5">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {data.causes.map((cause, index) => (
              <div
                key={cause.cause}
                style={{
                  width: `${cause.probability * 100}%`,
                  backgroundColor: cause.cause === 'Other' ? 'hsl(var(--muted-foreground))' : CATEGORICAL[index],
                }}
              />
            ))}
          </div>
        </div>

        <ul className="space-y-3">
          {data.causes.map((cause, index) => (
            <li key={cause.cause}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="size-2 shrink-0 rounded-[2px]"
                    style={{
                      backgroundColor:
                        cause.cause === 'Other' ? 'hsl(var(--muted-foreground))' : CATEGORICAL[index],
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-medium">{cause.cause}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {(cause.probability * 100).toFixed(0)}%
                </span>
              </div>

              {cause.description ? (
                <p className="mt-1 pl-3.5 text-xs leading-relaxed text-muted-foreground">
                  {cause.description}
                </p>
              ) : null}

              {cause.supportingMeasurements.length > 0 ? (
                <dl className="mt-1.5 space-y-1 pl-3.5">
                  {cause.supportingMeasurements.map((measurement) => (
                    <div
                      key={measurement.label}
                      className="flex flex-wrap items-baseline gap-x-2 text-2xs"
                    >
                      <dt className="text-muted-foreground">{measurement.label}</dt>
                      <dd className="font-semibold tabular-nums text-critical">{measurement.observed}</dd>
                      <dd className="text-muted-foreground">
                        expected <span className="tabular-nums">{measurement.expected}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </li>
          ))}
        </ul>

        <Separator />

        <p className="text-2xs text-muted-foreground">
          Probabilities are the model's posterior over known failure mechanisms for this component family.
          They are decision support, not a determination — physical inspection remains the authority.
        </p>
      </CardContent>
    </Card>
  );
}
