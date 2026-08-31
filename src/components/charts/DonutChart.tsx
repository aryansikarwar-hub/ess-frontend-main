import * as React from 'react';
import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import { cn } from '@/lib/utils';
import { ChartContainer, ChartTooltip } from './ChartContainer';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export interface DonutChartProps {
  data: DonutSlice[];
  height?: number;
  description: string;
  isLoading?: boolean;
  error?: unknown;
  /** Large number in the middle. */
  centerValue?: React.ReactNode;
  centerLabel?: string;
  valueFormatter?: (value: number) => string;
  thickness?: number;
  className?: string;
}

/**
 * Donut with a centred readout.
 *
 * Used only where the parts genuinely sum to a meaningful whole — the risk
 * distribution across a component population. A donut cannot show change over
 * time and cannot be compared against another donut; for either of those, use
 * a bar chart.
 */
export function DonutChart({
  data,
  height = 220,
  description,
  isLoading,
  error,
  centerValue,
  centerLabel,
  valueFormatter,
  thickness = 26,
  className,
}: DonutChartProps) {
  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const outer = Math.min(height / 2 - 8, 92);

  return (
    <div className={cn('relative', className)}>
      <ChartContainer
        height={height}
        isLoading={isLoading}
        error={error}
        isEmpty={!isLoading && total === 0}
        description={description}
      >
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={outer - thickness}
            outerRadius={outer}
            paddingAngle={1.5}
            strokeWidth={0}
            isAnimationActive={false}
          >
            {data.map((slice) => (
              <Cell key={slice.label} fill={slice.color} />
            ))}
          </Pie>
          <Tooltip
            content={
              <ChartTooltip
                valueFormatter={(value) => {
                  const numeric = Number(value);
                  const share = total > 0 ? (numeric / total) * 100 : 0;
                  return `${valueFormatter ? valueFormatter(numeric) : numeric} (${share.toFixed(1)}%)`;
                }}
              />
            }
          />
        </PieChart>
      </ChartContainer>

      {centerValue !== undefined && !isLoading && !error ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold leading-none tracking-tight tabular-nums">{centerValue}</span>
          {centerLabel ? <span className="label-meta mt-1">{centerLabel}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
