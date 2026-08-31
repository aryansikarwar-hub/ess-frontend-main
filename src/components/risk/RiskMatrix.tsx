import * as React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip } from '@/components/ui/tooltip';
import { CardSkeleton } from '@/components/common/SkeletonLoader';
import type { RiskMatrixCell } from '@/types/risk';
import { IMPACT_LABELS, PROBABILITY_LABELS } from '@/types/risk';
import { RISK_LEVEL_LABELS, RISK_TOKENS, riskLevelFromMatrix } from '@/utils/riskUtils';
import { formatInteger } from '@/utils/formatting';

export interface RiskMatrixProps {
  cells: RiskMatrixCell[] | undefined;
  isLoading?: boolean;
  onCellSelect?: (cell: RiskMatrixCell) => void;
  bare?: boolean;
  className?: string;
}

/**
 * Probability × impact matrix — the 5×5 grid every reliability programme runs on.
 *
 * The background of each cell is its inherent risk level (a fixed property of
 * the grid), while the number is the component count that landed there. Empty
 * cells are drawn at low opacity rather than left blank, so the grid's shape
 * stays legible and a zero reads as "nothing here", not "no data".
 */
export function RiskMatrix({ cells, isLoading, onCellSelect, bare, className }: RiskMatrixProps) {
  const lookup = React.useMemo(() => {
    const map = new Map<string, RiskMatrixCell>();
    (cells ?? []).forEach((cell) => map.set(`${cell.probability}:${cell.impact}`, cell));
    return map;
  }, [cells]);

  const maxCount = Math.max(...(cells ?? []).map((cell) => cell.count), 1);

  if (isLoading) return <CardSkeleton lines={6} className={className} />;

  const grid = (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] border-separate border-spacing-1">
          <caption className="sr-only">
            Risk matrix: component counts by failure probability and programme impact.
          </caption>
          <thead>
            <tr>
              <th className="w-24" />
              {IMPACT_LABELS.map((label) => (
                <th key={label} scope="col" className="label-meta pb-1 text-center">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Probability descends down the page, so "almost certain × catastrophic"
                sits top-right — the orientation every risk register uses. */}
            {[5, 4, 3, 2, 1].map((probability) => (
              <tr key={probability}>
                <th
                  scope="row"
                  className="whitespace-nowrap pr-2 text-right text-2xs font-medium text-muted-foreground"
                >
                  {PROBABILITY_LABELS[probability - 1]}
                </th>

                {[1, 2, 3, 4, 5].map((impact) => {
                  const cell = lookup.get(`${probability}:${impact}`);
                  const level = riskLevelFromMatrix(probability, impact);
                  const tokens = RISK_TOKENS[level];
                  const count = cell?.count ?? 0;
                  const intensity = count === 0 ? 0.13 : 0.3 + (count / maxCount) * 0.7;

                  const content = (
                    <div
                      className={cn(
                        'flex h-12 items-center justify-center rounded text-sm font-semibold transition-transform',
                        count > 0 ? 'text-white' : 'text-muted-foreground',
                        count > 0 && onCellSelect && 'cursor-pointer hover:scale-[1.04]',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      )}
                      style={{ backgroundColor: tokens.chart, opacity: intensity }}
                    >
                      {count > 0 ? formatInteger(count) : '·'}
                    </div>
                  );

                  return (
                    <td key={impact} className="p-0">
                      <Tooltip
                        content={
                          <div className="space-y-0.5">
                            <p className="font-semibold">
                              {PROBABILITY_LABELS[probability - 1]} × {IMPACT_LABELS[impact - 1]}
                            </p>
                            <p>{RISK_LEVEL_LABELS[level]} risk</p>
                            <p className="text-muted-foreground">
                              {count === 0
                                ? 'No components in this cell.'
                                : `${formatInteger(count)} components${cell?.componentIds.length ? ` · e.g. ${cell.componentIds[0]}` : ''}`}
                            </p>
                          </div>
                        }
                      >
                        {count > 0 && onCellSelect ? (
                          <button
                            type="button"
                            onClick={() => onCellSelect(cell as RiskMatrixCell)}
                            className="block w-full"
                          >
                            {content}
                            <span className="sr-only">
                              {PROBABILITY_LABELS[probability - 1]} probability, {IMPACT_LABELS[impact - 1]}{' '}
                              impact, {count} components
                            </span>
                          </button>
                        ) : (
                          <div tabIndex={0}>{content}</div>
                        )}
                      </Tooltip>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="label-meta">Impact →</span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {(['low', 'medium', 'high', 'critical'] as const).map((level) => (
            <span key={level} className="flex items-center gap-1.5 text-2xs text-muted-foreground">
              <span
                className="size-2.5 rounded-[2px]"
                style={{ backgroundColor: RISK_TOKENS[level].chart }}
                aria-hidden="true"
              />
              {RISK_LEVEL_LABELS[level]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );

  if (bare) return <div className={className}>{grid}</div>;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Risk Matrix</CardTitle>
        <p className="text-xs text-muted-foreground">
          Failure probability against programme impact. Cell values are component counts.
        </p>
      </CardHeader>
      <CardContent>{grid}</CardContent>
    </Card>
  );
}

/** Compact numeric risk readout used in detail headers. */
export function RiskScore({
  score,
  label = 'Risk Score',
  size = 'default',
  className,
}: {
  score: number;
  label?: string;
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}) {
  const level = riskLevelFromMatrix(Math.ceil(score / 20) || 1, Math.ceil(score / 20) || 1);
  const tokens = RISK_TOKENS[level];

  return (
    <div className={cn('space-y-1', className)}>
      <p className="label-meta">{label}</p>
      <div className="flex items-baseline gap-1.5">
        <span
          className={cn(
            'font-semibold leading-none tabular-nums',
            tokens.text,
            size === 'sm' && 'text-lg',
            size === 'default' && 'text-2xl',
            size === 'lg' && 'text-3xl',
          )}
        >
          {Math.round(score)}
        </span>
        <span className="text-xs text-muted-foreground">/ 100</span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${Math.min(100, score)}%`, backgroundColor: tokens.chart }}
        />
      </div>
    </div>
  );
}

/** Links a matrix cell to the filtered component list. */
export function MatrixCellLink({ cell }: { cell: RiskMatrixCell }) {
  return (
    <Link to={`/components?risk=${cell.level}`} className="text-xs font-medium text-primary hover:underline">
      View {formatInteger(cell.count)} components
    </Link>
  );
}
