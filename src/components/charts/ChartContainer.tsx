import * as React from 'react';
import { ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';
import { ChartSkeleton } from '@/components/common/SkeletonLoader';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LineChart as LineChartIcon } from 'lucide-react';

export interface ChartContainerProps {
  children: React.ReactElement;
  height?: number;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** True when there is genuinely nothing to plot. */
  isEmpty?: boolean;
  emptyMessage?: string;
  /**
   * Text alternative. A chart is an image to a screen reader; without this it
   * is announced as nothing at all.
   */
  description: string;
  className?: string;
}

/**
 * Wraps every chart with a responsive box and the four states.
 *
 * `ResponsiveContainer` needs a parent with a resolved height — a percentage
 * height inside an auto-height flex parent collapses to zero and the chart
 * silently disappears. Fixing the height here means no individual chart has to
 * remember.
 */
export function ChartContainer({
  children,
  height = 260,
  isLoading,
  error,
  onRetry,
  isEmpty,
  emptyMessage = 'No data in the selected period.',
  description,
  className,
}: ChartContainerProps) {
  if (error) {
    return (
      <div style={{ height }} className={cn('flex items-center justify-center', className)}>
        <ErrorState error={error} onRetry={onRetry} size="sm" />
      </div>
    );
  }

  if (isLoading) {
    return <ChartSkeleton height={height} className={className} />;
  }

  if (isEmpty) {
    return (
      <div style={{ height }} className={cn('flex items-center justify-center', className)}>
        <EmptyState icon={LineChartIcon} title="Nothing to plot" description={emptyMessage} size="sm" />
      </div>
    );
  }

  return (
    <figure className={cn('w-full', className)} style={{ height }}>
      <figcaption className="sr-only">{description}</figcaption>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </figure>
  );
}

/* -------------------------------------------------------------------------- */
/* Tooltip                                                                    */
/* -------------------------------------------------------------------------- */

export interface ChartTooltipItem {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

export interface ChartTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: ChartTooltipItem[];
  /** Override the heading, e.g. to format a timestamp. */
  labelFormatter?: (label: string | number) => string;
  /** Format each value; receives the series key so units can differ per line. */
  valueFormatter?: (value: number | string, key: string) => string;
  /** Series keys to omit — confidence band bounds, helper fields. */
  exclude?: string[];
  footer?: (payload: ChartTooltipItem[]) => React.ReactNode;
}

/**
 * Shared tooltip.
 *
 * Recharts' default renders unformatted numbers with no units, which on a
 * voltage chart means "3.2841029" where an engineer expects "3.284 V".
 */
export function ChartTooltip({
  active,
  label,
  payload,
  labelFormatter,
  valueFormatter,
  exclude = [],
  footer,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const items = payload.filter((item) => !exclude.includes(String(item.dataKey ?? '')));
  if (items.length === 0) return null;

  return (
    <div className="min-w-[9rem] rounded-md border border-border bg-popover px-2.5 py-2 shadow-popover">
      {label !== undefined ? (
        <p className="mb-1.5 border-b border-border pb-1.5 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
          {labelFormatter ? labelFormatter(label) : label}
        </p>
      ) : null}

      <ul className="space-y-1">
        {items.map((item, index) => (
          <li key={`${String(item.dataKey)}-${index}`} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                className="size-2 shrink-0 rounded-[2px]"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="truncate text-muted-foreground">{item.name}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {item.value === null || item.value === undefined
                ? '—'
                : valueFormatter
                  ? valueFormatter(item.value, String(item.dataKey ?? ''))
                  : item.value}
            </span>
          </li>
        ))}
      </ul>

      {footer ? <div className="mt-1.5 border-t border-border pt-1.5">{footer(items)}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Legend                                                                     */
/* -------------------------------------------------------------------------- */

export interface LegendItem {
  label: string;
  color: string;
  /** Dashed swatch marks a modelled series, matching the line's own dashes. */
  dashed?: boolean;
  /** Filled block swatch, for areas and bands. */
  area?: boolean;
}

/**
 * Hand-rolled legend rather than Recharts', so it can sit in the card header
 * where it belongs — inside the plot it steals vertical space from the data.
 */
export function ChartLegend({ items, className }: { items: LegendItem[]; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5 text-2xs text-muted-foreground">
          {item.area ? (
            <span
              className="h-2.5 w-3 rounded-[2px]"
              style={{ backgroundColor: item.color, opacity: 0.35 }}
              aria-hidden="true"
            />
          ) : item.dashed ? (
            <span className="flex h-0.5 w-3.5 items-center gap-[2px]" aria-hidden="true">
              <span className="h-0.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="h-0.5 w-1 rounded-full" style={{ backgroundColor: item.color }} />
            </span>
          ) : (
            <span
              className="h-0.5 w-3.5 rounded-full"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
          )}
          {item.label}
        </li>
      ))}
    </ul>
  );
}
