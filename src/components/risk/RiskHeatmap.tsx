import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Heatmap, type HeatmapCell } from '@/components/charts/Heatmap';
import { CardSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import type { RiskHeatmapCell } from '@/types/risk';
import { RISK_LEVEL_LABELS, RISK_TOKENS } from '@/utils/riskUtils';
import { unique } from '@/utils/collections';

export interface RiskHeatmapProps {
  cells: RiskHeatmapCell[] | undefined;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  title?: string;
  description?: string;
  bare?: boolean;
  className?: string;
}

/**
 * Lot × stress-category risk grid.
 *
 * This is the view that answers "is this a component problem or a lot problem".
 * A hot column across every lot points at the screening profile; a hot row
 * points at one batch.
 */
export function RiskHeatmap({
  cells,
  isLoading,
  error,
  onRetry,
  title = 'Lot Risk Heatmap',
  description = 'Risk score by lot and stress category. Darker cells carry more risk.',
  bare,
  className,
}: RiskHeatmapProps) {
  const { rows, columns, mapped } = React.useMemo(() => {
    const list = cells ?? [];
    return {
      rows: unique(list.map((cell) => cell.lotNumber)),
      columns: unique(list.map((cell) => cell.category)),
      mapped: list.map<HeatmapCell>((cell) => ({
        row: cell.lotNumber,
        column: cell.category,
        value: cell.value,
        color: RISK_TOKENS[cell.level].chart,
        detail: `${RISK_LEVEL_LABELS[cell.level]} · ${cell.componentCount} components`,
      })),
    };
  }, [cells]);

  const legend = (['low', 'medium', 'high', 'critical'] as const).map((level) => ({
    label: RISK_LEVEL_LABELS[level],
    color: RISK_TOKENS[level].chart,
  }));

  const body =
    isLoading ? (
      <CardSkeleton lines={6} />
    ) : error ? (
      <ErrorState error={error} onRetry={onRetry} size="sm" />
    ) : (
      <Heatmap
        cells={mapped}
        rows={rows}
        columns={columns}
        rowLabel="Lot"
        columnLabel="Risk level"
        caption={description}
        legend={legend}
      />
    );

  if (bare) return <div className={className}>{body}</div>;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
