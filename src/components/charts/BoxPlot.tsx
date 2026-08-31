import * as React from 'react';
import type { BoxPlotSeries } from '@/types/analytics';
import { cn } from '@/lib/utils';
import { CHART_COLORS } from './chartTheme';
import { ChartSkeleton } from '@/components/common/SkeletonLoader';
import { EmptyState } from '@/components/common/EmptyState';
import { BarChart3 } from 'lucide-react';

export interface BoxPlotProps {
  series: BoxPlotSeries[];
  height?: number;
  unit?: string;
  description: string;
  isLoading?: boolean;
  className?: string;
}

/**
 * Box-and-whisker plot.
 *
 * Recharts has no box plot primitive, so this is drawn directly in SVG. Worth
 * the ~90 lines: for comparing the spread of a measurement across lots, nothing
 * else shows median, quartiles and outliers in one glance, and reliability
 * engineers read them fluently.
 */
export function BoxPlot({ series, height = 280, unit, description, isLoading, className }: BoxPlotProps) {
  if (isLoading) return <ChartSkeleton height={height} className={className} />;

  if (series.length === 0) {
    return (
      <div style={{ height }} className={cn('flex items-center justify-center', className)}>
        <EmptyState icon={BarChart3} title="Nothing to plot" size="sm" />
      </div>
    );
  }

  const padding = { top: 12, right: 12, bottom: 28, left: 48 };
  const plotHeight = height - padding.top - padding.bottom;

  const allValues = series.flatMap((entry) => [entry.min, entry.max, ...entry.outliers]);
  const dataMin = Math.min(...allValues);
  const dataMax = Math.max(...allValues);
  const span = dataMax - dataMin || 1;
  // 6% headroom keeps outlier dots from touching the frame.
  const yMin = dataMin - span * 0.06;
  const yMax = dataMax + span * 0.06;

  const toY = (value: number): number => padding.top + ((yMax - value) / (yMax - yMin)) * plotHeight;

  const columnWidth = 100 / series.length;
  const boxWidth = Math.min(columnWidth * 0.46, 8);

  const ticks = React.useMemo(() => {
    const count = 5;
    return Array.from({ length: count }, (_, index) => yMin + ((yMax - yMin) * index) / (count - 1));
  }, [yMin, yMax]);

  return (
    <figure className={cn('w-full', className)} style={{ height }}>
      <figcaption className="sr-only">{description}</figcaption>
      <svg width="100%" height={height} role="img" aria-label={description} className="overflow-visible">
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={padding.left}
              x2="100%"
              y1={toY(tick)}
              y2={toY(tick)}
              stroke={CHART_COLORS.grid}
              strokeDasharray="3 3"
              strokeOpacity={0.7}
            />
            <text
              x={padding.left - 8}
              y={toY(tick)}
              dy="0.32em"
              textAnchor="end"
              fontSize={11}
              fill={CHART_COLORS.axis}
            >
              {tick.toFixed(1)}
            </text>
          </g>
        ))}

        {series.map((entry, index) => {
          const centre = `${padding.left / 8 + columnWidth * index + columnWidth / 2}%`;
          const boxLeft = `${padding.left / 8 + columnWidth * index + columnWidth / 2 - boxWidth / 2}%`;

          return (
            <g key={entry.label}>
              {/* Whiskers */}
              <line x1={centre} x2={centre} y1={toY(entry.max)} y2={toY(entry.q3)} stroke={CHART_COLORS.muted} strokeWidth={1.25} />
              <line x1={centre} x2={centre} y1={toY(entry.q1)} y2={toY(entry.min)} stroke={CHART_COLORS.muted} strokeWidth={1.25} />

              {/* Caps */}
              <line
                x1={`${padding.left / 8 + columnWidth * index + columnWidth / 2 - boxWidth / 4}%`}
                x2={`${padding.left / 8 + columnWidth * index + columnWidth / 2 + boxWidth / 4}%`}
                y1={toY(entry.max)}
                y2={toY(entry.max)}
                stroke={CHART_COLORS.muted}
                strokeWidth={1.25}
              />
              <line
                x1={`${padding.left / 8 + columnWidth * index + columnWidth / 2 - boxWidth / 4}%`}
                x2={`${padding.left / 8 + columnWidth * index + columnWidth / 2 + boxWidth / 4}%`}
                y1={toY(entry.min)}
                y2={toY(entry.min)}
                stroke={CHART_COLORS.muted}
                strokeWidth={1.25}
              />

              {/* Interquartile box */}
              <rect
                x={boxLeft}
                width={`${boxWidth}%`}
                y={toY(entry.q3)}
                height={Math.max(2, toY(entry.q1) - toY(entry.q3))}
                fill={CHART_COLORS.primary}
                fillOpacity={0.22}
                stroke={CHART_COLORS.primary}
                strokeWidth={1.25}
                rx={2}
              />

              {/* Median */}
              <line
                x1={boxLeft}
                x2={`${padding.left / 8 + columnWidth * index + columnWidth / 2 + boxWidth / 2}%`}
                y1={toY(entry.median)}
                y2={toY(entry.median)}
                stroke={CHART_COLORS.primary}
                strokeWidth={2.25}
              />

              {/* Outliers */}
              {entry.outliers.map((outlier, outlierIndex) => (
                <circle
                  key={outlierIndex}
                  cx={centre}
                  cy={toY(outlier)}
                  r={2.5}
                  fill={CHART_COLORS.critical}
                  fillOpacity={0.75}
                />
              ))}

              <text
                x={centre}
                y={height - 8}
                textAnchor="middle"
                fontSize={11}
                fill={CHART_COLORS.axis}
              >
                {entry.label}
              </text>
            </g>
          );
        })}
      </svg>

      <p className="sr-only">
        {series
          .map(
            (entry) =>
              `${entry.label}: median ${entry.median}${unit ?? ''}, interquartile range ${entry.q1} to ${entry.q3}, ${entry.outliers.length} outliers.`,
          )
          .join(' ')}
      </p>
    </figure>
  );
}
