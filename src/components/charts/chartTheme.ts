/**
 * Chart defaults.
 *
 * Recharts is configured once here rather than at each call site, which is what
 * keeps thirty charts across fourteen screens looking like one system. Colours
 * resolve through CSS custom properties, so a chart re-themes with the rest of
 * the application when dark mode is toggled — no re-render, no JS colour logic.
 */

export const CHART_COLORS = {
  primary: 'hsl(var(--chart-1))',
  teal: 'hsl(var(--chart-2))',
  amber: 'hsl(var(--chart-3))',
  violet: 'hsl(var(--chart-4))',
  rose: 'hsl(var(--chart-5))',
  sky: 'hsl(var(--chart-6))',

  healthy: 'hsl(var(--healthy))',
  warning: 'hsl(var(--warning))',
  critical: 'hsl(var(--critical))',
  info: 'hsl(var(--info))',
  ai: 'hsl(var(--ai))',

  muted: 'hsl(var(--muted-foreground))',
  grid: 'hsl(var(--border))',
  axis: 'hsl(var(--muted-foreground))',
} as const;

/** Categorical ramp. Index into this rather than picking colours ad hoc. */
export const CATEGORICAL = [
  CHART_COLORS.primary,
  CHART_COLORS.teal,
  CHART_COLORS.amber,
  CHART_COLORS.violet,
  CHART_COLORS.rose,
  CHART_COLORS.sky,
];

export const AXIS_PROPS = {
  stroke: CHART_COLORS.axis,
  fontSize: 11,
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
} as const;

export const GRID_PROPS = {
  stroke: CHART_COLORS.grid,
  strokeDasharray: '3 3',
  vertical: false,
  strokeOpacity: 0.7,
} as const;

/** Margins leave room for axis labels without wasting plot area. */
export const CHART_MARGIN = { top: 8, right: 12, bottom: 4, left: -12 } as const;
export const CHART_MARGIN_WIDE = { top: 8, right: 16, bottom: 4, left: 4 } as const;

/**
 * Observed vs. predicted must be visually distinguishable before colour: a
 * solid line for measured reality, a dashed line for the model's opinion.
 */
export const OBSERVED_STROKE = { stroke: CHART_COLORS.primary, strokeWidth: 2 } as const;
export const PREDICTED_STROKE = {
  stroke: CHART_COLORS.ai,
  strokeWidth: 2,
  strokeDasharray: '5 4',
} as const;

export const CURSOR_PROPS = { stroke: CHART_COLORS.muted, strokeOpacity: 0.35, strokeWidth: 1 } as const;

/** Fewer ticks on narrow viewports, so labels never collide. */
export function tickInterval(pointCount: number, targetTicks = 6): number {
  return Math.max(0, Math.floor(pointCount / targetTicks) - 1);
}
