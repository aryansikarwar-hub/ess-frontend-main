import * as React from 'react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';

export interface HeatmapCell {
  row: string;
  column: string;
  value: number;
  /** Overrides the computed colour — used when the cell has its own risk band. */
  color?: string;
  /** Extra detail shown on hover. */
  detail?: string;
}

export interface HeatmapProps {
  cells: HeatmapCell[];
  rows: string[];
  columns: string[];
  /** Maps a value to a CSS colour. Defaults to a risk-style ramp. */
  colorScale?: (value: number) => string;
  valueFormatter?: (value: number) => string;
  /** Label for the row axis, announced to assistive technology. */
  rowLabel: string;
  columnLabel: string;
  caption: string;
  /** Legend stops rendered beneath the grid. */
  legend?: { label: string; color: string }[];
  className?: string;
  cellHeight?: number;
}

const DEFAULT_SCALE = (value: number): string => {
  if (value >= 85) return 'hsl(var(--critical))';
  if (value >= 65) return 'hsl(var(--critical) / 0.62)';
  if (value >= 40) return 'hsl(var(--warning) / 0.75)';
  if (value >= 20) return 'hsl(var(--warning) / 0.4)';
  return 'hsl(var(--healthy) / 0.45)';
};

/**
 * Matrix heatmap rendered as a real table.
 *
 * A `<table>` rather than an SVG grid, so the data is navigable with a screen
 * reader and every cell keeps its row and column association. Each cell also
 * prints its value — the colour is reinforcement, not the only channel.
 */
export function Heatmap({
  cells,
  rows,
  columns,
  colorScale = DEFAULT_SCALE,
  valueFormatter = (value) => String(Math.round(value)),
  rowLabel,
  columnLabel,
  caption,
  legend,
  className,
  cellHeight = 34,
}: HeatmapProps) {
  const lookup = React.useMemo(() => {
    const map = new Map<string, HeatmapCell>();
    cells.forEach((cell) => map.set(`${cell.row}::${cell.column}`, cell));
    return map;
  }, [cells]);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-separate border-spacing-0.5">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className="label-meta w-28 pr-2 text-left align-bottom">
                {rowLabel}
              </th>
              {columns.map((column) => (
                <th key={column} scope="col" className="label-meta px-1 pb-1 text-center align-bottom">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row}>
                <th
                  scope="row"
                  className="whitespace-nowrap pr-2 text-left text-xs font-medium text-muted-foreground"
                >
                  {row}
                </th>
                {columns.map((column) => {
                  const cell = lookup.get(`${row}::${column}`);

                  if (!cell) {
                    return (
                      <td key={column} style={{ height: cellHeight }} className="p-0">
                        <div className="flex h-full items-center justify-center rounded border border-dashed border-border text-2xs text-muted-foreground">
                          —<span className="sr-only">no data</span>
                        </div>
                      </td>
                    );
                  }

                  const background = cell.color ?? colorScale(cell.value);

                  return (
                    <td key={column} style={{ height: cellHeight }} className="p-0">
                      <Tooltip
                        content={
                          <div className="space-y-0.5">
                            <p className="font-semibold">
                              {row} · {column}
                            </p>
                            <p className="tabular-nums">{valueFormatter(cell.value)}</p>
                            {cell.detail ? <p className="text-muted-foreground">{cell.detail}</p> : null}
                          </div>
                        }
                      >
                        <div
                          tabIndex={0}
                          className={cn(
                            'flex h-full cursor-default items-center justify-center rounded text-2xs font-semibold',
                            'text-white transition-transform focus-visible:outline-none focus-visible:ring-2',
                            'focus-visible:ring-ring hover:scale-[1.04]',
                          )}
                          style={{ backgroundColor: background }}
                        >
                          {valueFormatter(cell.value)}
                        </div>
                      </Tooltip>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {legend ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="label-meta">{columnLabel}</span>
          {legend.map((entry) => (
            <span key={entry.label} className="flex items-center gap-1.5 text-2xs text-muted-foreground">
              <span
                className="size-2.5 rounded-[2px]"
                style={{ backgroundColor: entry.color }}
                aria-hidden="true"
              />
              {entry.label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
