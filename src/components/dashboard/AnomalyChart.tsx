import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart } from '@/components/charts/BarChart';
import { ChartLegend } from '@/components/charts/ChartContainer';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import type { AnomalyTrendPoint } from '@/types/dashboard';
import { formatDate } from '@/utils/dateUtils';

export interface AnomalyChartProps {
  data: AnomalyTrendPoint[] | undefined;
  isLoading?: boolean;
  error?: unknown;
  className?: string;
}

/**
 * Detections per day, stacked by model.
 *
 * Splitting by detector rather than showing a single total is deliberate: when
 * one model's bar grows and the others stay flat, that is a model problem, not
 * a hardware problem, and the distinction saves a wasted investigation.
 */
export function AnomalyChart({ data, isLoading, error, className }: AnomalyChartProps) {
  const rows = data ?? [];

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Anomaly Detection Trend</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">Detections per day by model, last 30 days</p>
        </div>
        <ChartLegend
          items={[
            { label: 'Isolation Forest', color: CHART_COLORS.primary, area: true },
            { label: 'Local Outlier Factor', color: CHART_COLORS.teal, area: true },
            { label: 'Autoencoder', color: CHART_COLORS.violet, area: true },
          ]}
        />
      </CardHeader>

      <CardContent>
        <BarChart
          data={rows}
          xKey="date"
          height={240}
          isLoading={isLoading}
          error={error}
          xTickFormatter={(value) => formatDate(String(value), 'd MMM')}
          labelFormatter={(value) => formatDate(String(value), 'EEEE d MMM yyyy')}
          valueFormatter={(value) => `${value} detections`}
          series={[
            { key: 'isolationForest', label: 'Isolation Forest', color: CHART_COLORS.primary, stackId: 'models' },
            { key: 'localOutlierFactor', label: 'Local Outlier Factor', color: CHART_COLORS.teal, stackId: 'models' },
            { key: 'autoencoder', label: 'Autoencoder', color: CHART_COLORS.violet, stackId: 'models' },
          ]}
          description="Daily anomaly detections split by detection model over the last thirty days."
        />
      </CardContent>
    </Card>
  );
}
