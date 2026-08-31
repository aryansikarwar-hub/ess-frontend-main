import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DonutChart } from '@/components/charts/DonutChart';
import { DeltaBadge } from '@/components/common/RiskBadge';
import type { RiskDistributionBucket } from '@/types/risk';
import { RISK_LEVEL_LABELS, RISK_TOKENS } from '@/utils/riskUtils';
import { formatInteger } from '@/utils/formatting';
import { CardSkeleton } from '@/components/common/SkeletonLoader';

export interface RiskDistributionProps {
  buckets: RiskDistributionBucket[];
  isLoading?: boolean;
  error?: unknown;
  /** Chart only, without the card wrapper. */
  bare?: boolean;
  className?: string;
}

/**
 * Risk mix across the monitored component population.
 *
 * The donut carries the shape; the legend carries the numbers and the movement.
 * Both are needed — "18% critical" is a very different sentence when critical
 * is up eleven points on the previous period.
 */
export function RiskDistribution({ buckets, isLoading, error, bare, className }: RiskDistributionProps) {
  if (isLoading && !bare) return <CardSkeleton lines={5} className={className} />;

  const total = buckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const atRisk = buckets
    .filter((bucket) => bucket.level === 'high' || bucket.level === 'critical')
    .reduce((sum, bucket) => sum + bucket.count, 0);

  const slices = buckets.map((bucket) => ({
    label: RISK_LEVEL_LABELS[bucket.level],
    value: bucket.count,
    color: RISK_TOKENS[bucket.level].chart,
  }));

  const body = (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)] sm:items-center">
      <DonutChart
        data={slices}
        height={176}
        thickness={22}
        isLoading={isLoading}
        error={error}
        centerValue={formatInteger(atRisk)}
        centerLabel="At risk"
        description={`Risk distribution across ${formatInteger(total)} components. ${buckets
          .map((bucket) => `${RISK_LEVEL_LABELS[bucket.level]}: ${bucket.count}`)
          .join(', ')}.`}
      />

      <ul className="space-y-1.5">
        {buckets.map((bucket) => {
          const tokens = RISK_TOKENS[bucket.level];
          return (
            <li key={bucket.level}>
              <Link
                to={`/components?risk=${bucket.level}`}
                className={cn(
                  'flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors hover:bg-accent',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                )}
              >
                <span
                  className="size-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: tokens.chart }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                  {RISK_LEVEL_LABELS[bucket.level]}
                </span>
                <span className="shrink-0 text-xs font-semibold tabular-nums">
                  {formatInteger(bucket.count)}
                </span>
                <span className="w-11 shrink-0 text-right text-2xs tabular-nums text-muted-foreground">
                  {bucket.percentage.toFixed(1)}%
                </span>
                <span className="w-12 shrink-0 text-right">
                  <DeltaBadge value={bucket.delta} higherIsBetter={false} suffix="" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  if (bare) return <div className={className}>{body}</div>;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Risk Distribution</CardTitle>
        <p className="text-xs text-muted-foreground">
          {formatInteger(total)} components assessed · change against the previous 30 days
        </p>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
