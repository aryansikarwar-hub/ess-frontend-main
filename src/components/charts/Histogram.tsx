import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import type { HistogramBin } from '@/types/analytics';
import { AXIS_PROPS, CHART_COLORS, CHART_MARGIN, GRID_PROPS } from './chartTheme';
import { ChartContainer, ChartTooltip } from './ChartContainer';

export interface HistogramProps {
  bins: HistogramBin[];
  height?: number;
  description: string;
  unit?: string;
  isLoading?: boolean;
  error?: unknown;
  /** Spec limits drawn as vertical markers over the distribution. */
  specLimits?: { lower?: number; upper?: number };
  className?: string;
}

/**
 * Distribution histogram with spec limits.
 *
 * Bars falling outside a limit are drawn in the critical colour, which turns
 * "is this population inside spec" from a measuring exercise into a glance.
 */
export function Histogram({
  bins,
  height = 240,
  description,
  unit,
  isLoading,
  error,
  specLimits,
  className,
}: HistogramProps) {
  const outOfSpec = (bin: HistogramBin): boolean => {
    if (specLimits?.lower !== undefined && bin.binEnd < specLimits.lower) return true;
    if (specLimits?.upper !== undefined && bin.binStart > specLimits.upper) return true;
    return false;
  };

  return (
    <ChartContainer
      height={height}
      isLoading={isLoading}
      error={error}
      isEmpty={!isLoading && bins.length === 0}
      description={description}
      className={className}
    >
      <BarChart data={bins} margin={CHART_MARGIN} barCategoryGap={1}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey="label" {...AXIS_PROPS} minTickGap={12} />
        <YAxis {...AXIS_PROPS} width={40} />
        <Tooltip
          cursor={{ fill: 'hsl(var(--muted-foreground))', fillOpacity: 0.08 }}
          content={
            <ChartTooltip
              labelFormatter={(label) => `${label}${unit ? ` ${unit}` : ''}`}
              valueFormatter={(value) => `${value} readings`}
            />
          }
        />

        {specLimits?.lower !== undefined ? (
          <ReferenceLine
            x={String(specLimits.lower)}
            stroke={CHART_COLORS.critical}
            strokeDasharray="4 4"
            label={{ value: 'LSL', position: 'top', fill: CHART_COLORS.critical, fontSize: 10, fontWeight: 600 }}
          />
        ) : null}
        {specLimits?.upper !== undefined ? (
          <ReferenceLine
            x={String(specLimits.upper)}
            stroke={CHART_COLORS.critical}
            strokeDasharray="4 4"
            label={{ value: 'USL', position: 'top', fill: CHART_COLORS.critical, fontSize: 10, fontWeight: 600 }}
          />
        ) : null}

        <Bar dataKey="count" name="Readings" radius={[2, 2, 0, 0]} isAnimationActive={false}>
          {bins.map((bin, index) => (
            <Cell key={index} fill={outOfSpec(bin) ? CHART_COLORS.critical : CHART_COLORS.primary} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
