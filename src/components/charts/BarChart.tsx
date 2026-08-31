import { Bar, BarChart as RechartsBarChart, CartesianGrid, Cell, Tooltip, XAxis, YAxis } from 'recharts';
import { AXIS_PROPS, CHART_MARGIN, CHART_MARGIN_WIDE, GRID_PROPS } from './chartTheme';
import { ChartContainer, ChartTooltip } from './ChartContainer';

export interface BarSeries {
  key: string;
  label: string;
  color: string;
  stackId?: string;
  /**
   * Per-bar colour override, for distributions coloured by risk level.
   * The row arrives as `unknown` so `BarSeries` stays non-generic; call sites
   * narrow it with a cast to their own row type.
   */
  colorFor?: (row: unknown, index: number) => string;
}

export interface BarChartProps<T extends object> {
  data: T[];
  xKey: string;
  series: BarSeries[];
  layout?: 'vertical' | 'horizontal';
  height?: number;
  description: string;
  isLoading?: boolean;
  error?: unknown;
  xTickFormatter?: (value: string | number) => string;
  yTickFormatter?: (value: number) => string;
  valueFormatter?: (value: number | string, key: string) => string;
  labelFormatter?: (label: string | number) => string;
  /** Width reserved for category labels in horizontal layout. */
  categoryWidth?: number;
  barSize?: number;
  className?: string;
}

/**
 * Bar chart, vertical (categories on X) or horizontal (categories on Y).
 *
 * Horizontal layout is the right choice whenever category names are longer than
 * about eight characters — rotated 45° labels are measurably slower to read.
 */
export function BarChart<T extends object>({
  data,
  xKey,
  series,
  layout = 'vertical',
  height = 260,
  description,
  isLoading,
  error,
  xTickFormatter,
  yTickFormatter,
  valueFormatter,
  labelFormatter,
  categoryWidth = 120,
  barSize,
  className,
}: BarChartProps<T>) {
  const horizontal = layout === 'horizontal';

  return (
    <ChartContainer
      height={height}
      isLoading={isLoading}
      error={error}
      isEmpty={!isLoading && data.length === 0}
      description={description}
      className={className}
    >
      <RechartsBarChart
        data={data}
        layout={horizontal ? 'vertical' : 'horizontal'}
        margin={horizontal ? CHART_MARGIN_WIDE : CHART_MARGIN}
        barCategoryGap={horizontal ? '22%' : '28%'}
      >
        <CartesianGrid {...GRID_PROPS} vertical={horizontal} horizontal={!horizontal} />

        {horizontal ? (
          <>
            <XAxis type="number" {...AXIS_PROPS} tickFormatter={yTickFormatter} />
            <YAxis
              type="category"
              dataKey={xKey}
              {...AXIS_PROPS}
              width={categoryWidth}
              tickFormatter={xTickFormatter}
            />
          </>
        ) : (
          <>
            <XAxis dataKey={xKey} {...AXIS_PROPS} tickFormatter={xTickFormatter} minTickGap={16} />
            <YAxis {...AXIS_PROPS} tickFormatter={yTickFormatter} width={44} />
          </>
        )}

        <Tooltip
          cursor={{ fill: 'hsl(var(--muted-foreground))', fillOpacity: 0.08 }}
          content={<ChartTooltip valueFormatter={valueFormatter} labelFormatter={labelFormatter} />}
        />

        {series.map((entry) => (
          <Bar
            key={entry.key}
            dataKey={entry.key}
            name={entry.label}
            fill={entry.color}
            stackId={entry.stackId}
            barSize={barSize}
            radius={horizontal ? [0, 3, 3, 0] : [3, 3, 0, 0]}
            isAnimationActive={false}
          >
            {entry.colorFor
              ? data.map((row, index) => (
                  <Cell key={`cell-${index}`} fill={entry.colorFor?.(row, index) ?? entry.color} />
                ))
              : null}
          </Bar>
        ))}
      </RechartsBarChart>
    </ChartContainer>
  );
}
