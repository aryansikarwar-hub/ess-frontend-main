import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AXIS_PROPS, CHART_MARGIN, CURSOR_PROPS, GRID_PROPS } from './chartTheme';
import { ChartContainer, ChartTooltip } from './ChartContainer';
import type { ReferenceBand } from './LineChart';

export interface AreaSeries {
  key: string;
  label: string;
  color: string;
  /** Stack id. Series sharing an id are stacked; omit for overlaid areas. */
  stackId?: string;
  fillOpacity?: number;
}

export interface AreaChartProps<T extends object> {
  data: T[];
  xKey: string;
  series: AreaSeries[];
  height?: number;
  description: string;
  isLoading?: boolean;
  error?: unknown;
  xTickFormatter?: (value: string | number) => string;
  yTickFormatter?: (value: number) => string;
  valueFormatter?: (value: number | string, key: string) => string;
  labelFormatter?: (label: string | number) => string;
  referenceLines?: ReferenceBand[];
  className?: string;
}

/**
 * Stacked or overlaid area chart.
 *
 * Gradients here are functional, not decorative: the fade lets a stacked band's
 * upper boundary stay legible where two adjacent bands have similar hues.
 */
export function AreaChart<T extends object>({
  data,
  xKey,
  series,
  height = 260,
  description,
  isLoading,
  error,
  xTickFormatter,
  yTickFormatter,
  valueFormatter,
  labelFormatter,
  referenceLines = [],
  className,
}: AreaChartProps<T>) {
  return (
    <ChartContainer
      height={height}
      isLoading={isLoading}
      error={error}
      isEmpty={!isLoading && data.length === 0}
      description={description}
      className={className}
    >
      <RechartsAreaChart data={data} margin={CHART_MARGIN}>
        <defs>
          {series.map((entry) => (
            <linearGradient key={entry.key} id={`area-${entry.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={entry.color} stopOpacity={entry.fillOpacity ?? 0.28} />
              <stop offset="100%" stopColor={entry.color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>

        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey={xKey} {...AXIS_PROPS} tickFormatter={xTickFormatter} minTickGap={24} />
        <YAxis {...AXIS_PROPS} tickFormatter={yTickFormatter} width={44} />
        <Tooltip
          cursor={CURSOR_PROPS}
          content={<ChartTooltip valueFormatter={valueFormatter} labelFormatter={labelFormatter} />}
        />

        {referenceLines.map((reference) => (
          <ReferenceLine
            key={reference.label}
            y={reference.value}
            stroke={reference.color}
            strokeDasharray="4 4"
            strokeWidth={1.5}
          />
        ))}

        {series.map((entry) => (
          <Area
            key={entry.key}
            type="monotone"
            dataKey={entry.key}
            name={entry.label}
            stackId={entry.stackId}
            stroke={entry.color}
            strokeWidth={1.75}
            fill={`url(#area-${entry.key})`}
            isAnimationActive={false}
          />
        ))}
      </RechartsAreaChart>
    </ChartContainer>
  );
}
