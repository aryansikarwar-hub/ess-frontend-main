import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  /** Fill under the line. Off by default — a KPI row of six filled sparklines
   *  reads as noise. */
  filled?: boolean;
  /** Emphasise the final point, which is the value the KPI is reporting. */
  showEndDot?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Inline trend line for KPI tiles and table cells.
 *
 * Hand-drawn SVG rather than a Recharts instance: at ~120×28px, a full chart
 * library brings axes, tooltips and a resize observer for no benefit, and six
 * of them on one screen is measurable.
 */
export function Sparkline({
  data,
  width = 120,
  height = 28,
  color = 'hsl(var(--primary))',
  filled = false,
  showEndDot = true,
  className,
  ariaLabel,
}: SparklineProps) {
  const { linePath, areaPath, endPoint } = React.useMemo(() => {
    if (data.length < 2) {
      return { linePath: '', areaPath: '', endPoint: null as { x: number; y: number } | null };
    }

    const min = Math.min(...data);
    const max = Math.max(...data);
    // A flat series would divide by zero; render it as a centred straight line.
    const range = max - min || 1;
    const stepX = width / (data.length - 1);
    const padding = 2;
    const usable = height - padding * 2;

    const points = data.map((value, index) => ({
      x: index * stepX,
      y: padding + (1 - (value - min) / range) * usable,
    }));

    const line = points
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`)
      .join(' ');

    const area = `${line} L${width},${height} L0,${height} Z`;

    return { linePath: line, areaPath: area, endPoint: points[points.length - 1] ?? null };
  }, [data, width, height]);

  if (!linePath) return null;

  // `useId` returns a value containing colons, which are not safe inside a
  // `url(#…)` reference in every engine — strip them for the SVG id.
  const gradientId = `spark${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn('overflow-visible', className)}
      role={ariaLabel ? 'img' : 'presentation'}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
    >
      {filled ? (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.24} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradientId})`} />
        </>
      ) : null}

      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {showEndDot && endPoint ? <circle cx={endPoint.x} cy={endPoint.y} r={2} fill={color} /> : null}
    </svg>
  );
}
