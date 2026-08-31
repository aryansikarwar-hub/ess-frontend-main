import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ConfidenceBandChart } from '@/components/charts/ConfidenceBandChart';
import { ChartLegend } from '@/components/charts/ChartContainer';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { ModelBadge } from '@/components/ai/ModelBadge';
import type { Prediction } from '@/types/prediction';
import { CardSkeleton } from '@/components/common/SkeletonLoader';

export interface PredictionChartProps {
  prediction: Prediction | undefined;
  isLoading?: boolean;
  error?: unknown;
  title?: string;
  height?: number;
  className?: string;
}

/**
 * The forecast panel that anchors the dashboard.
 *
 * Shows the highest-risk component in the fleet rather than an aggregate: an
 * averaged forecast across nine hundred parts is always reassuring and always
 * useless. The part about to fail is the one worth the space.
 */
export function PredictionChart({
  prediction,
  isLoading,
  error,
  title = 'Prediction Timeline',
  height = 280,
  className,
}: PredictionChartProps) {
  if (isLoading || !prediction) {
    return isLoading ? <CardSkeleton lines={7} className={className} /> : null;
  }

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            <Link to={`/components/${prediction.componentId}`} className="font-mono font-medium text-primary hover:underline">
              {prediction.componentId}
            </Link>{' '}
            · {prediction.componentType} · {prediction.lotNumber}
          </p>
        </div>
        <ModelBadge model={prediction.model} />
      </CardHeader>

      <CardContent className="space-y-3">
        <ChartLegend
          items={[
            { label: 'Observed', color: CHART_COLORS.primary },
            { label: 'Predicted', color: CHART_COLORS.ai, dashed: true },
            { label: '95% confidence interval', color: CHART_COLORS.ai, area: true },
          ]}
        />

        <ConfidenceBandChart
          data={prediction.series}
          xKey="offsetHours"
          height={height}
          error={error}
          failureThreshold={40}
          forecastStart={0}
          xTickFormatter={(value) => {
            const hours = Number(value);
            return hours === 0 ? 'Now' : hours > 0 ? `+${hours}h` : `${hours}h`;
          }}
          labelFormatter={(value) => {
            const hours = Number(value);
            return hours === 0 ? 'Now' : hours > 0 ? `${hours} hours ahead` : `${Math.abs(hours)} hours ago`;
          }}
          description={`Health forecast for ${prediction.componentId}: observed history to the left of the "now" marker, model prediction and confidence band to the right.`}
        />

        <div className="flex items-center justify-between gap-2">
          <p className="text-2xs text-muted-foreground">
            Uncertainty widens with the horizon. Treat the band, not the line, as the forecast.
          </p>
          <Button size="xs" variant="ghost" asChild>
            <Link to="/predictions">
              All predictions
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
