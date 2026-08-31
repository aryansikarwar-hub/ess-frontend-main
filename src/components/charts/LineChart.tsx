import {
  CartesianGrid,
  Line,
  LineChart as RechartsLineChart,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AXIS_PROPS, CHART_MARGIN, CURSOR_PROPS, GRID_PROPS } from './chartTheme';
import { ChartContainer, ChartTooltip } from './ChartContainer';

export interface LineSeries {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
  strokeWidth?: number;
  /** Hide dots on dense series; keep them where each point is a reading. */
  showDots?: boolean;
}

export interface ReferenceBand {
  value: number;
  label: string;
  color: string;
  dashed?: boolean;
}

export interface LineChartProps<T extends object> {
  data: T[];
  xKey: string;
  series: LineSeries[];
  height?: number;
  description: string;
  isLoading?: boolean;
  error?: unknown;
  xTickFormatter?: (value: string | number) => string;
  yTickFormatter?: (value: number) => string;
  valueFormatter?: (value: number | string, key: string) => string;
  labelFormatter?: (label: string | number) => string;
  /** Horizontal markers — spec limits, thresholds, targets. */
  referenceLines?: ReferenceBand[];
  yDomain?: [number | 'auto' | 'dataMin' | 'dataMax', number | 'auto' | 'dataMin' | 'dataMax'];
  className?: string;
}

/**
 * Multi-series line chart. The default for anything plotted against time.
 *
 * The generic is constrained to `object` rather than `Record<string, unknown>`
 * because TypeScript does not give `interface` declarations an implicit index
 * signature — every domain row type in this codebase is an interface, and the
 * stricter constraint would reject all of them.
 */
export function LineChart<T extends object>({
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
  yDomain,
  className,
}: LineChartProps<T>) {
  return (
    <ChartContainer
      height={height}
      isLoading={isLoading}
      error={error}
      isEmpty={!isLoading && data.length === 0}
      description={description}
      className={className}
    >
      <RechartsLineChart data={data} margin={CHART_MARGIN}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey={xKey} {...AXIS_PROPS} tickFormatter={xTickFormatter} minTickGap={24} />
        <YAxis {...AXIS_PROPS} tickFormatter={yTickFormatter} domain={yDomain} width={44} />
        <Tooltip
          cursor={CURSOR_PROPS}
          content={
            <ChartTooltip valueFormatter={valueFormatter} labelFormatter={labelFormatter} />
          }
        />

        {referenceLines.map((reference) => (
          <ReferenceLine
            key={reference.label}
            y={reference.value}
            stroke={reference.color}
            strokeDasharray={reference.dashed === false ? undefined : '4 4'}
            strokeWidth={1.5}
            label={{
              value: reference.label,
              position: 'insideTopRight',
              fill: reference.color,
              fontSize: 10,
              fontWeight: 600,
            }}
          />
        ))}

        {series.map((entry) => (
          <Line
            key={entry.key}
            type="monotone"
            dataKey={entry.key}
            name={entry.label}
            stroke={entry.color}
            strokeWidth={entry.strokeWidth ?? 2}
            strokeDasharray={entry.dashed ? '5 4' : undefined}
            dot={entry.showDots ? { r: 2, strokeWidth: 0, fill: entry.color } : false}
            activeDot={{ r: 3.5, strokeWidth: 2, stroke: 'hsl(var(--card))' }}
            // Nulls are meaningful here: a forecast series has no history and a
            // history series has no future. Connecting them would invent data.
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
      </RechartsLineChart>
    </ChartContainer>
  );
}
