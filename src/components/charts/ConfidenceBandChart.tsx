import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AXIS_PROPS, CHART_COLORS, CHART_MARGIN, CURSOR_PROPS, GRID_PROPS } from './chartTheme';
import { ChartContainer, ChartTooltip } from './ChartContainer';

export interface ConfidenceBandPoint {
  observed: number | null;
  predicted: number | null;
  confidenceLower: number | null;
  confidenceUpper: number | null;
}

export interface ConfidenceBandChartProps<T extends ConfidenceBandPoint> {
  data: T[];
  xKey: string;
  height?: number;
  description: string;
  isLoading?: boolean;
  error?: unknown;
  xTickFormatter?: (value: string | number) => string;
  labelFormatter?: (label: string | number) => string;
  /** Value at which the part is considered failed. */
  failureThreshold?: number;
  /** X value where observation ends and forecast begins. */
  forecastStart?: string | number;
  yDomain?: [number, number];
  className?: string;
}

/**
 * The forecast chart — the single most important visualisation in the platform.
 *
 * Three distinct visual treatments, because conflating them is how a model's
 * guess gets mistaken for a measurement:
 *
 *   Observed      solid line, brand blue      — this happened
 *   Predicted     dashed line, AI violet      — the model's central estimate
 *   Uncertainty   translucent violet band     — where the truth probably lies
 *
 * The forecast region also carries a tinted backdrop and a labelled boundary,
 * so the distinction survives being printed in greyscale for a review pack.
 */
export function ConfidenceBandChart<T extends ConfidenceBandPoint>({
  data,
  xKey,
  height = 300,
  description,
  isLoading,
  error,
  xTickFormatter,
  labelFormatter,
  failureThreshold,
  forecastStart,
  yDomain = [0, 100],
  className,
}: ConfidenceBandChartProps<T>) {
  // `xKey` is a runtime string, so the row is widened before indexing.
  const lastRow = data.length > 0 ? (data[data.length - 1] as unknown as Record<string, unknown>) : undefined;
  const lastX = lastRow ? (lastRow[xKey] as string | number) : undefined;

  // Recharts stacks an area from a baseline, so the band is drawn as the lower
  // bound (transparent) plus the height of the band (tinted) on the same stack.
  const withBand = data.map((point) => ({
    ...point,
    bandBase: point.confidenceLower,
    bandHeight:
      point.confidenceUpper !== null && point.confidenceLower !== null
        ? point.confidenceUpper - point.confidenceLower
        : null,
  }));

  return (
    <ChartContainer
      height={height}
      isLoading={isLoading}
      error={error}
      isEmpty={!isLoading && data.length === 0}
      description={description}
      className={className}
    >
      <ComposedChart data={withBand} margin={CHART_MARGIN}>
        <defs>
          <linearGradient id="forecast-region" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.ai} stopOpacity={0.07} />
            <stop offset="100%" stopColor={CHART_COLORS.ai} stopOpacity={0.02} />
          </linearGradient>
        </defs>

        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey={xKey} {...AXIS_PROPS} tickFormatter={xTickFormatter} minTickGap={28} />
        <YAxis {...AXIS_PROPS} domain={yDomain} width={40} tickFormatter={(value) => `${value}%`} />

        {forecastStart !== undefined && lastX !== undefined ? (
          <ReferenceArea x1={forecastStart} x2={lastX} fill="url(#forecast-region)" strokeOpacity={0} />
        ) : null}

        {failureThreshold !== undefined ? (
          <ReferenceLine
            y={failureThreshold}
            stroke={CHART_COLORS.critical}
            strokeDasharray="4 4"
            strokeWidth={1.5}
            label={{
              value: `Failure threshold ${failureThreshold}%`,
              position: 'insideBottomRight',
              fill: CHART_COLORS.critical,
              fontSize: 10,
              fontWeight: 600,
            }}
          />
        ) : null}

        {forecastStart !== undefined ? (
          <ReferenceLine
            x={forecastStart}
            stroke={CHART_COLORS.muted}
            strokeDasharray="2 3"
            label={{
              value: 'Now',
              position: 'insideTopLeft',
              fill: CHART_COLORS.muted,
              fontSize: 10,
              fontWeight: 600,
            }}
          />
        ) : null}

        <Tooltip
          cursor={CURSOR_PROPS}
          content={
            <ChartTooltip
              labelFormatter={labelFormatter}
              exclude={['bandBase', 'bandHeight']}
              valueFormatter={(value) => (value === null ? '—' : `${Number(value).toFixed(1)}%`)}
              footer={(items) => {
                const point = items[0]?.payload as ConfidenceBandPoint | undefined;
                if (!point || point.confidenceLower === null || point.confidenceUpper === null) return null;
                return (
                  <p className="text-2xs text-muted-foreground">
                    95% interval{' '}
                    <span className="font-semibold tabular-nums text-foreground">
                      {point.confidenceLower.toFixed(1)}–{point.confidenceUpper.toFixed(1)}%
                    </span>
                  </p>
                );
              }}
            />
          }
        />

        <Area
          dataKey="bandBase"
          stackId="band"
          stroke="none"
          fill="transparent"
          isAnimationActive={false}
          legendType="none"
        />
        <Area
          dataKey="bandHeight"
          name="95% confidence interval"
          stackId="band"
          stroke="none"
          fill={CHART_COLORS.ai}
          fillOpacity={0.16}
          isAnimationActive={false}
        />

        <Line
          type="monotone"
          dataKey="observed"
          name="Observed"
          stroke={CHART_COLORS.primary}
          strokeWidth={2.25}
          dot={false}
          activeDot={{ r: 3.5, strokeWidth: 2, stroke: 'hsl(var(--card))' }}
          connectNulls={false}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="predicted"
          name="Predicted"
          stroke={CHART_COLORS.ai}
          strokeWidth={2.25}
          strokeDasharray="5 4"
          dot={false}
          activeDot={{ r: 3.5, strokeWidth: 2, stroke: 'hsl(var(--card))' }}
          connectNulls={false}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ChartContainer>
  );
}
