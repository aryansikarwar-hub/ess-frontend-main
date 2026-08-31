import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AreaChart } from '@/components/charts/AreaChart';
import { ChartLegend } from '@/components/charts/ChartContainer';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import type { HealthTrendPoint } from '@/types/dashboard';
import { formatDate } from '@/utils/dateUtils';

export interface HealthTrendChartProps {
  data: HealthTrendPoint[] | undefined;
  isLoading?: boolean;
  error?: unknown;
  className?: string;
}

/**
 * Fleet health over 30 days, with the P10–P90 spread behind the mean.
 *
 * The band matters more than the line: a stable average hiding a widening
 * spread means a subset of components is degrading while the rest are fine,
 * which is exactly the situation a mean alone conceals.
 */
export function HealthTrendChart({ data, isLoading, error, className }: HealthTrendChartProps) {
  const rows = (data ?? []).map((point) => ({
    date: point.date,
    // Charted as a stack: the P10 floor plus the height of the band.
    spreadBase: point.p10Health,
    spreadHeight: point.p90Health - point.p10Health,
    averageHealth: point.averageHealth,
  }));

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Component Health Trend</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Mean health with the 10th–90th percentile spread, last 30 days
          </p>
        </div>
        <ChartLegend
          items={[
            { label: 'Mean health', color: CHART_COLORS.primary },
            { label: 'P10–P90 spread', color: CHART_COLORS.primary, area: true },
          ]}
        />
      </CardHeader>

      <CardContent>
        <AreaChart
          data={rows}
          xKey="date"
          height={240}
          isLoading={isLoading}
          error={error}
          xTickFormatter={(value) => formatDate(String(value), 'd MMM')}
          labelFormatter={(value) => formatDate(String(value), 'EEEE d MMM yyyy')}
          yTickFormatter={(value) => `${value}%`}
          valueFormatter={(value) => `${Number(value).toFixed(1)}%`}
          series={[
            { key: 'spreadBase', label: 'P10', color: 'transparent', stackId: 'spread', fillOpacity: 0 },
            {
              key: 'spreadHeight',
              label: 'P10–P90 spread',
              color: CHART_COLORS.primary,
              stackId: 'spread',
              fillOpacity: 0.14,
            },
            { key: 'averageHealth', label: 'Mean health', color: CHART_COLORS.primary, fillOpacity: 0.12 },
          ]}
          description="Average component health with its percentile spread over the last thirty days."
        />
      </CardContent>
    </Card>
  );
}
