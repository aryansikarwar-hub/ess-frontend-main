import type * as React from 'react';
import { CartesianGrid, Cell, Scatter, ScatterChart as RechartsScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';
import { AXIS_PROPS, CHART_MARGIN_WIDE, GRID_PROPS } from './chartTheme';
import { ChartContainer, ChartTooltip } from './ChartContainer';

export interface ScatterPoint {
  x: number;
  y: number;
}

/**
 * Recharts injects `active` and `payload` into whatever element is given to
 * `content`. Declaring them optional here keeps the injection type-safe without
 * reaching into the library's internal prop types.
 */
function PointTooltip<T>({
  active,
  payload,
  render,
}: {
  active?: boolean;
  payload?: { payload?: unknown }[];
  render: (point: T) => React.ReactNode;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-2 shadow-popover">
      {render(payload[0]?.payload as T)}
    </div>
  );
}

export interface ScatterChartProps<T extends ScatterPoint> {
  data: T[];
  xLabel: string;
  yLabel: string;
  height?: number;
  description: string;
  isLoading?: boolean;
  error?: unknown;
  /** Colour each point, typically by risk level. */
  colorFor?: (point: T) => string;
  /** Bubble size key, if the third dimension carries meaning. */
  sizeKey?: string;
  tooltipRenderer?: (point: T) => React.ReactNode;
  xTickFormatter?: (value: number) => string;
  yTickFormatter?: (value: number) => string;
  className?: string;
}

/**
 * Parametric scatter.
 *
 * This is the view that exposes batch-level clustering: two channels plotted
 * against each other for every component, coloured by risk. A cluster in one
 * corner is a manufacturing story, not a random one.
 */
export function ScatterChart<T extends ScatterPoint>({
  data,
  xLabel,
  yLabel,
  height = 300,
  description,
  isLoading,
  error,
  colorFor,
  sizeKey,
  tooltipRenderer,
  xTickFormatter,
  yTickFormatter,
  className,
}: ScatterChartProps<T>) {
  return (
    <ChartContainer
      height={height}
      isLoading={isLoading}
      error={error}
      isEmpty={!isLoading && data.length === 0}
      description={description}
      className={className}
    >
      <RechartsScatterChart margin={{ ...CHART_MARGIN_WIDE, bottom: 18, left: 8 }}>
        <CartesianGrid {...GRID_PROPS} vertical />
        <XAxis
          type="number"
          dataKey="x"
          name={xLabel}
          {...AXIS_PROPS}
          tickFormatter={xTickFormatter}
          label={{ value: xLabel, position: 'insideBottom', offset: -12, fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
        />
        <YAxis
          type="number"
          dataKey="y"
          name={yLabel}
          {...AXIS_PROPS}
          width={48}
          tickFormatter={yTickFormatter}
          label={{ value: yLabel, angle: -90, position: 'insideLeft', fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
        />
        {sizeKey ? <ZAxis type="number" dataKey={sizeKey} range={[24, 220]} /> : null}

        <Tooltip
          cursor={{ strokeDasharray: '3 3', stroke: 'hsl(var(--muted-foreground))', strokeOpacity: 0.4 }}
          content={tooltipRenderer ? <PointTooltip render={tooltipRenderer} /> : <ChartTooltip />}
        />

        <Scatter data={data} fill="hsl(var(--chart-1))" isAnimationActive={false}>
          {colorFor
            ? data.map((point, index) => <Cell key={index} fill={colorFor(point)} fillOpacity={0.75} />)
            : null}
        </Scatter>
      </RechartsScatterChart>
    </ChartContainer>
  );
}
